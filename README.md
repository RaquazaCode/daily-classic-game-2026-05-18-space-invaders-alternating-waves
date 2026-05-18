# daily-classic-game-2026-05-18-space-invaders-alternating-waves

<div align="center">
  Deterministic Space Invaders reinterpretation with a four-stage alien script that rotates through rigid formations, lane sweeps, dive pressure, and a final spiral surge while you defend a shared shield wall.
</div>

<div align="center">
  <img src="assets/gifs/clip-01-wave-launch.gif" alt="Wave launch clip" width="220" />
  <img src="assets/gifs/clip-02-sweep-shield-stand.gif" alt="Sweep Arc clip" width="220" />
  <img src="assets/gifs/clip-03-dive-wave-finish.gif" alt="Dive Pressure clip" width="220" />
</div>

## Quick Start
1. `pnpm install`
2. `pnpm dev`
3. Open the local URL and press `Enter` or click `Start`.

## How To Play
1. Move with `ArrowLeft` and `ArrowRight` or `A` and `D`.
2. Fire with `Space` or the on-screen `Fire` button.
3. Press `P` to pause, `R` to reset, and `F` to toggle fullscreen.
4. Keep the cannon tucked behind the shield wall and clear the current formation before the invaders breach the last lane.

## Rules
1. Each run contains four deterministic waves, and every wave swaps the alien behavior profile.
2. `Formation Lock` marches in classic lockstep, `Sweep Arc` bends rows sideways, `Dive Pressure` sends low-row attackers diving, and `Final Spiral` combines the faster sweep plus dive cadence.
3. Enemy fire and dive collisions cost one ship, but shield blocks can absorb bullets before they reach the cannon.
4. If an invader pack descends past the bunker line, the base loses a ship and the wave spacing resets upward.

## Scoring
1. Higher rows award more points, from `10` on the lowest line to `50` on the top command row.
2. Combo bonuses add extra value to consecutive kills without a death.
3. Diving invaders award an intercept bonus on top of their row score.
4. Clearing a wave grants a shield-and-lives bonus before the next style arrives.

## Twist
The selected twist is `alternating alien waves`: every wave rotates the alien movement script so the player has to read a different pressure pattern rather than repeating the same formation for the whole run.

## Verification
1. `pnpm test`
2. `pnpm build`
3. `pnpm preview -- --host 127.0.0.1 --port 4173`
4. `pnpm capture`
5. The capture path uses deterministic browser hooks and showcase starts so the `Sweep Arc` and `Dive Pressure` clips stay stable across runs.

## Project Layout
- `src/`: browser shell and deterministic simulation
- `tests/`: deterministic coverage
- `scripts/`: self-check and Playwright capture helpers
- `docs/plans/`: implementation notes for this run
- `artifacts/playwright/`: capture output and hook proof
- `assets/gifs/`: GIF clips for the finished README

## GIF Captures
- `Wave Launch`: `assets/gifs/clip-01-wave-launch.gif`
- `Sweep Shield Stand`: `assets/gifs/clip-02-sweep-shield-stand.gif`
- `Dive Wave Finish`: `assets/gifs/clip-03-dive-wave-finish.gif`
