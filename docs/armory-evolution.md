# Armory evolution and lookdev — 2027-01-01

Baseline: 9ea80de. Work stays on the player/weapon/render/UI side, so Codex can change opponents independently. No enemy model or behavior files were edited.

## Mechanical changes
- A matching amulet at tier 2 transforms the secondary mode of each of the eight weapons. Selection cards and guide give the activation requirement and specific cost/tradeoff. LMB receives a bounded +10% rather than stacking the old mastery multiplier or extra volleys.
- PPM validates actual required ammo or sanity before casting; daggers and twin pistols may deliberately expend a partial magazine. Vortex captures its radius on creation; legacy checkpoints without that property use a 9.5 m radius.
- Relic alternatives have conservative damage/cooldown costs; shot properties remain captured when fired. Enemy weapons and hit collision are unchanged.
- New sculpted hollow bell, open lancet cage, forged blade, layered book pages and smoother weapon body sections use existing moving local components. Eight shared, distinct player-only spell geometries replace generic cores; cosmetic dagger sigils remain supported. No extra per-projectile meshes or collision changes.
- Fluted stone columns are fully inside their existing colliders, use UVs and outward normals. The flat arena floor and 1.72 m player eye height remain untouched.
- F3 exposes actual last post-pass state (active/direct/fallback), backend and detected software renderer. High-quality physical GPU rendering still needs evidence on target hardware.

Verification: unit tests, TypeScript, Vite/PWA build, controlled software WebGL2 alternate cast for each of the eight modes, resource checks and real screenshots. Native GPU timing and physical Android remain unverified. These are incremental production meshes, not a fully remade asset pack.
