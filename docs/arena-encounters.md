# Biome encounters, route prizes and threat advice

- Cathedral uses cultist/zealot/priest pressure; corridors use fast hounds
  and cleaver flankers; port combines squid/gargoyle ranged pressure and
  deep-sea bodies; crypt brings armored paladins and arachnids. Siege adds
  an assault pack, Guardian Ritual starts with two escorts. Each pack
  spawns through the existing safe director or an obstacle-tested first
  target. Reinforcement pairs use the existing shared shooter cap and
  maximum-enemy limits.
- Stage completion is an event paid exactly once, at the same moment the
  sealed portal opens. Hunt gives obols; secret discovery adds a ward;
  precision gives an altar token and sanity; endurance restores HP/sanity;
  elite hunt places a real elite weapon display near the gate; siege
  retains its ward and 12 obols. Bossrush guardians leave a weapon reward
  unless their kill already crossed the ordinary loot threshold. Route
  card previews reflect real prizes and pact tolls.
- Directional warnings come from real windups: side-step rushes, back away
  from area melee and break ranged line of fire. A nearby meaningful threat
  gets its species name, distance, direction and advised response. Idle
  creatures do not trigger it. Existing ground warning geometry and timing
  are unchanged. No new damage or speed inflation.
- Production browser regression exposed non-finite cloth relief vertices:
  Float32 cloth edges can be microscopically outside [0,1], which makes
  negative fractional powers NaN. Clamp normalized coordinates before
  sculpting. Regression scans every position/normal and bounding radius
  across all sixteen enemy models/LOD levels; failed on Prophet, Wraith,
  Paladin, Flagellant and Cardinal before the fix, passed afterward.
  Production WebGL2 start/play/pause/offline-resume smoke passes without
  the prior rendering errors. This is not a physical GPU performance
  certification.
