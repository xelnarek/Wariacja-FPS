# World and weapon feel pass (without enemy model/AI changes)
Baseline 2d975d5. Existing enemy model/AI areas are left to Codex; only player weapon presentation and world/locomotion are changed. All profile and checkpoint compatibility retained.

## Terrain and scene
- Old disc indices had downward winding, so its front-facing PBR pavement was incorrectly culled above the arena. All six arenas now share the flat Y=0 collision/render surface; proper indexed normals and real upward raycast on both 46/64 m radii. 2,689 vertices instead of 10,057. Enlarged tile UVs, bounded puddle roughness and normal strength; original noncolliding concentric inlays in one mesh. Label actual radii.
- Grounded legacy checkpoints snap to the plane. Actual game movement replay across all six biomes: 180 steps walking, camera 1.72 m constant, jump apex 1.8017 m, landing 0. No camera bob, footsteps and weapon sway preserved.
- Original pointed masonry arches with joined capitals, carved bands, bronze mouldings and sculpted suspended tattered cloth. Existing cover collision stays the same.

## Player art and feedback
- Authored 9 ornament assemblies for 8 fantasy weapon forms in Blender 4.3.2, exported indexed render-only mesh data, attached to existing animated components. 5,352 vertices / 10,060 triangles across all forms (only active assembly rendered); two extra draws for dual form, one otherwise. See art/weapon_ornaments.py for reproducible source. Rounded and bevelled selected FPP stock/covers; restrained matte/metal finish.
- Eight distinct visual marks, trails, muzzle anchors and recoil/reload presentation. Twin muzzles use individual visual origins, no change to physical trajectory/damage/attack cadence. Player weapon impacts and blasts use original profile-specific pooled particles with smaller near-camera effects. Hostile markers and enemy behavioural code unchanged.
- Tests: lint, 27 Vitest, Vite build, real WebGL2 controlled render/weapon fire/terrain impact. 8/8 correct weapon ornament visible, projectile marker, actual impact including both twin origins. Existing Playwright deterministic 30/60/120 Hz combat and reload regression passes; no physical GPU or Android performance claims.
Final grip pass: form-specific leather glove shells close the wrist/prop gap, including two independent gloves for mercury pistols. Geometry merged per material for two draws per glove (one extra pair for dual). Existing generic disconnected finger blocks hidden. Test validates indexed/normal geometry, ownership and draw count. 28/28 Vitest and build pass before release.
