# Enemy animation and death feedback — 2027-01-01
Base Main 782096f. Selectively ported the independent gameplay presentation changes from Codex draft PR #8, snapshot 28a213233ba39c19f5fc34bceaec32ef44084469. The draft itself is not merged: its raw Hound adapter/parts would duplicate or undo the tested LOD integration, and Ripper remains generator-only.

- Animated limb rest transforms are retained with cached Euler poses. Hound uses diagonal gait, alternating legs, jaw breathing/attack/reaction; arachnid, tentacle, mimic, wraith, gargoyle and Ripper hooks use individual phases. Keep engine's authoritative root lookAt/stagger rather than adding a second root tilt that could move collision scoring.
- Stonoga uses the actual imported mandible and fang meshes, attached at the exported hinge coordinates without changing their initial appearance; hinges open independently during windup/lunge. Spine/hit-mask and eye alignment remain unchanged.
- Distinct pooled death signatures for heavy, chitin, specter, armor, mimic, flagellant and hound; existing effects budgets still apply. No damage, spawn, reward, enemy movement or simulation RNG changes.
- Hound painted maps retained; hide/bone/keratin materials receive higher minimum roughness and reduced metallic sheen. Same-art LOD geometry and budget retained.
- Validation: 51 unit tests, TypeScript, PWA build; controlled WebGL2 runs verify actual mandibles, original critical hit-point alignment, enemy-specific FX calls/pools, Hound pack render budget and seeded combat regression. Physical GPU performance remains unverified.
