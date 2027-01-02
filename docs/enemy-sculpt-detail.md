# Procedural bestiary sculpture and LODs

Base: `ac46f90c686972f34e331a2773d52da0f1eef5c4`. The six authored GLBs are deliberately retained intact: Centipede 54,684 triangles, Brute 15,272, Ripper 19,148, Hound 15,592/153,768, Arachnid 5,966/22,614, R’lyeh 9,378/20,168. This phase addresses the other ten creature types. Counts below are real visible mesh triangles / primitives in the game model (telegraph/shadow separate).

| Enemy | Before tris | Near tris | Far tris | Draws before → after | Sculpt work |
|---|---:|---:|---:|---:|---|
| Squid | 30,356 | 41,448 | 37,244 | 84 → 55 | smoother ribbed mantle, gills, dorsal spines, curved fangs, symmetrical concave tapered suction cups |
| Cultist | 4,504 | 19,292 | 13,178 | 27 → 33 | asymmetrical distressed skull and slit eyes, curved unequal horns, hand claws, sinew, ribs, old draping and fasteners |
| Prophet | 4,308 | 24,826 | 15,470 | 24 → 31 | embroidered stole, engraved halo, relic cage, hands and bells |
| Mimic | 10,316 | 20,588 | 15,980 | 42 → 34 | rounded bolted chest relief, detailed lock, curved upper and lower teeth, lid ornaments |
| Wraith | 3,016 | 20,452 | 12,646 | 9 → 18 | skull anatomy, torn drapes, chains, ribs, skeletal hands riding sleeve animation |
| Paladin | 1,884 | 15,084 | 7,804 | 15 → 21 | lamellar plates, boots, visor, pauldron spikes, shield border/rivets, decorated hilt |
| Flagellant | 3,040 | 21,560 | 12,482 | 19 → 28 | skull, blood-scored chest, thorn crown, linked chain and curved censer cage |
| Gargoyle | 8,552 | 15,940 | 11,292 | 20 → 30 | carved muzzle, fangs and armor, wing bones and trailing claws |
| Cardinal | 19,172 | 45,716 | 30,720 | 59 → 73 | ribbed layered mantle, gilded shoulder plates, mitre relief, sculpted cups retaining bone rig |
| Oracle | 26,180 | 56,944 | 36,952 | 58 → 81 | eyelid sinew and back spines, carved independent petals and ossuary ring |

New near and far batches use the same creature-specific geometry design and material slots, with fewer axial/radial segments for far level (hysteresis 12%, distance 14m; boss details 18–22m). No extra geometry is applied to authored GLB types. Per-material/pivot batches are merged and cached, share immutable geometry, retain existing gameplay target objects, preserve simulation and all existing animation nodes. Ordinary near detail is bounded (all but existing complex squid ≤ 25K triangles); texture maps reuse existing baked PBR bone, hide and iron tiles with matte organic roughness and controlled weathered metal. Nothing modifies shared source texture data or imported high-detail slots. Existing shared GLB budget is unchanged. The new distance layer is geometric LOD, independent of fixed simulation/RNG; both WebGL2 and current Three common drawing pipeline recognize `LOD`.

Validation: exact authoritative weakpoint's world coordinates equal baseline across all ten; every near/far rig changes visible triangle count, no location drift, immutable geometry remains alive when another enemy releases resources, six authored fallbacks remain free of extra LOD objects, eight four-bone Cardinal chains and six Oracle eye/petal targets remain intact. Playwright test rendered every creature through actual EmberEngine WebGL2 and verified both distance levels (software browser). Hardware frame timings not claimed.
