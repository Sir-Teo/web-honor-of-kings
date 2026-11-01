# Lane-minion target approach

Configured lane minions now approach an already selected actor only while its raw XZ distance exceeds the selected attack range plus the target's configured collision extent. At equality, and when closer, they keep position and can start their real attack root. This removes the generic ranged retreat and estimated0.86 stopping multiplier from this configured path. Target acquisition/ranking remains the existing provisional browser policy.

The subsequent [normal nearest-selector integration](native-minion-nearest-gameplay.md) changes fresh acquisition for23 keys. This approach checkpoint and its recorded comparisons predate that change. Approach regressions explicitly supply an already selected target so the independent sight boundary does not alter their prepared context.

The implementation adds one small branch in `Game.updateBot` and reuses the existing integer common-frame reach helper. It supplies the separately proved approach reach to that arithmetic; ordinary center-based target search remains distinct. Game's source-configured size.x sphere choice supplies the target extent for known heroes, lane actors and structures. Unknown identities/geometry retain their explicit legacy fallback. Native effective shape assignment, scaling and later modifiers are not claimed from these configuration values.

| Selected attack | Target extent | Approach reach |
| --- | ---: | ---: |
| Melee1500 | Hero400 |1900 raw|
| Ordinary wizard7000 | Hero400 |7400 raw|
| Initial wizard100121:6000 | Hero400 |6400 raw|
| Wizard7000 | Crystal2400 |9400 raw|

An actor selected earlier may be outside center-search reach while already inside approach reach. The browser then requests its attack through the existing root/control/protection gates. It does not run another center-acquisition test that would strand the actor between those two boundaries. Outside approach reach, this Actor decision moves toward the target; a later decision observes arrival and requests the attack. Accepted roots retain their existing movement hold and deferred projectile/hurt timing. Installed wizard replacements and recovery update the range through the selected skill.

## Source join

`public/reference/native-minion-behavior/approach.json` binds all nine selected initial/changed skill rows to registered offsets: `bRangeAppointType=216`, `bSkillUseRule=288`, `bSkillTargetRule=289`, and `iMaxAttackDistance=244`. All nine rows use appointment type1. The native controller's SetSkill dispatch reads that appointment byte and takes0x3590a54, which passes the selected actor ID and slot0 through0x4ae8a50→0x2f90864. The complete original setter writes target context kind1, its actor/generation handle and current target position.

A field-label correction matters here: the older jungle `ai-use-route.json` narrative called dispatch byteD8 `bSkillTargetRule`. Registered offsets establish that it is `bRangeAppointType`; the actual target-rule byte is121. The historical source bytes remain unchanged. This new ledger and its regression check use the registered field identities. Selected target-rule values0/1 also exclude the movement predicate's special Organ39..47 and target-rule5/param1 branches.

The complete original0x2d10124 actor-target movement predicate executes with its original controller/slot/config helpers, range getter, target-rule helpers and same-cell position subtraction. Its selected path0x2d10508 computes `distanceXZ² > (effectiveAttackRange + targetControllerExtent)²`. Equality and close targets return false. Y does not enter the comparison. The target controllerF0 source route forwards the selected physical shape's virtualA8; fixture extents and Game's configured sphere inputs remain explicitly prepared producers.

The offline authoring script runs756 whole original ARM64 setter/predicate fixtures across all nine skills, hero/minion/structure actor types,400/450/500/2400 extents, zero/inside/equality/one-unit-outside and axial/diagonal distances, with two source elevations. They also retain the expected handle refcounts. Position/extent producers, world lookup, empty per-slot range-extension lookup and profiling are declared fixture boundaries. No native app invocation, hook or target write occurs.

The source code image is12.1.1.6, SHA256 `6af82b5f4baaf6cf86140dd25f5cfceb943c2ab9b81af5569da53abb2f481d40`; the independently identified relocation carrier is `faa93bebc938dc2161d883adf447035b59610129ca3aa56ce2ad48fee4fa29ea`. Reproduce with `/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_minion_approach.py`. Identical proof output is reused. Ordinary dev/build commands need only the checked-in ledger; the native extraction environment is authoring-only.

## Verification and scope

Eight new regressions verify756 original fixtures against the reused arithmetic, all31 configured attackers against two hero extents, exact approach boundaries, deferred delivery, close ranged attacks without retreat, wizard replacement/recovery, real tower/crystal receivers and legacy fallback. `npm run test:game -- minion-approach` runs this area. Routine smoke/TypeScript checks, all3,033 tests, the Pages production build and237-mesh verification pass.

An equivalent prepared20-second wizard/hero duel compares current Game against committed revision `39f11d7df3a15dd40c66b253bbc67a345169492d`. Both execute303 paired frames, accept16 roots and deliver15 hits, leaving8650HP. The old generic retreat moves on13 frames, ending2314 raw units farther from the target; the corrected minion moves on0 frames and retains its initial1000 raw gap. This is a gameplay comparison, not a CPU or physical-phone benchmark. The reproducible source-substitution runner and results use `artifacts/performance/minion-approach-comparison.*`.

Three unmodified180-second/seed42 full matches complete2728 paired frames each. Arthur/Angela/Hou Yi worlds retain81/81/83 actors and accept1549/1505/1466 minion roots, release1506/1470/1425 attacks, record1051/1024/973 impacts and apply1325/1303/1268 scoped hurt requests. `artifacts/performance/minion-approach-simulations.json` retains the current receipts. These changed battle workloads do not establish a runtime performance improvement.

Target sight installation, numeric siege priority, candidate/visibility/camp/route filters and retention/reselection are still open. Native CanUseSkill acceptance, movement-controller arrival/pathfinding, abort/preemption and full BT scheduling remain separate. Game uses its existing browser readiness/root ownership and known configured geometry under bounded common-frame coordinates and neutral range extensions. This is the selected approach integration, not complete native lane AI or physical-phone parity.


The actual Pages game reaches535 paired frames at00:35 with85 accepted minion roots,81 releases,34 impacts and68 applied requests. After pause settles at536/536, the complete minion receipt remains unchanged through the frozen observation and resume click. Resume reaches116 accepted roots,105 releases,48 impacts and92 applied requests. Its final render observation is at logic561/Actor560 with66ms explicitly pending for the Actor phase; this is a sampled phased-runtime state, not a completed paired-frame checkpoint. No page exceptions are observed in the attached interval.

REA evidence `ev_6f1d7ff88fb09b0b9984e321c795f8354d473f59bb263c4f97124205db664c51` retains every declared browser action, DOM receipt and final screenshot. Prior event-history coverage is incomplete because the browser was connected. The actual viewport, client and scroll widths are844; height and both game canvas buffers are390. The inspected844×390 screenshot shows the rendered battlefield and controls, with minion combat mostly off-camera. It does not independently authenticate a close-up movement trace or physical-phone performance. The controlled Game comparison above establishes the movement change.

The final production entry is `index-Da7fH7L_.js`,5308 files/762641990 bytes. Browser observations, explicit local viewport metrics, inspected screenshot, source reuse receipt and cleanup record use `artifacts/performance/minion-approach-*`. The explicitly owned Chrome root exited, its CDP listener is absent and only its selected temporary profile was removed. Source extraction uses ordinary offline execution here; the earlier process-capture cleanup limitation remains recorded in the source-map checkpoint and was not retried.
