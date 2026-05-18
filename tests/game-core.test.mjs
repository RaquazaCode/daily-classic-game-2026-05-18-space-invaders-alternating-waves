import assert from 'node:assert/strict';
import test from 'node:test';
import { createGame, renderGameToText } from '../src/game-core.js';

test('game starts into the first wave', () => {
  const game = createGame();
  game.start();
  const state = game.getState();

  assert.equal(state.mode, 'running');
  assert.equal(state.waveNumber, 1);
  assert.equal(state.invadersRemaining, 40);
});

test('pause prevents elapsed time from advancing', () => {
  const game = createGame();
  game.start();
  game.advance(300);
  game.togglePause();
  const paused = game.getState();
  game.advance(500);

  assert.equal(game.getState().elapsedMs, paused.elapsedMs);
});

test('render_game_to_text exposes automation hooks', () => {
  const game = createGame();
  game.start();
  const payload = JSON.parse(renderGameToText(game.getState()));

  assert.equal(payload.mode, 'running');
  assert.equal(typeof payload.waveStyle, 'string');
  assert.equal(typeof payload.invadersRemaining, 'number');
  assert.equal(payload.coordinateSystem, 'origin top-left, x right, y down');
});

