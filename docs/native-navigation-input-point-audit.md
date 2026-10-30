# Browser endpoint review against captured key0 navigation

The review snapshot in`public/reference/native-navigation/input-point-audit-1028-p.json` evaluates101 logical points/95 unique raw positions through the captured Solo key0 point-query helper. It does not execute Game, call a native query, change browser code or invent a nearest projection. The snapshot identifies Game SHA`067fe06dcfb848d2a0789d39a7b0b7b8330be41a054fa1f08a4e1c81015679bf`; that identifies the reviewed text, not a required future hash for the changing Game file.

The raw input policy exactly matches reviewed`Game.movementRawPosition`: inverse affine`simulationToSource`, then`Math.round(X/Z*1000)` andY0. Authored sourceY remains in the ledger but is not fed into this browser point query. Player nativeElevation is a separate later movement input. Include mask129 and exclude mask0 are explicit query inputs; every admitted node has layerflags1.

| Point category | Logical points | Point nodes | No point node |
|---|---:|---:|---:|
| Hero spawns / same stored fountain homes |10|10|0|
| Crystals |2|0|2|
| Authored minion spawn anchors |6|6|0|
| Authored minion route points |70|70|0|
| Legacy hero LANES points |13|7|6|

The crystal centers are raw`[-44700,0,-44700]` and`[44700,0,44700]`. Both return null. All six no-node legacy lane entries alias those two centers: top0/top3,mid0/mid4,bottom0/bottom3. The seven internal legacy waypoints have nodes. This is point membership only; it does not evaluate a segment fallback, path endpoint adjustment, attack approach or full destination request. A null point query must not be silently replaced with a projected point.

Hero spawn/home raw positions and nodes are:

| Team/index | Raw X,Z | Node |
|---|---|---:|
|blue0|−56379,−53367|8|
|blue1|−57673,−55764|7|
|blue2|−53911,−53939|10|
|blue3|−55764,−57574|6|
|blue4|−53416,−56414|9|
|red0|53395,56435|1321|
|red1|55757,57652|1320|
|red2|54045,54045|1315|
|red3|57668,55750|1319|
|red4|56368,53358|1315|

`createUnit` copies the spawn point. Hero construction uses the indexed layout spawn; low-health bot return, respawn and player recall use the same stored point. The review does not model arbitrary chase/retreat targets. Hero pathIndex starts1: the current blue legacy lane rule initially chooses the first internal point, while the red rule`points.length-pathIndex` initially chooses the red crystal endpoint. This is a browser rule identified in source text, not a native route admission.

Minion anchors are blue top`[-48310,0,-40251]→57`,mid`[-40650,0,-40600]→54`,bottom`[-39190,0,-48200]→46`; red top`[39180,0,47000]→1061`,mid`[40910,0,40930]→1080`,bottom`[47690,0,40170]→1071`. Each authored route's11/13/11 points passes. Full raw positions,nodeIDs and original sourcepoints are retained per row.

All six retained wave profiles have source`bForceCompleteSpawn=1`,allDeadSpawnNext0,regionIndex0,empty specifyBornPosArr,and null syncUpdateSR. Spawner types are top1,mid3,bottom2; routeIDs blue4/5/6 and red1/2/3. These are authored profile flags, not a claim about effective active native movement-query flags.

The packaged PvP source routes and layout are compared against a historical active Solo cache. Membership does not prove universal scene selection,path connectivity,actor radius/clearance or native bot producer semantics. No Game/browser changes or tests were added for this audit.

Regenerate a new review snapshot with`node tools/extraction/build_native_navigation_input_audit.mjs`.
