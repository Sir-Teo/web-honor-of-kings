# Normal minion target retention and replacement

The next combat integration now has executable source evidence for target admission and replacement. These are separate operations: the replacement wrapper can return its input ID even when that ID is missing or stale. Game still uses its preceding fresh-selection policy; connecting persistent targets requires the route/pursuit abandonment and BT visitation rules alongside these consumers.

The later [Attack_Path integration](native-minion-attack-path-gameplay.md) now connects normal Game retention, admitted replacement checks, pursuit/leash transitions and movement/skill resumptions under prepared host admission. It compares Game replacement against286 represented original cases. This source checkpoint and its recorded no-runtime-change claims predate that integration; native outer admission and other behavior/control branches remain open.

## Retention and admission

The existing CRC/registration bindings select `IsTargetCanBeAttacked` at0x2d18b14 and `GetNewTargetByPriorityAtkCurLine` at0x2d0da68. Both complete original bodies execute offline. The admission wrapper rejects ID0, missing/stale actor handles, a false controller virtual200 receiver, or a false shared attackability producer. Each rejection requests controller clear. An admitted target returns true without a new sight/distance/category comparison in this wrapper. The fixture records the clear request; it does not execute the underlying controller cleanup or claim full native attackability/visibility.

Replacement first looks up the current ID. A missing/stale handle or valid ActorType1 returns that input ID without a query. In the selected ordinary context, ActorType1 includes lane minions; jungle distinction comes from their monster configuration. Other valid current actor types call0x4b3ae60→0x36fbae8 with primary category1 and secondary category2. A successful query replaces the ID; an empty result keeps it. Therefore this method alone neither validates a retained target nor proves that a missing ID becomes zero.

## The original priority consumer

The complete0x36fbae8 query executes its setup, callback dispatch, category choice and selected reference-count cleanup paths. The source callback descriptor0x49f21c0 selects0x36f1a30, which forwards through0x4b3ab60 to the complete0x36f1450 consumer. These direct category comparisons do not use the initialized jump bytes that remain unresolved in the separate siege selector.

The query keeps three independent winners and strict squared-distance bounds. Category1 lane candidates take priority over category2 structures, followed by other eligible actors. A farther minion can replace a nearer hero or structure. Within each group, raw XZ center distance chooses the winner; equality with the radius is excluded and later distance ties keep the preceding winner. Y is ignored in this prepared common frame.

The consumer rejects matching camps, failed shared attackability, hidden ActorType4, all ActorType1 jungle monsterType2, failed source receiver admission, and incompatible nonzero structure attack routes for ordinary controller-kind1. Its jungle exclusion differs from the earlier nearest fallback's admitted subtype25. The attack-route row getter and source inputs reuse the [existing route-field join](native-minion-line-gameplay.md). These are observed consumer branches under declared inputs, not complete installed factories or candidate broadphase behavior.

Spatial enumeration remains a prepared ordered producer. The original query supplies the callback ABI, including both category arguments, three distance cells and three result handles. The fixture suspends at that producer, runs the original callback thunk/consumer for each candidate on a separate stack, restores registers, and resumes the original query. World/singleton setup, packed-position producers, receiver/attackability booleans, profiling and controller-kind are explicit fixture boundaries. The spatial worker0x2b16a94 is retained as static code; it is not executed by this fixture.

## Scheduling and remaining gameplay work

The normal XML increments `p_chooseTargetCount` after `CanUpdateCurFrame(3)` admits a visit with a positive target ID. It checks greater than5 before calling replacement and resetting the counter. Neither six rendered frames nor a fixed seconds timer follows from that declaration: source field population/reset, parallel/selector-loop visitation and resumptions remain separate.

The subsequent [decision-clock checkpoint](native-minion-bt-clock.md) joinsD8's completed-BaseAgent-step increment and the later105/E4 commit. Prepared gate3 visits admit on steps4/8/12, and repeated checks in the same step share that clock. The configured outer period20 and actual node visitation remain distinct inputs.

The same tree retains route-distance abandonment above10000 and pursuit-count conditions30/16. Keeping a target without those transitions could introduce indefinite chasing. The subsequent [route-distance checkpoint](native-minion-route-distance.md) executes the distance calculation and its prior waypoint advancement together; BT visitation/resumptions still need their own join. The next integration must preserve accepted attack Actions and distinguish the retained bot target from the victim owned by an already accepted root/projectile. The eight siege keys retain their separate unresolved selector scope.

## Reproduction and verification

`public/reference/native-minion-behavior/targets.json` retains original code, source dispatch, both existing method bindings,326 fixtures and declared limits. Of those,32 exercise admission and294 exercise direct replacement queries or the current-target wrapper. Cases cover both sight inputs, category ordering, exact radius boundaries, ties/permutations, elevated Y, route IDs0..6, controller-kind bypasses, jungle/summoned-actor filters, receiver/attackability failures, invalid current IDs, retained lane targets and empty-query fallback.

Reproduce with `/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_minion_targets.py`. Repeated authoring reuses identical output without writes. Normal development consumes checked-in evidence and does not require the native authoring environment. Code and relocation image identities remain `6af82b5f4baaf6cf86140dd25f5cfceb943c2ab9b81af5569da53abb2f481d40` and `faa93bebc938dc2161d883adf447035b59610129ca3aa56ce2ad48fee4fa29ea`.

Five new regressions independently check all original outcomes and per-candidate winners, admission/clear requests, wrapper guards/fallback, source bindings/code integrity and authored scheduling declarations. The22 focused source/nearest/line checks, routine smoke/TypeScript checks and all3,067 tests pass. The Pages build and237 packed meshes verify. Its JavaScript entry remains `index-CKijWLPA.js`; the additional340,822-byte reference ledger brings the delivery artifact to5312 files/763,831,273 bytes. It is not imported into runtime JavaScript. No browser gameplay changed, so this source checkpoint does not require a new stateful browser scenario. No runtime performance improvement is claimed.
