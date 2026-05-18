import {
  FIXED_STEP_MS,
  PLAYER_Y,
  TOTAL_WAVES,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  WAVE_STYLES,
  createGame,
  renderGameToText,
} from './game-core.js';
import { computePilotInput } from './autopilot.js';

const params = new URLSearchParams(window.location.search);
const manualClock = params.get('manual_clock') === '1';
const scriptedDemo = params.get('scripted_demo') === '1';
const startWaveNumber = Number(params.get('start_wave') ?? '1');
const game = createGame({ seed: 20260518, startWaveNumber });

const app = document.querySelector('#app');
app.innerHTML = `
  <main class="page-shell">
    <section class="hero-grid">
      <div class="hero-copy panel">
        <p class="eyebrow">Daily Classic Game · 2026-05-18</p>
        <h1>Space Invaders: Alternating Waves</h1>
        <p class="lede">
          A deterministic shield-defense shooter where each wave swaps its alien behavior between rigid formations,
          lane sweeps, dive pressure, and a final spiral surge.
        </p>
        <div class="pill-row">
          <span class="pill">Arrow keys or A/D move</span>
          <span class="pill">Space fires</span>
          <span class="pill">P pause</span>
          <span class="pill">R reset</span>
          <span class="pill">F fullscreen</span>
        </div>
        <div class="button-grid">
          <button type="button" data-action="start">Start</button>
          <button type="button" data-action="fire">Fire</button>
          <button type="button" data-action="pause">Pause</button>
          <button type="button" data-action="reset">Reset</button>
          <button type="button" data-action="left">Left</button>
          <button type="button" data-action="right">Right</button>
        </div>
      </div>

      <div class="stage-panel">
        <canvas id="game-canvas" width="${WORLD_WIDTH}" height="${WORLD_HEIGHT}" aria-label="Space Invaders alternating waves stage"></canvas>
        <p id="status-line" class="status-line"></p>
      </div>
    </section>

    <section class="meta-grid">
      <article class="panel">
        <h2>Scoreboard</h2>
        <dl class="stat-grid">
          <div><dt>Mode</dt><dd id="mode-value">title</dd></div>
          <div><dt>Score</dt><dd id="score-value">0</dd></div>
          <div><dt>Best</dt><dd id="best-value">0</dd></div>
          <div><dt>Wave</dt><dd id="wave-value">0 / ${TOTAL_WAVES}</dd></div>
          <div><dt>Style</dt><dd id="style-value">formation</dd></div>
          <div><dt>Lives</dt><dd id="lives-value">3</dd></div>
          <div><dt>Shields</dt><dd id="shields-value">0</dd></div>
          <div><dt>Accuracy</dt><dd id="accuracy-value">100%</dd></div>
        </dl>
      </article>

      <article class="panel">
        <h2>Wave Script</h2>
        <ul id="wave-schedule" class="schedule-list"></ul>
      </article>

      <article class="panel">
        <h2>Deterministic Proof</h2>
        <pre id="proof-output"></pre>
      </article>

      <article class="panel panel-wide">
        <h2>Event Feed</h2>
        <ul id="event-feed" class="event-feed"></ul>
      </article>
    </section>
  </main>
`;

const canvas = document.querySelector('#game-canvas');
const ctx = canvas.getContext('2d');
const statusLine = document.querySelector('#status-line');
const modeValue = document.querySelector('#mode-value');
const scoreValue = document.querySelector('#score-value');
const bestValue = document.querySelector('#best-value');
const waveValue = document.querySelector('#wave-value');
const styleValue = document.querySelector('#style-value');
const livesValue = document.querySelector('#lives-value');
const shieldsValue = document.querySelector('#shields-value');
const accuracyValue = document.querySelector('#accuracy-value');
const proofOutput = document.querySelector('#proof-output');
const eventFeed = document.querySelector('#event-feed');
const waveSchedule = document.querySelector('#wave-schedule');

const keys = {
  left: false,
  right: false,
};

let rafHandle = 0;
let lastFrameTime = 0;
let accumulatedMs = 0;

function drawRoundedRect(x, y, width, height, radius, fillStyle, strokeStyle = null) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
  ctx.fillStyle = fillStyle;
  ctx.fill();
  if (strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function formatPercent(value) {
  return `${Math.round(value * 100)}%`;
}

function drawBackground(snapshot) {
  const gradient = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
  gradient.addColorStop(0, '#050814');
  gradient.addColorStop(0.54, '#12294c');
  gradient.addColorStop(1, '#0f1628');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  for (let index = 0; index < 84; index += 1) {
    const x = (index * 113) % WORLD_WIDTH;
    const y = (index * 97 + Math.floor(snapshot.elapsedMs / 6)) % WORLD_HEIGHT;
    const size = index % 7 === 0 ? 2 : 1;
    ctx.fillStyle = index % 5 === 0 ? 'rgba(249, 214, 92, 0.85)' : 'rgba(255,255,255,0.75)';
    ctx.fillRect(x, y, size, size);
  }

  ctx.fillStyle = 'rgba(15, 31, 58, 0.84)';
  ctx.fillRect(0, 456, WORLD_WIDTH, WORLD_HEIGHT - 456);

  ctx.strokeStyle = 'rgba(105, 199, 255, 0.14)';
  ctx.lineWidth = 1;
  for (let lane = 0; lane < 10; lane += 1) {
    const x = 94 + lane * 84;
    ctx.beginPath();
    ctx.moveTo(x, 118);
    ctx.lineTo(x, WORLD_HEIGHT - 48);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(249, 214, 92, 0.18)';
  ctx.beginPath();
  ctx.moveTo(0, 454);
  ctx.lineTo(WORLD_WIDTH, 454);
  ctx.stroke();
}

function drawShieldCells(snapshot) {
  snapshot.shieldCells.forEach((cell) => {
    if (cell.hp <= 0) {
      return;
    }
    const hpRatio = cell.hp / cell.maxHp;
    const fill =
      hpRatio > 0.7 ? '#80ed99' : hpRatio > 0.34 ? '#ffd166' : '#ff6b6b';
    drawRoundedRect(cell.x, cell.y, cell.width, cell.height, 3, fill, 'rgba(255,255,255,0.12)');
  });
}

function drawInvader(invader, elapsedMs) {
  const bob = invader.status === 'diving' ? 0 : Math.sin((elapsedMs / 140) + invader.slotCol) * 2;
  const wingLift = invader.status === 'diving' ? 12 : Math.sin((elapsedMs / 130) + invader.slotRow) * 5;
  const x = invader.x;
  const y = invader.y + bob;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.beginPath();
  ctx.ellipse(x, y + 18, 18, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = invader.color;
  ctx.beginPath();
  ctx.ellipse(x, y, 16, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = invader.status === 'diving' ? '#ffe066' : '#f8f9fa';
  ctx.beginPath();
  ctx.moveTo(x - 16, y - 4);
  ctx.quadraticCurveTo(x - 30, y - 16 - wingLift, x - 6, y - 14);
  ctx.quadraticCurveTo(x - 10, y - 4, x - 16, y - 4);
  ctx.moveTo(x + 16, y - 4);
  ctx.quadraticCurveTo(x + 30, y - 16 - wingLift, x + 6, y - 14);
  ctx.quadraticCurveTo(x + 10, y - 4, x + 16, y - 4);
  ctx.fill();

  ctx.fillStyle = '#09111f';
  ctx.fillRect(x - 6, y - 4, 12, 7);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(x - 3, y + 8, 2, 10);
  ctx.fillRect(x + 1, y + 8, 2, 10);
}

function drawPlayer(snapshot) {
  const { player } = snapshot;
  if (player.respawnMs > 0) {
    ctx.strokeStyle = `rgba(132, 220, 255, ${0.35 + Math.sin(snapshot.elapsedMs / 70) * 0.15})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(player.x, player.y, 42, 28, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = '#f1faee';
  ctx.beginPath();
  ctx.moveTo(player.x, player.y - 24);
  ctx.lineTo(player.x + 24, player.y + 10);
  ctx.lineTo(player.x + 10, player.y + 10);
  ctx.lineTo(player.x + 14, player.y + 24);
  ctx.lineTo(player.x - 14, player.y + 24);
  ctx.lineTo(player.x - 10, player.y + 10);
  ctx.lineTo(player.x - 24, player.y + 10);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#56cfe1';
  ctx.beginPath();
  ctx.moveTo(player.x, player.y - 18);
  ctx.lineTo(player.x + 10, player.y + 6);
  ctx.lineTo(player.x, player.y);
  ctx.lineTo(player.x - 10, player.y + 6);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffe066';
  ctx.fillRect(player.x - 3, player.y - 20, 6, 20);
}

function drawProjectiles(snapshot) {
  snapshot.playerShots.forEach((shot) => {
    drawRoundedRect(shot.x - 3, shot.y - 12, 6, 18, 3, '#ffd166');
  });

  snapshot.enemyShots.forEach((shot) => {
    drawRoundedRect(shot.x - 3, shot.y - 8, 6, 16, 3, '#ff5d8f');
  });
}

function drawHud(snapshot) {
  drawRoundedRect(24, 24, 248, 82, 24, 'rgba(6, 12, 24, 0.78)', 'rgba(255,255,255,0.08)');
  ctx.fillStyle = '#f9d65c';
  ctx.font = '700 24px Avenir Next, Trebuchet MS, sans-serif';
  ctx.fillText(`Score ${snapshot.score}`, 42, 56);
  ctx.fillStyle = '#e9f5ff';
  ctx.font = '15px Avenir Next, Trebuchet MS, sans-serif';
  ctx.fillText(`Best ${snapshot.bestScore}`, 42, 82);
  ctx.fillText(`Wave ${snapshot.waveNumber}/${TOTAL_WAVES}`, 148, 82);

  drawRoundedRect(WORLD_WIDTH - 288, 24, 248, 82, 24, 'rgba(6, 12, 24, 0.78)', 'rgba(255,255,255,0.08)');
  ctx.fillStyle = '#e9f5ff';
  ctx.fillText(`Style ${snapshot.waveStyleLabel}`, WORLD_WIDTH - 262, 56);
  ctx.fillText(`Lives ${snapshot.lives} · Combo ${snapshot.combo}`, WORLD_WIDTH - 262, 82);

  drawRoundedRect(24, WORLD_HEIGHT - 54, WORLD_WIDTH - 48, 24, 14, 'rgba(255,255,255,0.08)');
  ctx.fillStyle = '#273469';
  ctx.fillRect(36, WORLD_HEIGHT - 46, WORLD_WIDTH - 72, 8);
  const shieldsRemaining = snapshot.shieldCells.filter((cell) => cell.hp > 0).length;
  const ratio = shieldsRemaining / Math.max(1, snapshot.shieldCells.length);
  ctx.fillStyle = '#80ed99';
  ctx.fillRect(36, WORLD_HEIGHT - 46, (WORLD_WIDTH - 72) * ratio, 8);
  ctx.fillStyle = '#dbe8ff';
  ctx.fillText(`Shield integrity ${Math.round(ratio * 100)}%`, 42, WORLD_HEIGHT - 60);
}

function drawOverlay(snapshot) {
  if (!['title', 'paused', 'victory', 'gameover'].includes(snapshot.mode)) {
    return;
  }

  ctx.fillStyle = 'rgba(5, 11, 24, 0.62)';
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  drawRoundedRect(214, 176, 532, 248, 34, 'rgba(11, 22, 40, 0.94)', 'rgba(255,255,255,0.14)');

  ctx.fillStyle = '#f9d65c';
  ctx.font = '700 34px Avenir Next, Trebuchet MS, sans-serif';
  const titleMap = {
    title: 'Prepare The Defense',
    paused: 'Paused Orbit',
    victory: 'Planet Saved',
    gameover: 'Base Overrun',
  };
  ctx.fillText(titleMap[snapshot.mode], 284, 244);

  ctx.fillStyle = '#e9f5ff';
  ctx.font = '18px Avenir Next, Trebuchet MS, sans-serif';
  const lines = {
    title: 'Start the cannon and survive four deterministic waves.',
    paused: 'Press P to resume or R to reset the run.',
    victory: 'Press Enter to restart the alternating-wave defense.',
    gameover: 'Press Enter to rebuild the shield wall.',
  };
  ctx.fillText(lines[snapshot.mode], 284, 286);
  ctx.fillText('Controls: move with arrows or A/D, fire with Space, pause with P, reset with R.', 284, 326);
}

function renderWaveSchedule(snapshot) {
  waveSchedule.innerHTML = WAVE_STYLES.map((style, index) => {
    const waveNumber = index + 1;
    const active = snapshot.waveNumber === waveNumber && snapshot.mode !== 'title';
    const complete = snapshot.waveClears >= waveNumber;
    const className = active ? 'schedule-item active' : complete ? 'schedule-item complete' : 'schedule-item';
    return `<li class="${className}"><span>Wave ${waveNumber}</span><strong>${style.label}</strong></li>`;
  }).join('');
}

function updatePanels(snapshot) {
  modeValue.textContent = snapshot.mode;
  scoreValue.textContent = String(snapshot.score);
  bestValue.textContent = String(snapshot.bestScore);
  waveValue.textContent = `${snapshot.waveNumber} / ${TOTAL_WAVES}`;
  styleValue.textContent = snapshot.waveStyleLabel;
  livesValue.textContent = String(snapshot.lives);
  shieldsValue.textContent = String(snapshot.shieldCells.filter((cell) => cell.hp > 0).length);
  accuracyValue.textContent = formatPercent(snapshot.shotsFired > 0 ? snapshot.hits / snapshot.shotsFired : 1);
  statusLine.textContent = snapshot.statusLine;
  proofOutput.textContent = JSON.stringify(JSON.parse(renderGameToText(snapshot)), null, 2);
  eventFeed.innerHTML = snapshot.recentEvents.map((event) => `<li>${event}</li>`).join('');
  renderWaveSchedule(snapshot);
}

function drawScene(snapshot) {
  drawBackground(snapshot);
  drawShieldCells(snapshot);
  snapshot.invaders.forEach((invader) => drawInvader(invader, snapshot.elapsedMs));
  drawProjectiles(snapshot);
  drawPlayer(snapshot);
  drawHud(snapshot);
  drawOverlay(snapshot);
}

function render() {
  const snapshot = game.getState();
  drawScene(snapshot);
  updatePanels(snapshot);
}

function setMoveFromHeldKeys() {
  if (scriptedDemo) {
    return;
  }
  const move = Number(keys.right) - Number(keys.left);
  game.setMoveDirection(move);
}

function runSimulation(totalMs) {
  const steps = Math.max(1, Math.round(totalMs / FIXED_STEP_MS));
  for (let index = 0; index < steps; index += 1) {
    if (scriptedDemo) {
      const input = computePilotInput(game.getState());
      if (input.start) {
        game.start();
      }
      game.setMoveDirection(input.move ?? 0);
      if (input.fire) {
        game.queueFire();
      }
    } else {
      setMoveFromHeldKeys();
    }
    game.advance(FIXED_STEP_MS);
  }
  render();
}

function startRealtimeLoop(frameTime) {
  if (!lastFrameTime) {
    lastFrameTime = frameTime;
  }
  accumulatedMs += Math.min(80, frameTime - lastFrameTime);
  lastFrameTime = frameTime;

  while (accumulatedMs >= FIXED_STEP_MS) {
    runSimulation(FIXED_STEP_MS);
    accumulatedMs -= FIXED_STEP_MS;
  }

  rafHandle = window.requestAnimationFrame(startRealtimeLoop);
}

function requestFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.();
  } else {
    document.exitFullscreen?.();
  }
}

function startGame() {
  game.start();
  render();
}

document.querySelectorAll('[data-action]').forEach((button) => {
  const action = button.getAttribute('data-action');
  if (action === 'left' || action === 'right') {
    button.addEventListener('pointerdown', () => {
      if (scriptedDemo) {
        return;
      }
      keys[action] = true;
      setMoveFromHeldKeys();
    });
    const clear = () => {
      keys[action] = false;
      setMoveFromHeldKeys();
    };
    button.addEventListener('pointerup', clear);
    button.addEventListener('pointerleave', clear);
    return;
  }

  button.addEventListener('click', () => {
    if (action === 'start') {
      startGame();
    } else if (action === 'fire') {
      game.queueFire();
      render();
    } else if (action === 'pause') {
      game.togglePause();
      render();
    } else if (action === 'reset') {
      game.reset();
      render();
    }
  });
});

window.addEventListener('keydown', (event) => {
  if (event.code === 'ArrowLeft' || event.code === 'KeyA') {
    keys.left = true;
  } else if (event.code === 'ArrowRight' || event.code === 'KeyD') {
    keys.right = true;
  } else if (event.code === 'Enter') {
    startGame();
  } else if (event.code === 'Space') {
    event.preventDefault();
    game.queueFire();
  } else if (event.code === 'KeyP') {
    game.togglePause();
  } else if (event.code === 'KeyR') {
    game.reset();
  } else if (event.code === 'KeyF') {
    requestFullscreen();
  }

  setMoveFromHeldKeys();
  render();
});

window.addEventListener('keyup', (event) => {
  if (event.code === 'ArrowLeft' || event.code === 'KeyA') {
    keys.left = false;
  } else if (event.code === 'ArrowRight' || event.code === 'KeyD') {
    keys.right = false;
  }
  setMoveFromHeldKeys();
});

window.advanceTime = (ms = FIXED_STEP_MS) => {
  runSimulation(ms);
  return game.getState();
};

window.render_game_to_text = () => renderGameToText(game.getState());

render();

if (!manualClock) {
  rafHandle = window.requestAnimationFrame(startRealtimeLoop);
}

window.addEventListener('beforeunload', () => {
  if (rafHandle) {
    window.cancelAnimationFrame(rafHandle);
  }
});
