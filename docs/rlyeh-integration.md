# Sługa R’lyeh — source, integration and verification

Original Blender mesh, no third-party art. The final game enemy keeps the existing
15 base HP, radius 1.1, height 2.5, movement/contact attack and exact chest hitpoint.
The authored shell, six tentacles, two digitigrade legs, ribs, talons and asymmetric
spurs are visual-only. The chest's emissive iris is toned down and aligned with the
original sclera centre at (0, 1.26, 0.756).

- 38,840 source triangles; 9,378 default / 20,168 close detail.
- Five PBR materials, ten packed 512px maps including actual tangent-space normal
  maps; 31 mesh draws per skin, shared geometry and per-instance material state.
- Draco + WebP, ~460/501 KB. Close detail is lazily loaded only for the nearest
  one or two eligible enemies on High/Ultra. Software/low/medium remain low, mobile
  Ultra max one. 10/12 m hysteresis. No mesh/texture duplication per instance.
- Visible weakpoint, articulation pivots and geometry are preserved when swapping
  detail. No new dependencies shipped at runtime.
- Fallback survives import failure. Weakpoint and gameplay stats stay authoritative.
- Tests: actual controlled WebGL2 scene verifies alignment before/after movement,
  six differently phased appendages and two opposing legs, imported maps, bounds,
  near/far geometry budgets, stable material identity and save/resume.

Rebuild from the checked-in Python source (Blender 4.3.2):

```sh
blender -b -t 2 --python art/blender/generate_rlyeh.py
# In an isolated Node tooling folder, install:
# npm install @gltf-transform/core@4.2.1 @gltf-transform/extensions@4.2.1 @gltf-transform/functions@4.2.1 draco3dgltf@1.5.7 meshoptimizer@0.22.0 sharp@0.34.5
# Copy derive_rlyeh_runtime.mjs into that directory and run with absolute paths:
node derive_rlyeh_runtime.mjs \
  /project/src/assets/models/rlyeh_abyssal_sentinel.raw.glb \
  /project/src/assets/models/rlyeh_abyssal_sentinel.glb \
  /project/src/assets/models/rlyeh_abyssal_sentinel_low.glb \
  /project/src/assets/models/rlyeh_abyssal_sentinel.manifest.json
```

The raw Glb is intermediate only (do not commit). This verification is software
WebGL2, not a physical GPU performance measurement or WebGPU test.

Runtime high LOD is now geometry-only; run the lossless repacker after generating both textured variants. See [mixed encounter LOD budget](enemy-lod-budget.md). The low template supplies unchanged textures.
