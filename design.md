# Design Notes

- Base inspiration: `Space Invaders`
- Twist: `alternating alien waves`
- Direction: build a high-contrast defense wall with lane-based formations, destructible shields, and deterministic wave scripts that cycle between block, sweep, and dive pressure.
- Required proof surfaces: `window.advanceTime(ms)`, `window.render_game_to_text()`, self-check, Playwright capture artifacts, and post-merge rebuild before preview deploy.

