# Detailed imported enemy anatomy

This is an additional original sculpted geometry layer for all six existing
Blender-authored monsters. The GLB files, UVs, PBR maps, pivots, weakpoint nodes and
animation state remain unchanged. New curved tips have genuine tapered surfaces,
their own UVs and corrected smooth seam normals; each piece is merged directly
into the corresponding existing imported primitive during **template** loading.
No extra draw call, material instance, texture, collision body or runtime actor.
Both near/far variants use the exact same additions, preserving their global
extra-triangle scheduling delta. Geometry is retained/shared before cloning.

| Species | Prior triangles | Added | Total default | Total near | Draws |
| --- | ---: | ---: | ---: | ---: | ---: |
| Hound | 15,592 | 1,772 | 17,364 | 155,540 | 33 |
| Arachnid | 5,966 | 1,468 | 7,434 | 24,082 | 29 |
| R'lyeh | 9,378 | 1,560 | 10,938 | 21,728 | 31 |
| Ripper | 19,148 | 1,672 | 20,820 | — | 30 |
| Brute | 15,272 | 1,882 | 17,154 | — | 73 |
| Centipede | 54,684 | 2,064 | 56,748 | — | 55 |

The Hound receives cheek teeth, secondary mandibular tusks, shoulder bones and
claw edges; Arachnid receives scything mouth and independent hooked knee barbs;
R'lyeh receives orbital fangs, exposed shoulder ridges and chitin tentacle barbs;
Ripper receives jagged helm/jaw, scar ridges, leg spikes and arm-mounted bone;
Brute receives additional fangs, ribs, broken shoulder spikes and mace serration;
Centipede receives paired mandibular serration, head plate spurs and two real
curved bone scutes per animated segment. Every detail is present at default
resolution, follows its existing pivot and remains clear of the actual weak
point. This is supplementary art, not a reconstruction/replacement of the GLBs.

Validation: real WebGL2 renders all six game enemies; measured triangle counts,
same draw counts, original combat object/stats, same detail delta and high
geometry-only variants. Existing ownership, weakpoint, articulation and
load/save tests run against these new meshes. Physical GPU performance remains
unmeasured.
