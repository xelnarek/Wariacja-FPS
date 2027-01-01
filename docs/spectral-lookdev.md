# Spectral lookdev — 2027-01-01
Baseline: b3f07f7. Player-side art and rendering only; existing opponent models/AI are intentionally untouched while Codex owns them.

## Held models
The measured visible form triangle counts (excluding shared root armature) rose from 5,292 → 32,100 (daggers), 4,612 → 26,876 (lance), 4,948 → 24,076 (scythe), 9,372 → 43,984 (emberstar), 8,236 → 37,912 (stormorb), 5,310 → 27,320 (halberd), 9,424 → 56,680 (mercurypistol dual) and 6,856 → 38,380 (plaguebell). Distinct indexed relief surfaces, swept grips, cast shells, sculpted wings/forearms, beveled and layered components, appropriate UVs and seam-normal smoothing. Eight shapes stay within a bounded 95,000 triangle active-weapon ceiling.
4 original 512×512 PBR surface sets (steel, hide, bone, paper) with colour, normal and roughness; the preview uses independent 256×256 versions. Mipmaps, anisotropy and disposal are explicit. Modest world lighting/patina improvements avoid doubling dark stone tint and pure-red rim lights; new sculpted stone wings/hoods/capitals replace blocky environment props without touching colliders or the 1.72m eye height.

## Spell visuals
Eight distinct refined projectile meshes and vertex radiance gradients (the fast core remains unlit). The chroma and equipped weapon identity are captured at firing. A fixed circular buffer of 24 actual simulation positions per player projectile feeds pooled trail batches, with weapon-specific lengths, widths, dual filament, ring, ember and blade accents. No predicted points; final head uses interpolated actual position. Low/soft and reduced-motion paths reduce sampling and ornament count, near-camera size is clamped, newest player trails receive batch budget first. Hostile markers and prior hostile tail behaviour retained.
32 pooled weapon contact signatures, up to three bounded instances per impact; crits, surface and splash contacts use the actual shot identity. No damage, collision, ammo, checkpoint or enemy logic changed. Previous relic evolutions remain.

## Verification
40/40 source tests and TypeScript/Vite build. Software WebGL2 controlled scene: all eight primary weapon models and trail buffers populated; actual guided shot changed velocity and recorded ten points; fire then switch preserves old weapon identity; actual ground contact emitted ring effects. Corrected oversized near-lens Bell visual and captured actual updated courtyard. Native high-quality physical GPU/mobile performance not verified.
