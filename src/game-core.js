export const WORLD_WIDTH = 960;
export const WORLD_HEIGHT = 720;
export const FIXED_STEP_MS = 50;
export const PLAYER_Y = WORLD_HEIGHT - 86;
export const PLAYER_START_X = WORLD_WIDTH / 2;
export const TOTAL_WAVES = 4;

const PLAYER_WIDTH = 58;
const PLAYER_HEIGHT = 24;
const PLAYER_HALF_W = PLAYER_WIDTH / 2;
const PLAYER_HALF_H = PLAYER_HEIGHT / 2;
const PLAYER_SPEED = 350;
const PLAYER_FIRE_INTERVAL_MS = 145;
const PLAYER_SHOT_SPEED = 700;
const ENEMY_SHOT_SPEED = 210;
const PLAYER_RESPAWN_MS = 900;
const WAVE_DELAY_MS = 1200;
const MAX_LIVES = 4;
const SLOT_GAP_X = 74;
const SLOT_GAP_Y = 52;
const FORMATION_LEFT_BOUND = 110;
const FORMATION_RIGHT_BOUND = WORLD_WIDTH - 110;
const INVADER_HALF_W = 20;
const INVADER_HALF_H = 16;
const BOTTOM_BREACH_Y = PLAYER_Y - 94;

const ROW_POINTS = [50, 40, 30, 20, 10];
const ROW_COLORS = ['#ff5d8f', '#ff9f1c', '#f9d65c', '#70e000', '#56cfe1'];

export const WAVE_STYLES = [
  {
    key: 'formation',
    label: 'Formation Lock',
    horizontalSpeed: 50,
    fireIntervalMs: 1600,
    diveIntervalMs: 0,
    stepDown: 26,
    sweepAmplitude: 0,
    verticalPulse: 0,
  },
  {
    key: 'sweep',
    label: 'Sweep Arc',
    horizontalSpeed: 72,
    fireIntervalMs: 1380,
    diveIntervalMs: 0,
    stepDown: 28,
    sweepAmplitude: 18,
    verticalPulse: 5,
  },
  {
    key: 'dive',
    label: 'Dive Pressure',
    horizontalSpeed: 58,
    fireIntervalMs: 1240,
    diveIntervalMs: 2150,
    stepDown: 30,
    sweepAmplitude: 8,
    verticalPulse: 2,
  },
  {
    key: 'mixed',
    label: 'Final Spiral',
    horizontalSpeed: 82,
    fireIntervalMs: 1080,
    diveIntervalMs: 1700,
    stepDown: 32,
    sweepAmplitude: 14,
    verticalPulse: 4,
  },
];

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function round(value) {
  return Math.round(value * 100) / 100;
}

function normalizeSeed(seed) {
  if (typeof seed === 'number' && Number.isFinite(seed)) {
    return Math.abs(Math.trunc(seed)) || 1;
  }

  const text = String(seed ?? 'space-invaders');
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0 || 1;
}

function nextRandom(state) {
  state.rngState = (Math.imul(state.rngState, 1664525) + 1013904223) >>> 0;
  return state.rngState / 4294967296;
}

function pushEvent(state, message) {
  state.recentEvents.push(message);
  if (state.recentEvents.length > 8) {
    state.recentEvents.shift();
  }
}

function syncBestScore(state) {
  state.bestScore = Math.max(state.bestScore, state.score);
}

function awardScore(state, points, message) {
  state.score += points;
  syncBestScore(state);
  if (message) {
    pushEvent(state, `${message} +${points}.`);
  }
}

function currentStyleForWave(waveNumber) {
  return WAVE_STYLES[(Math.max(1, waveNumber) - 1) % WAVE_STYLES.length];
}

function buildShieldCells() {
  const bunkerXs = [148, 346, 544, 742];
  const cells = [];
  bunkerXs.forEach((baseX, bunkerIndex) => {
    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 7; col += 1) {
        if (row === 0 && (col === 0 || col === 6)) {
          continue;
        }
        if (row === 3 && (col === 0 || col === 3 || col === 6)) {
          continue;
        }

        const maxHp = row < 2 ? 3 : 2;
        cells.push({
          id: `${bunkerIndex}-${row}-${col}`,
          bunkerIndex,
          x: baseX + col * 14,
          y: 520 + row * 12,
          width: 12,
          height: 10,
          hp: maxHp,
          maxHp,
        });
      }
    }
  });
  return cells;
}

function computeAccuracy(state) {
  return state.shotsFired > 0 ? round(state.hits / state.shotsFired) : 1;
}

function createFreshState(seed, sessionBestScore = 0) {
  return {
    seed,
    rngState: normalizeSeed(seed),
    mode: 'title',
    elapsedMs: 0,
    score: 0,
    bestScore: sessionBestScore,
    lives: MAX_LIVES,
    shotsFired: 0,
    hits: 0,
    combo: 0,
    maxCombo: 0,
    enemyKills: 0,
    shieldsAbsorbed: 0,
    waveNumber: 0,
    waveStyle: WAVE_STYLES[0].key,
    waveStyleLabel: WAVE_STYLES[0].label,
    waveEnemyCount: 0,
    waveClears: 0,
    lastWaveBonus: 0,
    formationOriginX: 0,
    formationOriginY: 0,
    formationDirection: 1,
    enemyFireMs: 0,
    enemyDiveMs: 0,
    nextWaveMs: 0,
    fireCooldownMs: 0,
    player: {
      x: PLAYER_START_X,
      y: PLAYER_Y,
      width: PLAYER_WIDTH,
      height: PLAYER_HEIGHT,
      respawnMs: 0,
    },
    invaders: [],
    playerShots: [],
    enemyShots: [],
    shieldCells: buildShieldCells(),
    statusLine: 'Press Start or Enter to repel the first wave.',
    recentEvents: [
      'Enter starts the defense.',
      'Arrow keys or A/D move the cannon.',
      'Space fires. P pauses. R resets.',
    ],
  };
}

function wavePatterns(waveNumber) {
  if (waveNumber === 1) {
    return [
      [2, 3, 4, 5],
      [1, 2, 3, 4, 5, 6],
      [0, 1, 2, 3, 4, 5, 6, 7],
      [1, 2, 3, 4, 5, 6],
      [2, 3, 4, 5],
    ];
  }

  if (waveNumber === 2) {
    return [
      [1, 2, 3, 4, 5, 6],
      [0, 1, 2, 3, 4, 5, 6, 7],
      [1, 2, 3, 4, 5, 6],
      [0, 1, 2, 3, 4, 5, 6, 7],
      [1, 2, 3, 4, 5, 6],
    ];
  }

  if (waveNumber === 3) {
    return [
      [1, 2, 3, 4, 5, 6],
      [0, 1, 2, 3, 4, 5, 6, 7],
      [1, 2, 3, 4, 5, 6],
      [0, 1, 2, 3, 4, 5, 6, 7],
      [1, 2, 3, 4, 5, 6],
    ];
  }

  return [
    [1, 2, 3, 4, 5, 6],
    [0, 1, 2, 3, 4, 5, 6, 7],
    [1, 2, 3, 4, 5, 6],
    [0, 1, 2, 3, 4, 5, 6, 7],
    [1, 2, 3, 4, 5, 6],
  ];
}

function buildWaveInvaders(state) {
  const patterns = wavePatterns(state.waveNumber);
  const invaders = [];
  patterns.forEach((columns, row) => {
    columns.forEach((slotCol, indexKey) => {
      invaders.push({
        id: `${state.waveNumber}-${row}-${slotCol}`,
        slotRow: row,
        slotCol,
        x: 0,
        y: 0,
        width: INVADER_HALF_W * 2,
        height: INVADER_HALF_H * 2,
        status: 'formation',
        points: ROW_POINTS[row],
        color: ROW_COLORS[row],
        diveElapsedMs: 0,
        diveAmplitude: 0,
        diveSpeed: 0,
        divePhase: 0,
        diveTargetX: 0,
        diveStartX: 0,
        diveStartY: 0,
        firedDuringDive: false,
        indexKey,
      });
    });
  });
  return invaders;
}

function syncFormationEnemyPositions(state) {
  const style = currentStyleForWave(state.waveNumber);
  state.invaders.forEach((invader) => {
    if (invader.status !== 'formation') {
      return;
    }

    const baseX = state.formationOriginX + invader.slotCol * SLOT_GAP_X;
    const baseY = state.formationOriginY + invader.slotRow * SLOT_GAP_Y;
    const waveTime = state.elapsedMs / 320;
    const sweepSign = invader.slotRow % 2 === 0 ? 1 : -1;
    const sweepOffset = Math.sin(waveTime + invader.slotCol * 0.4 + invader.slotRow * 0.7) * style.sweepAmplitude * sweepSign;
    const pulseOffset = Math.sin((state.elapsedMs / 460) + invader.slotCol * 0.35) * style.verticalPulse;

    invader.x = baseX + sweepOffset;
    invader.y = baseY + pulseOffset;
  });
}

function computeEnemyFireIntervalMs(state) {
  return Math.max(520, currentStyleForWave(state.waveNumber).fireIntervalMs - state.waveClears * 40);
}

function restoreWaveSpacing(state) {
  state.enemyShots = [];
  state.playerShots = [];
  state.formationOriginY = 118 + (state.waveNumber - 1) * 10;
  state.formationDirection = 1;
  state.invaders.forEach((invader) => {
    invader.status = 'formation';
    invader.firedDuringDive = false;
  });
  syncFormationEnemyPositions(state);
}

function loseLife(state, reason) {
  state.lives -= 1;
  state.combo = 0;
  state.playerShots = [];
  state.enemyShots = [];

  if (state.lives <= 0) {
    syncBestScore(state);
    state.mode = 'gameover';
    state.player.respawnMs = 0;
    state.statusLine = 'The base is gone. Press Enter to rebuild the defense.';
    pushEvent(state, `${reason} Final ship lost.`);
    return;
  }

  state.player = {
    ...state.player,
    x: PLAYER_START_X,
    respawnMs: PLAYER_RESPAWN_MS,
  };
  state.statusLine = 'Ship rebuilt. Reclaim the shield line.';
  pushEvent(state, `${reason} ${state.lives} ships remain.`);
  restoreWaveSpacing(state);
}

function startWave(state) {
  state.waveNumber += 1;
  const style = currentStyleForWave(state.waveNumber);
  state.waveStyle = style.key;
  state.waveStyleLabel = style.label;
  state.lastWaveBonus = 0;
  state.nextWaveMs = 0;
  state.fireCooldownMs = 0;
  state.formationOriginX = 156 + ((state.waveNumber + 1) % 2) * 18;
  state.formationOriginY = 118 + (state.waveNumber - 1) * 10;
  state.formationDirection = state.waveNumber % 2 === 0 ? -1 : 1;
  state.enemyFireMs = computeEnemyFireIntervalMs(state);
  state.enemyDiveMs = style.diveIntervalMs;
  state.invaders = buildWaveInvaders(state);
  state.waveEnemyCount = state.invaders.length;
  syncFormationEnemyPositions(state);
  state.statusLine = `${style.label} enters the lane. Protect the shields.`;
  pushEvent(state, `Wave ${state.waveNumber}/${TOTAL_WAVES}: ${style.label}.`);
}

function triggerVictory(state) {
  syncBestScore(state);
  state.mode = 'victory';
  state.playerShots = [];
  state.enemyShots = [];
  state.statusLine = 'All alternating waves repelled. Press Enter to defend again.';
  pushEvent(state, 'Victory. The final spiral collapsed.');
}

function scheduleNextWaveOrVictory(state) {
  state.waveClears += 1;
  const shieldsRemaining = state.shieldCells.filter((cell) => cell.hp > 0).length;
  state.lastWaveBonus = 520 + state.waveNumber * 120 + shieldsRemaining * 4 + state.lives * 90;
  awardScore(state, state.lastWaveBonus, `${state.waveStyleLabel} cleared`);

  if (state.waveNumber >= TOTAL_WAVES) {
    triggerVictory(state);
    return;
  }

  const nextStyle = currentStyleForWave(state.waveNumber + 1);
  state.playerShots = [];
  state.enemyShots = [];
  state.nextWaveMs = WAVE_DELAY_MS;
  state.statusLine = `Charging ${nextStyle.label}. Next wave arrives in ${(WAVE_DELAY_MS / 1000).toFixed(1)}s.`;
  pushEvent(state, `${nextStyle.label} is approaching from deep orbit.`);
}

function updateFormation(state, dtMs) {
  const style = currentStyleForWave(state.waveNumber);
  state.formationOriginX += state.formationDirection * style.horizontalSpeed * (dtMs / 1000);
  const left = state.formationOriginX;
  const right = state.formationOriginX + 7 * SLOT_GAP_X;

  if (left <= FORMATION_LEFT_BOUND || right >= FORMATION_RIGHT_BOUND) {
    state.formationDirection *= -1;
    state.formationOriginX = clamp(state.formationOriginX, FORMATION_LEFT_BOUND, FORMATION_RIGHT_BOUND - 7 * SLOT_GAP_X);
    state.formationOriginY += style.stepDown;
  }

  syncFormationEnemyPositions(state);
}

function candidateShooters(state) {
  return state.invaders.filter((invader) => {
    if (invader.status !== 'formation') {
      return false;
    }

    const blocker = state.invaders.find(
      (other) => other.status === 'formation' && other.slotCol === invader.slotCol && other.slotRow > invader.slotRow
    );
    return !blocker;
  });
}

function spawnEnemyShot(state, invader) {
  const drift = clamp((state.player.x - invader.x) / 160, -1.1, 1.1);
  state.enemyShots.push({
    x: invader.x,
    y: invader.y + 12,
    vx: drift * 58,
    vy: ENEMY_SHOT_SPEED + state.waveNumber * 12,
  });
}

function maybeFireEnemyShot(state) {
  const shooters = candidateShooters(state);
  if (!shooters.length) {
    return;
  }
  const shooter = shooters[Math.floor(nextRandom(state) * shooters.length)];
  spawnEnemyShot(state, shooter);
}

function maybeTriggerDive(state) {
  const style = currentStyleForWave(state.waveNumber);
  if (style.diveIntervalMs <= 0) {
    return;
  }

  const candidates = state.invaders.filter((invader) => invader.status === 'formation' && invader.slotRow >= 2);
  if (!candidates.length) {
    return;
  }

  const invader = candidates[Math.floor(nextRandom(state) * candidates.length)];
  invader.status = 'diving';
  invader.diveElapsedMs = 0;
  invader.diveAmplitude = 38 + nextRandom(state) * 32;
  invader.diveSpeed = 212 + state.waveNumber * 14;
  invader.divePhase = nextRandom(state) * Math.PI * 2;
  invader.diveStartX = invader.x;
  invader.diveStartY = invader.y;
  invader.diveTargetX = clamp(
    state.player.x + (nextRandom(state) - 0.5) * 180,
    FORMATION_LEFT_BOUND,
    FORMATION_RIGHT_BOUND
  );
  invader.firedDuringDive = false;
}

function updateDivingInvaders(state, dtMs) {
  state.invaders.forEach((invader) => {
    if (invader.status !== 'diving') {
      return;
    }

    invader.diveElapsedMs += dtMs;
    const seconds = invader.diveElapsedMs / 1000;
    const seekFactor = Math.min(1, seconds / 1.6);
    const seekOffset = (invader.diveTargetX - invader.diveStartX) * seekFactor * 0.45;
    invader.x =
      invader.diveStartX +
      Math.sin(seconds * 4.8 + invader.divePhase) * invader.diveAmplitude +
      seekOffset;
    invader.y += invader.diveSpeed * (dtMs / 1000);

    if (!invader.firedDuringDive && invader.y >= 280) {
      spawnEnemyShot(state, invader);
      invader.firedDuringDive = true;
    }

    if (invader.y >= WORLD_HEIGHT + 48) {
      invader.status = 'formation';
      invader.y = state.formationOriginY + invader.slotRow * SLOT_GAP_Y;
      syncFormationEnemyPositions(state);
    }
  });
}

function hitShieldCell(shot, cell) {
  return (
    shot.x >= cell.x - 3 &&
    shot.x <= cell.x + cell.width + 3 &&
    shot.y >= cell.y - 3 &&
    shot.y <= cell.y + cell.height + 3
  );
}

function applyShotToShield(state, shot, owner) {
  for (const cell of state.shieldCells) {
    if (cell.hp <= 0) {
      continue;
    }

    if (!hitShieldCell(shot, cell)) {
      continue;
    }

    cell.hp = Math.max(0, cell.hp - 1);
    if (owner === 'enemy') {
      state.shieldsAbsorbed += 1;
    }
    return true;
  }
  return false;
}

function hitInvader(shot, invader) {
  return (
    Math.abs(shot.x - invader.x) <= INVADER_HALF_W &&
    Math.abs(shot.y - invader.y) <= INVADER_HALF_H + 8
  );
}

function hitPlayer(projectile, player) {
  return (
    Math.abs(projectile.x - player.x) <= PLAYER_HALF_W + 4 &&
    Math.abs(projectile.y - player.y) <= PLAYER_HALF_H + 8
  );
}

function firePlayerShot(state) {
  state.playerShots.push({
    x: state.player.x,
    y: state.player.y - 18,
    vy: -PLAYER_SHOT_SPEED,
  });
  state.fireCooldownMs = PLAYER_FIRE_INTERVAL_MS;
  state.shotsFired += 1;
}

function updateProjectiles(state, dtMs) {
  const nextPlayerShots = [];
  let clearedWave = false;
  state.playerShots.forEach((shot) => {
    shot.y += shot.vy * (dtMs / 1000);
    if (shot.y < -24) {
      return;
    }

    if (applyShotToShield(state, shot, 'player')) {
      return;
    }

    for (let index = 0; index < state.invaders.length; index += 1) {
      const invader = state.invaders[index];
      if (!hitInvader(shot, invader)) {
        continue;
      }

      const diveBonus = invader.status === 'diving' ? 30 : 0;
      const comboBonus = Math.min(90, state.combo * 6);
      state.invaders.splice(index, 1);
      state.hits += 1;
      state.enemyKills += 1;
      state.combo += 1;
      state.maxCombo = Math.max(state.maxCombo, state.combo);
      awardScore(state, invader.points + diveBonus + comboBonus, `${invader.status === 'diving' ? 'Dive intercept' : 'Invader down'}`);

      if (!state.invaders.length) {
        scheduleNextWaveOrVictory(state);
        clearedWave = true;
      }
      return;
    }

    nextPlayerShots.push(shot);
  });
  state.playerShots = nextPlayerShots;

  const nextEnemyShots = [];
  let lostLife = false;
  state.enemyShots.forEach((shot) => {
    shot.x += shot.vx * (dtMs / 1000);
    shot.y += shot.vy * (dtMs / 1000);
    if (shot.y > WORLD_HEIGHT + 30 || shot.x < -20 || shot.x > WORLD_WIDTH + 20) {
      return;
    }

    if (applyShotToShield(state, shot, 'enemy')) {
      return;
    }

    if (state.player.respawnMs <= 0 && hitPlayer(shot, state.player)) {
      loseLife(state, 'Enemy fire broke through.');
      lostLife = true;
      return;
    }

    nextEnemyShots.push(shot);
  });
  state.enemyShots = nextEnemyShots;

  if (clearedWave || state.nextWaveMs > 0 || state.mode === 'victory') {
    state.playerShots = [];
    state.enemyShots = [];
  }

  if (lostLife || state.player.respawnMs > 0 || state.mode === 'gameover') {
    state.playerShots = [];
    state.enemyShots = [];
  }
}

function updatePlayer(state, controls, dtMs) {
  if (state.player.respawnMs > 0) {
    state.player.respawnMs = Math.max(0, state.player.respawnMs - dtMs);
  }

  state.player.x = clamp(
    state.player.x + controls.move * PLAYER_SPEED * (dtMs / 1000),
    60,
    WORLD_WIDTH - 60
  );

  state.fireCooldownMs = Math.max(0, state.fireCooldownMs - dtMs);
  if (
    controls.fireQueued &&
    state.fireCooldownMs <= 0 &&
    state.player.respawnMs <= 0 &&
    state.nextWaveMs <= 0
  ) {
    firePlayerShot(state);
  }
}

function checkBreachOrDiveCollision(state) {
  for (const invader of state.invaders) {
    if (invader.y >= BOTTOM_BREACH_Y) {
      loseLife(state, 'Invaders breached the shield line.');
      return;
    }

    if (
      invader.status === 'diving' &&
      state.player.respawnMs <= 0 &&
      Math.abs(invader.x - state.player.x) <= INVADER_HALF_W + PLAYER_HALF_W &&
      Math.abs(invader.y - state.player.y) <= INVADER_HALF_H + PLAYER_HALF_H
    ) {
      loseLife(state, 'A diving invader clipped the cannon.');
      return;
    }
  }
}

function updateWaveTimers(state, dtMs) {
  if (state.nextWaveMs > 0) {
    state.nextWaveMs = Math.max(0, state.nextWaveMs - dtMs);
    if (state.nextWaveMs === 0) {
      startWave(state);
    }
    return;
  }

  state.enemyFireMs -= dtMs;
  if (state.enemyFireMs <= 0) {
    maybeFireEnemyShot(state);
    state.enemyFireMs = computeEnemyFireIntervalMs(state);
  }

  state.enemyDiveMs -= dtMs;
  if (state.enemyDiveMs <= 0) {
    maybeTriggerDive(state);
    state.enemyDiveMs = currentStyleForWave(state.waveNumber).diveIntervalMs || 999999;
  }
}

function updateRunningState(state, controls, dtMs) {
  state.elapsedMs += dtMs;
  updatePlayer(state, controls, dtMs);
  updateWaveTimers(state, dtMs);

  if (state.mode !== 'running') {
    return;
  }

  if (state.nextWaveMs <= 0) {
    updateFormation(state, dtMs);
    updateDivingInvaders(state, dtMs);
  }
  updateProjectiles(state, dtMs);
  checkBreachOrDiveCollision(state);

  if (state.mode === 'running') {
    state.statusLine =
      state.nextWaveMs > 0
        ? `Charging next wave: ${currentStyleForWave(state.waveNumber + 1).label}.`
        : `${state.waveStyleLabel} active. ${state.invaders.length} invaders remain.`;
  }
}

function condensedInvaders(state) {
  return [...state.invaders]
    .sort((left, right) => {
      if (left.status !== right.status) {
        return left.status === 'diving' ? -1 : 1;
      }
      if (left.y !== right.y) {
        return right.y - left.y;
      }
      return Math.abs(left.x - state.player.x) - Math.abs(right.x - state.player.x);
    })
    .slice(0, 6)
    .map((invader) => ({
      x: round(invader.x),
      y: round(invader.y),
      row: invader.slotRow,
      status: invader.status,
      points: invader.points,
    }));
}

function condensedProjectiles(projectiles) {
  return projectiles.slice(0, 6).map((shot) => ({
    x: round(shot.x),
    y: round(shot.y),
  }));
}

export function renderGameToText(state) {
  return JSON.stringify({
    mode: state.mode,
    score: state.score,
    bestScore: state.bestScore,
    lives: state.lives,
    waveNumber: state.waveNumber,
    waveStyle: state.waveStyle,
    waveStyleLabel: state.waveStyleLabel,
    waveClears: state.waveClears,
    invadersRemaining: state.invaders.length,
    shieldsRemaining: state.shieldCells.filter((cell) => cell.hp > 0).length,
    combo: state.combo,
    maxCombo: state.maxCombo,
    lastWaveBonus: state.lastWaveBonus,
    accuracy: computeAccuracy(state),
    nextWaveMs: state.nextWaveMs,
    player: {
      x: round(state.player.x),
      y: round(state.player.y),
      respawnMs: state.player.respawnMs,
    },
    hotInvaders: condensedInvaders(state),
    enemyProjectiles: condensedProjectiles(state.enemyShots),
    playerProjectiles: condensedProjectiles(state.playerShots),
    statusLine: state.statusLine,
    coordinateSystem: 'origin top-left, x right, y down',
    recentEvents: state.recentEvents,
  });
}

export function createGame({ seed = 20260518, startWaveNumber = 1 } = {}) {
  let sessionBestScore = 0;
  let state = createFreshState(seed, sessionBestScore);
  const initialWaveNumber = clamp(Math.trunc(startWaveNumber) || 1, 1, TOTAL_WAVES);
  const controls = {
    move: 0,
    fireQueued: false,
  };

  function consumeControls() {
    const snapshot = {
      move: controls.move,
      fireQueued: controls.fireQueued,
    };
    controls.fireQueued = false;
    return snapshot;
  }

  return {
    getState() {
      return structuredClone(state);
    },
    setMoveDirection(direction) {
      controls.move = clamp(direction, -1, 1);
    },
    queueFire() {
      controls.fireQueued = true;
    },
    start() {
      if (state.mode === 'running') {
        return this.getState();
      }

      sessionBestScore = Math.max(sessionBestScore, state.bestScore);
      state = createFreshState(seed, sessionBestScore);
      state.mode = 'running';
      state.waveClears = initialWaveNumber - 1;
      state.waveNumber = initialWaveNumber - 1;
      startWave(state);
      if (initialWaveNumber > 1) {
        pushEvent(state, `Showcase start armed at wave ${initialWaveNumber}.`);
      }
      return this.getState();
    },
    togglePause() {
      if (state.mode === 'running') {
        state.mode = 'paused';
        state.statusLine = 'Paused. Press P to resume.';
      } else if (state.mode === 'paused') {
        state.mode = 'running';
        state.statusLine = `${state.waveStyleLabel} active. ${state.invaders.length} invaders remain.`;
      }
      return this.getState();
    },
    reset() {
      sessionBestScore = Math.max(sessionBestScore, state.bestScore);
      state = createFreshState(seed, sessionBestScore);
      controls.move = 0;
      controls.fireQueued = false;
      return this.getState();
    },
    advance(ms = FIXED_STEP_MS) {
      const steps = Math.max(1, Math.round(ms / FIXED_STEP_MS));
      for (let index = 0; index < steps; index += 1) {
        if (state.mode !== 'running') {
          consumeControls();
          continue;
        }
        const controlSnapshot = consumeControls();
        updateRunningState(state, controlSnapshot, FIXED_STEP_MS);
      }
      return this.getState();
    },
  };
}
