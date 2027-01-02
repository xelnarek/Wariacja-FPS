# Mixed encounter detail budget
The three authored monsters share a high-LOD budget. Their full low rigs retain all original albedo/normal maps and private per-enemy materials. Near geometry alone swaps into those rigs, so the high templates no longer need duplicate textures. The offline repacker keeps Draco buffer slices byte-for-byte, primitive ordering, materials' names, nodes and pivots. It rejects ambiguous ownership instead of rewriting unknown binary data.

| Runtime high template | Before | After |
|---|---:|---:|
| Hound | 830336 | 719896 |
| Arachnid | 1077596 | 148968 |
| Rlyeh | 501100 | 128008 |
| Total | 2409032 | 996872 |

Use `python3 art/blender/geometry_only_lod.py textured-high.glb runtime-high.glb` only after producing the textured low variant. Keep the original Blender source/full-textured export for editing. All three default GLBs remain identical. No re-quantization, no new dependencies, no changed animation, collision or combat rules.

A shared deterministic selector uses nearest distance, existing 2m exit hysteresis, stable ID tie-break, per-species caps, and a total additional triangle/slot cap. Medium 2/155k, High 3/320k, Ultra 5/480k. Mobile Ultra 1/140k; other mobile presets, Low and software adapters use default geometry. The cap covers *additional* triangles, not all scene triangles. Detail downloads only start once a nearby authored rig qualifies; unsuccessful downloads stay low and retry after backoff. This reduces redundant data transfer and bounds the cost of mixed hordes; hardware FPS still requires real target-machine measurement.
