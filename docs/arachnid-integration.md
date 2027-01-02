# Ossuary Arachnid

Original model generated with Blender 4.3, source and optimizer scripts in `art/blender`. It depicts eight chitinous legs and a distended venom abdomen behind split dorsal plates. Each of six surface materials has real embedded 512px BaseColor and tangent-space-normal maps, including dark damaged chitin, old ivory and exposed maroon sinew. The normal maps are not decorative procedural engine settings. The default low mesh is 5,966 encoded triangles and the near mesh is 22,614, each 29 mesh primitives. Exact SHA-256 and sizes are in the asset manifest.

## Reproduction

```
WARIACJA_RUNTIME_ONLY=1 blender -b -t 4 --python art/blender/generate_arachnid.py
# temporary tool directory with pinned dependencies listed in derive script
node derive_arachnid_runtime.mjs /path/to/arachnid_ossuary_source.glb /path/to/arachnid_ossuary.glb /path/to/arachnid_ossuary_low.glb
```

The editable `.blend` and source uncompressed GLB are generated locally, not published. Omit runtime-only mode for a Blender preview. The in-game low-detail view is distinct from a studio preview.

## Runtime contract

`attachArachnidAsset` refuses incomplete pivots before altering the fallback and preserves the previous hit marker object at `(0,0.88,-0.7)`. The visible abdomen parent has the same local origin; its mild pulse changes scale rather than position. Leg gait is mirror-alternating and jaw opening/venom glow use the existing 3.2s shooting cooldown. The new rig does not write HP, speed, other simulation state, world pose or attack timing; no simulation random calls. Shadow/telegraph objects are external to the group and preserved.

`prepareDetail` compares all primitive names and material slots. Switching only changes corresponding geometries, so animation pivots/materials/weak point never reset. Shared template geometry is retained on removal; material instances stay private. High detail is bounded by the current quality and desktop/touch/software rendering backend, distance hysteresis 9/11m, and stable nearest selection. Default low detail is used while high data is unavailable or refused.

Runtime high LOD is now geometry-only; run the lossless repacker after generating both textured variants. See [mixed encounter LOD budget](enemy-lod-budget.md). The low template supplies unchanged textures.
