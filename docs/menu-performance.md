# Menu and frame-budget pass (2027-01-01)
Baseline Main 6a96d4d. No modification of creature models, damage, loot or fixed simulation rate.

- 30 Hz maximum decorative title render, 8 Hz behind open dialog, 15 Hz for other paused screens; gameplay and the timed Death's Door cinematic are not limited. Hidden browser tabs skip rendering. Non-playing screens no longer receive periodic full HUD updates; action-driven updates remain.
- Stable fixed-capacity top-three selection for nearby projectile lights replaces allocating and sorting a full list each simulation tick. Original priority and tie ordering preserved.
- Armory preview updates at up to 24 Hz, 60 during direct drag, skips invisible/hidden canvas, resizes properly and avoids redundant initial rig creation.
- Native vertical/horizontal menu scrolling on touch devices; persistent launch and utility bars; compact short landscape layout; no global Enter-to-start when a control has focus; dialogs trap focus and restore the opener, and gameplay hotkeys are inhibited behind dialogs.
- Settings grouped as Graphics, Controls, Audio, General. Explicit confirmation for deleting saves. Changing map while paused is deferred until returning to title.
- Five existing hero portraits converted at original 896×1200 resolution to WebP q90. Originals retained. 4,165,780 → 941,964 bytes (-77.4%), PSNR 40.7–41.0 dB. Lazy/async portrait loading and DOM-only tilt remove React updates per pointer movement. PWA precache 10,857.54 → 7,709.86 KiB.
- Validation: TypeScript, 45 unit tests, production/PWA build, 4 controlled Playwright/WebGL2 checks, native emulated touch swipe and responsive 390×844/844×390 layouts. Deterministic 60-Hz timestamp exercise: title 30 draws, covered 8, gameplay 60 and 1 second simulation, no idle HUD updates. This is a scheduling measurement, not a physical GPU FPS benchmark.
