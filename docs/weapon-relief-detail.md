# Forged Relics — detailed authored surfaces, projectile and trail visuals

This pass replaces repetitive ornament-like silhouettes with additional original
raised geometry on every first-person prop, using the existing animated parents.
The revolver's chamber flutes genuinely follow reload rotation, the blunderbuss
receives a scalloped collar, the crossbow receives curved bone laminates, the
censer receives claw-like lancet tracery, the grimoire has raised bindings/glyphs,
the halberd has a notched and pierced forged blade, twin pistols receive independent
plates and channels, and the bell has a hollow rim and axial chitin-like flutes.
Each material is merged per animated parent; the actual weapon still uses the
existing hit effects, reload timing, muzzle and attack code.

| Form | Main prior triangles | New triangles |
| --- | ---: | ---: |
| daggers | 32,916 | 44,804 |
| lance | 26,876 | 36,756 |
| scythe | 24,076 | 31,124 |
| emberstar | 43,984 | 53,552 |
| stormorb | 37,912 | 48,760 |
| halberd | 27,320 | 35,884 |
| mercurypistol | 56,680 | 65,968 |
| plaguebell | 38,380 | 47,308 |

The original deterministic PBR albedo/normal/roughness maps now include explicit
localized surface scoring, corrosion, pits and ivory fissures. All geometry is
computed from the checked-in TypeScript source without new runtime dependencies.

* Player projectile cores (not collision bodies) now use 1,008–3,328 actual
  triangles with carved ridges, warped flame faces, shaped crossbow fins, sclera
  and pupil, a tangible curved blade and ripple-ring seals.
* All eight historic per-shot signatures retain the existing sample buffer.
  Five distinct instanced 3D accent forms (ring, ember, feather, shard, blade)
  replace repeated flat/torus motifs; the two translucent history cylinders
  have smoother profiles and the final diameter is screen-space capped at the
  nearest endpoint to avoid oversized trails near the lens.
* Shared accent capacity is globally capped at 240, 144 on low; reduced motion
  suppresses accents. All geometry allocated once, no extra simulation actors.
  Contact stars/shards have thickness and bevels, rings/arcs smoother geometry.
  Impacts still use the same fixed-size pool and per-shot weapon identity.

Validation: TypeScript + unit tests + Vite build; controlled Playwright WebGL2
renders real viewmodels and shots for all 8 modes. Additional mixed projectile
test confirms eight live shots, five active accent types, bounded count, and
immutable per-shot gameplay data across weapon selection. Screens are captured
from the actual engine, not generated concept renders. Physical GPU FPS and
mobile devices remain unmeasured.
