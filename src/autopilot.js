import { FIXED_STEP_MS } from './game-core.js';

function choosePriorityTarget(state) {
  if (!state.invaders.length) {
    return null;
  }

  return [...state.invaders].sort((left, right) => {
    if (left.status !== right.status) {
      return left.status === 'diving' ? -1 : 1;
    }
    if (left.y !== right.y) {
      return right.y - left.y;
    }
    return Math.abs(left.x - state.player.x) - Math.abs(right.x - state.player.x);
  })[0];
}

function chooseEvadeDirection(state) {
  const imminent = [...state.enemyShots]
    .filter((shot) => shot.y > state.player.y - 128)
    .sort((left, right) => right.y - left.y)[0];

  if (!imminent) {
    return 0;
  }

  if (Math.abs(imminent.x - state.player.x) > 34) {
    return 0;
  }

  return imminent.x >= state.player.x ? -1 : 1;
}

export function computePilotInput(state) {
  if (state.mode === 'title') {
    return { start: true, move: 0, fire: false };
  }

  if (state.mode === 'victory' || state.mode === 'gameover' || state.mode === 'paused' || state.player.respawnMs > 0 || state.nextWaveMs > 0) {
    return { move: 0, fire: false };
  }

  const evadeDirection = chooseEvadeDirection(state);
  if (evadeDirection !== 0) {
    return { move: evadeDirection, fire: false };
  }

  const target = choosePriorityTarget(state);
  if (!target) {
    return { move: 0, fire: false };
  }

  const xDelta = target.x - state.player.x;
  const move = Math.abs(xDelta) < 18 ? 0 : Math.sign(xDelta);
  const fire =
    Math.abs(xDelta) <= (target.status === 'diving' ? 54 : 22) &&
    !state.playerShots?.some((shot) => Math.abs(shot.x - target.x) <= 10);

  return { move, fire };
}

export function advanceWithPilot(game, totalMs = FIXED_STEP_MS) {
  const steps = Math.max(1, Math.round(totalMs / FIXED_STEP_MS));
  let snapshot = game.getState();

  if (snapshot.mode === 'title') {
    game.start();
    snapshot = game.getState();
  }

  for (let index = 0; index < steps; index += 1) {
    const input = computePilotInput(snapshot);
    if (input.start) {
      game.start();
    }
    game.setMoveDirection(input.move ?? 0);
    if (input.fire) {
      game.queueFire();
    }
    snapshot = game.advance(FIXED_STEP_MS);
  }

  return snapshot;
}
