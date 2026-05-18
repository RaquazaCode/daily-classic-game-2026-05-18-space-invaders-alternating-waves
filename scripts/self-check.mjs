import assert from 'node:assert/strict';
import { advanceWithPilot } from '../src/autopilot.js';
import { createGame, renderGameToText } from '../src/game-core.js';

const game = createGame({ seed: 20260518 });
let snapshot = game.getState();

for (let index = 0; index < 560; index += 1) {
  snapshot = advanceWithPilot(game, 100);
  if (snapshot.waveClears >= 1 && snapshot.waveNumber >= 2) {
    break;
  }
}

assert(snapshot.waveClears >= 1, 'self-check expected the first wave to clear');
assert(snapshot.waveNumber >= 2 || snapshot.mode === 'victory', 'self-check expected the second wave to begin');
assert(snapshot.score >= 1800, 'self-check expected score growth');
assert(snapshot.shieldsAbsorbed >= 4, 'self-check expected shield damage proof');

console.log(renderGameToText(snapshot));
console.log('self-check ok');
