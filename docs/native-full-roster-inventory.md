# Full packaged roster and asset inventory

APK 12.1.1.6 contains 206 ResHeroCfgInfo rows. This is not 206 distinct playable heroes. The source table includes ordinary hero entries, explicit duplicate ActorInfo identities, training/target/monster namespace paths, special-mode rows and named entries outside the static release filter. No active selectable roster was queried at the legal gate.

The existing reproducible static filter admits 120 rows: selector-zero English name, shop flag 1, formal-server ban flag 0, and literal release strings bracketing 2026-10-27. Another 13 rows have names but fail or lack part of that filter;73 are unnamed config rows. The filter is a reconstruction scope reference, not proof of live release, ownership, region or selected mode. Five separately named Flowborn role rows 581–585 and the separate 355 Flowborn config remain explicit source identities; this inventory does not count them as five independent characters or collapse them by name.

`public/reference/native-roster/scope-profile.json` is the compact 206-row inventory. `full-inventory.json` retains source row offsets, shop flags, exact canonical hashes, ActorInfo and authored LOD paths, Sprite candidates and missing file keys. `model-availability.json` retains the reachable component/PPtr graph and source hashes for every retained default model root.

| Scope | Count |
|---|---:|
| Raw hero-table IDs |206|
| Static reference filter |120|
| Named outside filter |13|
| Unnamed config rows |73|
| Distinct literal ActorInfo paths |193|
| ActorInfo XML retained / missing |152 /54|
| Distinct retained model roots |21|
| Config rows sharing those roots |31|
| Distinct known missing model files |362|
| Rows with retained portrait candidates |43|
| Rows with prior exact portrait-prefab association |19|

Six exact ActorInfo-path alias groups exist:105/158/512/516/520/535/544/548/552;130/530;135/605;142/602;169/617;225/226. These are proven shared paths, not a claim that every aliased row has identical skill/stat behavior. Literal training markers include XinShou/training. Monster namespace rows include 618/619; GamePlay/Transform, Run, Machine and RandomTalent paths retain their literal namespaces. Those markers are evidence about authored roles; a universal native playable-vs-NPC predicate has not been recovered.

All 120 static-filter rows have retained ActorInfo XML. Of those,21 have at least one retained exact default model root,117 have at least one registry-known missing higher/default-LOD file, and 4 have at least one authored model path lacking a registry match. These counts overlap. Every retained model root is authored slot 4; selecting that quality for the browser remains an explicit reconstruction choice. Do not describe these as full skins or all native quality settings.

The 21 retained roots provide 339 unique reachable AnimationClip objects across 441 source files and 66 mesh/texture stream extents. The inspected default model graph has no missing serialized object references or invalid/missing stream extents. This covers explicit GO/component hierarchy, mesh, material, texture, legacy Animation clips, Animator controllers and avatars. It does not prove shader parity, decoded animation correctness, AGE/event timing, hero-specific combat implementation, or missing skins. Shared optional runtime-created dependencies are outside this graph.

| Hero ID | Source English name | Reachable clips | Mesh objects |
|---|---|---:|---:|
|105|Lian Po|21|3|
|106|Xiao Qiao|10|2|
|109|Daji|10|2|
|110|Garuda|20|5|
|112|Luban No.7|10|2|
|114|Liu Shan|13|1|
|117|Wuyan|17|2|
|118|Sun Bin|14|2|
|123|Lu Bu|17|2|
|129|Dian Wei|12|2|
|142|Angela|17|2|
|152|Wang Zhaojun|11|2|
|153|Gao Changgong|15|2|
|166|Arthur|12|2|
|167|Wukong|15|2|
|169|Hou Yi|14|2|
|174|Consort Yu|11|2|
|184|Cai Yan|11|3|
|193|Kaizer|26|3|
|537|Devara|24|2|
|538|Ying|39|2|

Portrait candidate export is broader than the three browser heroes but narrower than the static roster. A TDR image ID matching a named Sprite is preserved as a candidate until its native UI prefab binding is proved. The existing exact-association flags remain distinct; there is no arbitrary image substitution.

## Exact acquisition path

The inventory records 362 absent model-file keys resolved through the APK.6 full 64 Unity object registry. This identifies a precise missing object/file, but does not itself identify the publisher package containing it. Existing source-verified publisher package headers already contain five exact key matches:

| Missing model file key | Publisher package | Declared reconstructed bytes |
|---|---:|---:|
|d13928e163070179|6014202|9503|
|dfe5fde36d2c9cee|6014203|9711|
|48b3af3a5aedbdde|6016602|9040|
|b1eb334243b6ab63|6016603|9383|
|f6f3345664bd41cc|6054201|16987|

These headers/indexes are publisher resource 12.1.1.7, while the roster/native code here is APK 12.1.1.6. An identical file key does not establish payload byte equality. Keep acquired.7 payloads in a separate versioned reference ledger and do not silently update the.6 inventory.

The retained official manifest and 2.8 MB IEMETA index name the HTTPS publisher archive and exact physical package pairs. `tools/extraction/nifs_index.py` resolves `package/package.db` and `package/package_0.db` to exact archive ranges, sizes and native MD 5. `download_native_package.py` performs bounded pair acquisition and validated reconstruction. It can acquire the five proven package memberships immediately when needed; remaining keys require source-verified package-header membership first. There is no need to download the entire 41.9 GB archive. This task performed no network acquisition.

For example, the exact already-proved 142 higher-LOD package 6014202 can be acquired separately:

```sh
python tools/extraction/download_native_package.py \
  --full-manifest /Users/teodev/Developer/hok-reference/recovered/audio-runtime/full.json \
  --index /Users/teodev/Developer/hok-reference/recovered/audio-runtime/resource-12.1.1.7.iemeta \
  --package 6014202 \
  --output /Users/teodev/Developer/hok-reference/official-resources-12.1.1.7/package6014202 \
  --reconstruct
```


## Reproduce the inventory

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_roster_inventory.py --reference /Users/teodev/Developer/hok-reference
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/inspect_native_roster_models.py --reference /Users/teodev/Developer/hok-reference
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_roster_scope.py --reference /Users/teodev/Developer/hok-reference
```

The tools assert raw hero IDs at exact TDR offsets, validate XML class identity, require full 64 registry matches and exact GameObject identities, traverse serialized references, validate stream extents, and retain hashes. Suffix-bearing special-mode ActorInfo inputs preserve their extension for lookup; their native caller suffix policy remains separately qualified. No game launch, target invocation, shared REA mutation, texture/model export or gameplay edit was performed.
