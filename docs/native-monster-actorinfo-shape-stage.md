# Monster initialization installs ActorInfo collision geometry

The ordinary `MonsterControler` source initialization path now joins its selected D0 geometry callback to the ActorInfo shape installer. A fresh map-owned Azure monster independently has that controller/callback registration and matching current Sphere fields. Historical startup execution and absence of later overrides remain unobserved.

The ledger is `public/reference/native-combat/monster-actorinfo-shape-stage.json`, SHA256 `e9a7bf7fe0ae3de94ebd731715ca98321a5a5e9e40833272ca08b89889f354a6`. Rebuild it with `tools/extraction/build_native_monster_actorinfo_shape_stage.py`; five isolated original dispatcher/installer/factory fixtures pass. No Game, default geometry policy or runtime helper changes are included.

## Source stage and current registration

Original descriptor359d6f4 names `MonsterControler`, size778. Constructor359da04 installs vtableaddresspoint48ae810; virtual68 exact thunk359df60/cell4b2b460 selects359db44. Its initializer retains the incoming ActorRoot owner and reaches359dda0..ddc0, passing the same incoming handle to GameDirector40 policyvirtualC8.

The current actual Azure controller has that exact owner pointer/generation and source-equal virtual68 body359db44. Current policyC8 selects source-equal2683774, which addsD0 and calls the common list walker2681d78. This is the monster stage; the previously sampled hero C0/+50 list is a different list.

Original D0 setup2682c58 inserts geometry callback key0 from49c7978→3eb32f4. Construction order is not substituted for execution order. The fresh D0 primary list has7 entries; original signed-key search2681780 finds key0 at index0 along `(3,392) → (1,320) → (0,0)`. Its actual inline+8 virtual10 is3ad62b0; the explicit+20 function target is3eb32f4, both source-equal.

The common walker passes the same ActorRoot handle into that forwarder. The installer then validates ActorRootB0/B8, feeds the exact ActorInfo to351675c and installs the returned shape on that same ActorRoot+2f0 Entity, as established by `actorinfo-shape-installer.json` (SHA95c4acbf…6dee72). This closes the normal monster source stage and its selected current registration. It does not claim a trace of the captured actor's historical startup.

## Actual owned Azure snapshot

FC/FH/FK retain and freshly guard:

`Map index1 → group6ee8d4ca98/gen2 → NativeSpawner6ee8d27760/gen10 → tracked wrapper6ee8925668/gen9 → ActorRoot6ee8ca7228/gen76`.

Spawner and ActorRoot metadata agree on cfg266010/type1/ActorMeta difficulty0. This is an ownership chain rather than an ID-only object search.

| Captured role | Fields |
| --- | --- |
| ActorInfo assetB0 | valid generation30; collisionType2; center `(0,200,0)`; size `(500,400,400)` |
| Controller158 | valid generation11; owner is exact ActorRoot/gen76; virtual68→359db44 |
| Query Entity2f0 | valid generation76; mode0 selects direct shape68 |
| Selected Sphere | generation124; owner is exact Entity/gen76; actual kindA0→source constant2 |
| Current Sphere values | flags0; ratio1; local center `(0,200,0)`; raw84=effective88=500 |

The asymmetric size corroborates the factory's raw `size.x` radius rule. Current final agreement does not prove historical constructor invocation or rule out later writes. ActorMeta difficulty0 remains separate from configured-profile difficulty1 and any native difficulty-provider normalization.

## Verification and remaining limits

The generator pins all accepted summary hashes and prior proofs; independently checks paired retained handle/header/field bytes, generation/owner relations, actual source bytes, exact thunk cells and D0 lookup path; then replays five original policy-wrapper/walker/forwarder/installer/factory fixtures. Fixtures prepare one key0 entry and explicit allocation, local-transform and virtual78 recorder stubs; the MonsterControler initializer itself is source-traced, not fixture-executed.

All captures remain separately guarded intervals, rather than an atomic global snapshot. Prior FB function-cell identities stay separately pinned in the constructor proof. No current world-space collision pose, render scaling, universal hero/lane geometry, whole-jungle current field snapshot or absence of overrides is inferred.
