# Challenge balance and loot visibility

- The automatic special threshold is 70 actual kills. Existing checkpoints
  retain raw awarded kills; legacy percentage-only saves are translated using
  the former 12-kill capacity, not inflated to 70. All PL/EN UI references
  now match. The existing sound-only chain remains.
- Eight base weapon damages are 20–30% lower. Mode-2 cooldowns increase
  by 1.2–1.6s. The compounding damage bonus is compressed above 1x, capped
  at 2.25x, preserving the benefit of upgrades. Burn and bleed DPS decrease;
  vortex and area secondary damage no longer dominate normal fire.
- Normal enemy damage +18%, speed +12%; Dread and Nightmare retain separate
  stronger multipliers. Seven melee attacks have broader reach, differentiated
  lunges and recovery. Wraith, Cultist, Paladin and Flagellant show new or
  improved animated anticipation; Cultist arms have curved solid talons.
  Close range shots cannot interrupt every committed attack; skillful weak
  points can still counter windups. Squid, Arachnid, Gargoyle use distinct
  bounded movement-leading projectile speeds (19/22/24m/s), respect cover,
  and never steer after launch; later waves include split/fan shots.
- Enemy hit capsules keep the radius inside the visible height. Weak-point
  radii are species-specific, so shooting the entire torso no longer counts
  as a precision hit. Enemy projectile cores are three independently sculpted
  shared meshes. No per-shot mesh construction or added draw per projectile.
- Loot displays reuse the real eight high-detail weapon shapes without player
  hands, independently owned meshes/materials, no emission. Raised stone
  stand, quiet fabric pennant, neutral marking and a line-of-sight projected
  name/distance. No ongoing glow or floating bob. The existing three-drop
  cap, pickup distance, replacement and saved item identity stay intact.
  Spawn placement checks arena cover and nearby displays.

Measured controlled replay (perfect nearest-target aim without movement):
previous Hunter Normal achieved 40 kills in 58s; this pass died after 33 kills
at 78s. Inquisitor Normal 40 kills in 54s (previous 52s), Maiden Normal 59s
(previous 56s); Nightmare Penitent 90s (previous 61s). These are deterministic
simulation scenarios, not a balance certification for human play or hardware.
