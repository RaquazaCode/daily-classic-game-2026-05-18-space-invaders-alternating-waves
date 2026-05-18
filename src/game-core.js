export const WORLD_WIDTH = 960;
export const WORLD_HEIGHT = 720;
export const FIXED_STEP_MS = 100;

export function createGame() {
  let state = {
    mode: 'title',
    elapsedMs: 0,
    score: 0,
    lives: 3,
    waveNumber: 0,
    waveStyle: 'formation',
    invadersRemaining: 0,
    player: { x: WORLD_WIDTH / 2, y: WORLD_HEIGHT - 88 },
    recentEvents: [
      'Press Start or Enter to begin.',
      'Arrow keys move the cannon.',
      'Space fires. P pauses. R resets.',
    ],
  };

  return {
    getState() {
      return structuredClone(state);
    },
    start() {
      state = {
        ...state,
        mode: 'running',
        waveNumber: 1,
        waveStyle: 'formation',
        invadersRemaining: 40,
      };
    },
    togglePause() {
      state = {
        ...state,
        mode: state.mode === 'paused' ? 'running' : 'paused',
      };
    },
    reset() {
      state = createGame().getState();
    },
    advance(ms) {
      if (state.mode !== 'running') {
        return this.getState();
      }
      state = {
        ...state,
        elapsedMs: state.elapsedMs + ms,
      };
      return this.getState();
    },
  };
}

export function renderGameToText(state) {
  return JSON.stringify({
    mode: state.mode,
    score: state.score,
    lives: state.lives,
    waveNumber: state.waveNumber,
    waveStyle: state.waveStyle,
    invadersRemaining: state.invadersRemaining,
    player: state.player,
    coordinateSystem: 'origin top-left, x right, y down',
    recentEvents: state.recentEvents,
  });
}

