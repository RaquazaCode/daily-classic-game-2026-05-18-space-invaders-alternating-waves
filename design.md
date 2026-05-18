# Design Notes

- Base inspiration: `Space Invaders`
- Twist: `alternating alien waves`
- Direction: build a high-contrast defense wall with lane-based formations, destructible shields, and deterministic wave scripts that cycle between rigid lockstep, sweep arcs, dive pressure, and a final spiral surge.
- Required proof surfaces: `window.advanceTime(ms)`, `window.render_game_to_text()`, self-check, Playwright capture artifacts, and post-merge rebuild before preview deploy.
- Visual language: amber radar glow over deep navy space, with shield blocks and lane lines making the invader movement legible even in static screenshots.
