import './style.css';
import { FIXED_STEP_MS, WORLD_HEIGHT, WORLD_WIDTH, createGame, renderGameToText } from './game-core.js';

const game = createGame();
const app = document.querySelector('#app');

app.innerHTML = `
  <main class="shell">
    <section class="hero">
      <div class="copy">
        <p class="eyebrow">Daily Classic Game · 2026-05-18</p>
        <h1>Space Invaders: Alternating Waves</h1>
        <p class="lede">
          Scaffold in place for a deterministic Space Invaders reinterpretation with alternating alien formations.
        </p>
        <div class="controls">
          <button type="button" data-action="start">Start</button>
          <button type="button" data-action="pause">Pause</button>
          <button type="button" data-action="reset">Reset</button>
        </div>
      </div>
      <canvas id="game-canvas" width="${WORLD_WIDTH}" height="${WORLD_HEIGHT}" aria-label="Space Invaders alternating waves canvas"></canvas>
    </section>
    <section class="panel-row">
      <article class="panel">
        <h2>Status</h2>
        <pre id="state-output"></pre>
      </article>
      <article class="panel">
        <h2>Hooks</h2>
        <p>`window.advanceTime(ms)` and `window.render_game_to_text()` are already wired.</p>
      </article>
    </section>
  </main>
`;

const canvas = document.querySelector('#game-canvas');
const ctx = canvas.getContext('2d');
const stateOutput = document.querySelector('#state-output');

function draw(state) {
  const background = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
  background.addColorStop(0, '#040915');
  background.addColorStop(1, '#102449');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  ctx.fillStyle = '#d9ed92';
  ctx.font = '700 28px Trebuchet MS';
  ctx.fillText(state.mode === 'title' ? 'Ready for alternating waves' : `Wave ${state.waveNumber}`, 40, 64);

  ctx.fillStyle = '#8ecae6';
  ctx.fillRect(state.player.x - 28, state.player.y - 12, 56, 24);

  ctx.fillStyle = '#f4d35e';
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      ctx.fillRect(160 + col * 72, 140 + row * 56, 42, 24);
    }
  }
}

function syncStateOutput() {
  stateOutput.textContent = JSON.stringify(game.getState(), null, 2);
}

function render() {
  const state = game.getState();
  draw(state);
  syncStateOutput();
}

document.querySelectorAll('[data-action]').forEach((button) => {
  button.addEventListener('click', () => {
    const action = button.getAttribute('data-action');
    if (action === 'start') {
      game.start();
    } else if (action === 'pause') {
      game.togglePause();
    } else if (action === 'reset') {
      game.reset();
    }
    render();
  });
});

window.addEventListener('keydown', (event) => {
  if (event.code === 'Enter') {
    game.start();
  } else if (event.code === 'KeyP') {
    game.togglePause();
  } else if (event.code === 'KeyR') {
    game.reset();
  }
  render();
});

window.advanceTime = (ms = FIXED_STEP_MS) => {
  const steps = Math.max(1, Math.round(ms / FIXED_STEP_MS));
  for (let index = 0; index < steps; index += 1) {
    game.advance(FIXED_STEP_MS);
  }
  render();
  return game.getState();
};

window.render_game_to_text = () => renderGameToText(game.getState());

render();

