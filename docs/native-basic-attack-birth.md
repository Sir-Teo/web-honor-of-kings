# Ordinary ranged basic requested birth pose

`native-basic-attack-birth.ts` accepts the actual basic root14200/14201/14202 or16900/16901 and an explicitly admitted ordinary A1B1 branch. The independent cycle proof binds all five roots to that same ordinary child; it does not choose strengthened or special alternatives.

The exact SpawnObject2 source offsets are Angela `(0,1000,0)` and Hou Yi `(0,1500,800)`, objectSpace0, with modifyScalingtrue. Source defaults select modifyTranslation/Directiontrue, bRotationfalse and no recorded, target, world, random, navmesh, optional-height or context override. Those conditions reuse the independently proved integer cross/affine consumer. There is no quaternion rotation in this position calculation and no parent scale factor. Scaling is a separate requested property.

The helper requires **position and raw quantized physicalforward at SpawnObjectEnter**. Native Enter resolves objectSpace actor0, and the worker reads the selected current physical transform's position getter and forward+90. That pose may differ from a root-release snapshot when scheduling or movement intervenes. It must not be replaced silently by an aim vector, a normalized float direction or a model muzzle bone.

Position uses `P + roundNative1000(tx*R + ty*U + tz*F)`, where `R=roundNative1000(cross(U,F))` and `U=(0,1000,0)`. It preserves native32-bit operations and rounding. For quantizedforward `(716,0,698)`, Hou Yi's authored800 coefficient yields displacement `(573,0,558)`; it is not a guarantee of exactly800 Euclidean travel. Twelve unchanged ARM64 pure-function fixtures validate both source offsets, cardinal/diagonal/negative/pitched rawforward vectors and all cycle aliases.

The result is a **requested logical actor pose**, not observed receiver acceptance or a final Unity world/render pose. Particle prefab offsets, source actor creation, navigation/collision corrections and render-parent transforms remain separate. A browser policy that consumes XZ and retains authored height while flying on a flat plane must keep that projection explicit. No active basic projectile was observed and no Game/UI source was changed.

Ledger: `public/reference/native-combat/basic-attack-birth.json`; offline generator: `tools/extraction/build_native_basic_attack_birth.py`; tests: `tests/native-basic-attack-birth.test.mjs`.
