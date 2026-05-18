import assert from 'node:assert/strict';
import { createGame, renderGameToText } from '../src/game-core.js';

const game = createGame();
game.start();
game.advance(1200);
const state = game.getState();

assert.equal(state.mode, 'running');
assert.equal(state.waveNumber, 1);
assert.equal(state.invadersRemaining, 40);

console.log(renderGameToText(state));
console.log('self-check ok');

