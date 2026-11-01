# Tower siege protection

The normal match now uses the recovered no-enemy reduction for all18 mapped lane towers. Hero damage receives5555 basis points of reduction while the tower's tracked enemy-minion count is zero. An admitted opposing lane minion lifts that reduction; protection returns through the tracked leave lifecycle. This replaces the former flat80% reduction and immediate360-simulation-unit minion check for these towers.

| Prepared hit | No lane minion admitted | Lane minion admitted |
| --- | --- | --- |
| 100 after existing armor | 44 damage | 100 damage |
| Actual Arthur basic with100 attack against200 tower armor | 33 damage | 75 damage |

The second row uses real player attack input, ordinary Arthur root/query/delayed hurt and the current armor stage. Minions' own ordinary attacks are outside the hero-attacker protection predicate and retain their damage. Towers remain subject to the existing lane-order targeting protection. Crystal protection and unregistered custom tower fixtures retain their previous practice path; crystals have additional native flat-block terms that this tower integration does not infer.

## Source rules and browser world inputs

`structure-combat.json` binds every selected difficulty1 tower row: no-enemy reduction5555, cap9000, zero flat-block/protection-time amounts, zero out-of-range block and zero no-enemy physical/magical defense additions. The current source attack reach is8900 raw units. Tests authenticate that proof and compare all18 mapped rows with the runtime profile. Its separately recovered integer reduction fold performs the final scoped calculation; other damage modifiers and full native HP/output hooks remain outside this join.

Tracking scans once every five configured logical frames at `frameIndex % 5 == GameActorId % 5`. The Game world phase supplies the next frame index after its existing Actions pass and before its Actors pass. Candidate centers use native raw X/Y/Z, including elevation, with inclusive squared3D distance and no collider-radius expansion. Living actors of the opposing camp are eligible for tracking. All31 recognized lane-unit keys resolve to the source counted subtype1; heroes and other categories can be tracked without incrementing the minion count.

Accepted IDs enter or refresh their frame stamp. Each scan removes only one oldest stale ID, breaking equal stamps by ascending actor ID. A departing hero can therefore delay removal of a stale minion and the return of protection. Death excludes a minion from the accepted list; its existing tracking entry leaves through that same budget. Pause preserves scan progress. Destroying a tower retires its controller. Game IDs are not reused, and tracking retains departed identities until their explicit leave; native handle pooling/invalid-handle cleanup is not reconstructed.

The browser currently supplies an all-visible, unobstructed candidate policy. It reuses the pure source tracking/counter algorithm with that explicit list. The original `nativeOrganProtectionScan` wrapper keeps its stronger native view/nav/controller/notification admission checks; this adapter does not claim those unknown native bindings by asserting them. Runtime reach overrides, full native manager order and notifications remain unobserved. All selected no-enemy defense additions are zero, so their boundary callbacks require no Game stat changes.

Damage enters this reduction after the existing Game armor stage and before its shield/HP commit. Protected generic float input is truncated for the signed32 native fold; unprotected input retains the current Game behavior. Selected tower rows have no time-based flat block or first-stage protection reduction, so the no-enemy term is independent of the unresolved payloadF8 alternatives. Actual full native hurt-pipeline stage order, special monster virtual100=25 attackers, actorType4 and crystal flat blocking remain separate work.

## Verification

`npm run test:game -- tower-protection` covers every configured row, owner-ID scan timing, the inclusive3D boundary, living/opposing/subtype filtering, single-stale exit ordering, source damage arithmetic, real player attack delivery, pause, minion death and tower retirement. The existing original ARM tracking/counter/payload fixtures still run through the native wrapper and shared algorithm.

Three full120-second/seed42 matches with AI, waves and jungle enabled exercise297/89/216 tower damage requests for Arthur/Angela/Hou Yi respectively. They complete1819 paired66ms frames each and damage4/5/5 towers. The receipts include live counters, tracked IDs and damaged tower HP in `artifacts/performance/tower-protection-simulations.json`. This is current Game integration evidence, not a native runtime or physical-phone performance measurement.

All10 new gameplay tests, the existing six source protection tests, routine smoke/TypeScript checks, all2,984 tests, the Pages production build and237 packed-mesh verification pass. The production browser starts with18 controllers. Normal waves reach two towers with two counted minions each at00:46; a later ordinary tower destruction reduces the controller count to17 and the HUD to8:9 towers. After432 incoming damage requests, a120-probe-frame pause preserves the entire siege receipt. Resume accepts Arthur's8-second Valiant Charge cooldown and reaches2476 paired logic/Actor frames at02:43. One native canvas remains, with no horizontal overflow or captured warnings/errors. Viewport overrides were restored. Browser receipt and inspected screenshot are `artifacts/performance/tower-protection-browser.json` and `tower-protection-match.png`.

## Crystal follow-up

[Crystal siege gameplay](native-crystal-siege-gameplay.md) extends the shared component to both crystals. Its current name is `BrowserStructureProtection`, diagnostics are `structureProtection.structures`, and payloadF8 is now bound to the originating ability slot. The historical tower-only receipts above retain their captured names and scope.
