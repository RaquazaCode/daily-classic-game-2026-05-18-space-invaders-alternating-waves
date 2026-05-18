# Implementation Plan

1. Replace the scaffold state machine with a deterministic Space Invaders loop:
   - player movement
   - shooting and cooldowns
   - invader formations
   - shield damage
   - alternating wave styles
   - scoring and life loss
2. Add browser automation helpers:
   - `window.advanceTime(ms)`
   - `window.render_game_to_text()`
   - deterministic scripted demo or autopilot
3. Add tests, self-check, and Playwright capture artifacts that prove:
   - wave alternation
   - shield damage
   - pause stability
   - reset behavior
4. Complete the publish and deploy workflow:
   - first commit already on `main`
   - create GitHub repo immediately
   - continue on `codex/space-invaders-alternating-waves`
   - open PR, merge with merge commit, rerun checks, deploy preview
