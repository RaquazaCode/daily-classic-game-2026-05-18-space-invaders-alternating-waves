import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceWithPilot } from '../src/autopilot.js';
import { PLAYER_START_X, createGame, renderGameToText } from '../src/game-core.js';

test('pilot clears the opening wave and reaches the alternating second wave', () => {
  const game = createGame({ seed: 20260518 });
  let snapshot = game.getState();

  for (let index = 0; index < 560; index += 1) {
    snapshot = advanceWithPilot(game, 100);
    if (snapshot.waveClears >= 1 && snapshot.waveNumber >= 2) {
      break;
    }
  }

  assert(snapshot.waveClears >= 1, `expected the opening wave to clear, got ${snapshot.waveClears}`);
  assert(snapshot.waveNumber >= 2 || snapshot.mode === 'victory');
  assert(snapshot.score >= 1800, `expected meaningful scoring, got ${snapshot.score}`);
});

test('showcase starts can jump directly into later wave styles', () => {
  const sweepGame = createGame({ seed: 20260518, startWaveNumber: 2 });
  const diveGame = createGame({ seed: 20260518, startWaveNumber: 3 });

  const sweep = sweepGame.start();
  const dive = diveGame.start();

  assert.equal(sweep.waveStyle, 'sweep');
  assert.equal(sweep.waveClears, 1);
  assert.equal(dive.waveStyle, 'dive');
  assert.equal(dive.waveClears, 2);
});

test('pause freezes elapsed time and reset preserves best score shell', () => {
  const game = createGame({ seed: 20260518 });
  advanceWithPilot(game, 2200);
  const live = game.getState();

  game.togglePause();
  const paused = game.getState();
  game.advance(2000);
  const pausedAfter = game.getState();
  assert.equal(pausedAfter.elapsedMs, paused.elapsedMs);
  assert.deepEqual(pausedAfter.enemyShots, paused.enemyShots);

  game.reset();
  const reset = game.getState();
  assert.equal(reset.mode, 'title');
  assert.equal(reset.score, 0);
  assert.equal(reset.player.x, PLAYER_START_X);
  assert(reset.bestScore >= live.score);
});

test('render_game_to_text exposes deterministic automation fields', () => {
  const game = createGame({ seed: 20260518 });
  advanceWithPilot(game, 1600);
  const payload = JSON.parse(renderGameToText(game.getState()));

  assert.equal(typeof payload.waveStyle, 'string');
  assert.equal(typeof payload.shieldsRemaining, 'number');
  assert.equal(typeof payload.accuracy, 'number');
  assert(Array.isArray(payload.hotInvaders));
  assert(Array.isArray(payload.enemyProjectiles));
  assert.equal(payload.coordinateSystem, 'origin top-left, x right, y down');
});
