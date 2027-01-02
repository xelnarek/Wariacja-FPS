# Shadow Hound integration (2027-01-01)
Base Main e9a104f; Codex combat-visual-overhaul snapshot a8f9a6e. Only complete Hound art is imported; incomplete Ripper runtime work is not included. The Codex branch is not changed.

## Art and render budget
- Original Codex runtime Draco GLB assembled byte-for-byte from all 34 chunks (830,336 bytes). Direct binary avoids base64 assembly at application startup/build. Blender source generator and manifest preserved.
- Original: 153,768 triangles at LOD0, seven hand-painted 512 px textures, four digitigrade leg pivots and a jaw pivot. Derived LOD1 uses the same scene nodes, materials, UVs and textures: 15,592 encoded triangles (about 90% fewer). Original plus derived GLB are cached offline.
- The lightweight authored model is used for every Hound by default. LOD0 geometry replaces only the geometry buffers, not scene nodes or materials, for the nearest 1/2/3 on medium/high/ultra desktop; zero on low/software, zero on phones except one on Ultra. Distance hysteresis 11–13m, reevaluate at 0.15 seconds. This avoids cloning another model/rig or altering simulation.
- GLB geometry is immutable shared template-owned; each enemy owns its material clones, old model fallback, and unchanged authoritative weak point. Both asynchronous attachment and LOD replacement leave collisions, HP, AI, spawning, checkpoints, and all prior graphics/menu improvements unchanged. Asset failures keep the existing fallback model. Lightweight template preloads independently after renderer initialization.

## Verification
- 46 unit tests, TypeScript, PWA build; browser test verifies six simultaneous authored Hounds, exact triangle counts, two near LOD0 on High, shared geometry ownership, per-enemy materials, weak-point error 0, real leg/jaw animation and WebGL2 draws. Replay/menu/Stonoga/Kolos regression coverage included.
- CPU/GPU timings on software adapters are diagnostic only. Target RTX and mobile FPS require physical-device measurements; no claim of hardware acceleration results.

Runtime high LOD is now geometry-only; run the lossless repacker after generating both textured variants. See [mixed encounter LOD budget](enemy-lod-budget.md). The low template supplies unchanged textures.
