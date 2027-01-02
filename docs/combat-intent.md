# Combat intent and close pressure

Seven existing melee roles use independent, fixed-clock warning/strike/recovery
profiles. Their sector angle and reach drive both warning geometry and damage;
a strike deals damage once, only inside its arc, on the ground-height-relative
target, and without intervening cover. Warnings lock aim; Hound lunges and
crouches, R'lyeh sweeps tentacles, Flagellant attacks in a circle, and Paladin
attacks during shield-down time. Melee start tokens: 2 Normal/Dread, 3 Nightmare,
1 below 28% HP. This is separate from ranged volley pacing.

Ripper shows a directional ground lane, locks it before launching, and faces the
locked direction during the attack. Ripper, Centipede and Cardinal each have a
single contact attempt per directional charge. Save snapshots retain existing
attack clocks and charge direction; the optional chargeHit flag defaults to
false when loading older saves. Strong interruptions cancel melee windups.

Regular wave spawns prefer safe clear locations around the player (23m during
intro, 18m thereafter, adjusted by difficulty), rejecting cover and neighboring
enemies. Candidates respect arena boundaries and a 12m minimum distance; the
existing spawn path remains fallback. No blanket HP/damage inflation and no
change to scripted spawn locations or bosses.

Validation: tsc, Vitest, production build, controlled real browser simulation
(7 warning/locked-direction/single-impact/recovery paths; Ripper warning,
side-step, saved locked heading; director spawn range). Timing is simulation
time, not a graphics frame count. Performance on a physical GPU/phone must be
measured separately.
