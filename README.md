# daily-classic-game-2026-05-18-space-invaders-alternating-waves

<div align="center">
  Deterministic Space Invaders reinterpretation in progress, centered on alternating alien-wave behaviors and automation-safe browser hooks.
</div>

<div align="center">
  Media captures will be refreshed after the gameplay and capture pass is complete.
</div>

## Quick Start
1. `pnpm install`
2. `pnpm dev`
3. Open the local URL and press `Enter` or click `Start`.

## How To Play
1. `ArrowLeft` and `ArrowRight` move the cannon.
2. `Space` will become the fire input during implementation.
3. `P` pauses and `R` resets.

## Rules
1. Alternating invader waves and scoring rules are being implemented in this run.

## Scoring
1. Score rules will be finalized with the deterministic combat loop.

## Twist
The selected twist is `alternating alien waves`.

## Verification
1. `pnpm test`
2. `pnpm build`
3. `pnpm preview -- --host 127.0.0.1 --port 4173`
4. `pnpm capture`

## Project Layout
- `src/`: browser shell and deterministic simulation
- `tests/`: deterministic coverage
- `scripts/`: self-check and Playwright capture helpers
- `docs/plans/`: implementation notes for this run
- `artifacts/playwright/`: capture output and hook proof
- `assets/gifs/`: GIF clips for the finished README

## GIF Captures
- `Clip 1`: pending
- `Clip 2`: pending
- `Clip 3`: pending

