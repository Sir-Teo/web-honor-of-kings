# Hou Yi S1 extra-query names and selection

The separate [proof](../public/reference/native-combat/hou-yi-s1-extra-query.json) and [helpers](../src/native-hou-yi-s1-extra-query.ts) bind the accepted-dispatch name index and prepared candidate selection. The original S1/Bezier proofs stay unchanged. This does not make the whole native extra query or visibility producer admitted.

A4's selected actor2 query runs local200..400 with global interval500, per-target interval500, TriggerActorCount2 and CollideMaxCount1. Shared source cadence permits the first eligible worker immediately and at most one worker per eligible update. An inclusive end/window does not force a query or successful pair of arrows.

Component enter resets accepted count+31c to0. Dispatcher2f516ec increments it at2f51a40..4c before emission2f52c28→2c5a2b4→2c5a714. Exact resolver2c59cb8 reads31c modulo normal/strengthened array count. Both source arrays have two entries. Consequently the first accepted dispatch selects index1, **A4B12**, and the second index0, **A4B11**; strengthened names follow the same order. Earlier filter rejection does not increment the counter. A later spawn failure does not roll it back. The helper therefore takes previous accepted count, not successful arrow count, target rank, or global attack count.

Each emission independently reads the current113 map through3d81d2c with actual execution slot. The prepared ordinary slot0/no special execution/random override conditions reuse the separate strengthened-selection proof. Neither root-entry animation condition nor main-arrow strengthening can replace this per-dispatch read. Expiry between main release and extra dispatch can change selection.

SelectMode is omitted and constructor3512bf0/14 explicitly zeroes188. A fresh source/host guarded passive capture reads initialized jump table10faa24 as `001013161d20232b364048`, mapping mode0 to37a080c. If the input candidate vector contains at most the budget2, dispatcher copies all entries in input order without calling RNG. For more candidates it calls native random(range=count), takes the low16 starting index and appends consecutive entries modulo low16 count. Thus a prepared five-entry vector with start4 selects indices4,0. There is no distance sort in this selected branch. The helper excludes counts above65535 and requires the caller to admit the source candidate vector and native random result. Actual enumeration order, RNG state/algorithm and intervening callbacks are not reconstructed; a browser RNG or candidate policy must remain explicit.

The source true bFilterCurrentTarget272 predicate compares a valid candidate pointer/generation with valid execution+118 pointer/generation and rejects equality. It does not query UI names or choose a nearest target. Source true bFileterOrgan262, omitted mask158=-1 and enemy exception263=false reuse the exact shared constructor/category proof to reject native type2 organs. Other categories still have their own gates.

Source true bCheckSight29d calls38760ec with the candidate actor and attacker handle. It queries candidate+280 vision against attacker actor+5c camp through2fca248. Missing/invalid candidate vision or disabled vision20e returns true. False from the admitted consumer rejects the candidate. Reveal/team/spectator/map states remain outside this proof. This is a camp visibility query, not a geometric line-of-sight ray; rendered browser visibility cannot silently substitute for the native result.

Validation includes12 complete native name-resolver cases with only the separately proved strengthening decision stubbed, four whole native current-target predicates with no stubs, and eight whole selection-dispatch/mode0/all-copy cases with explicit prepared RNG and append-recording stubs. All run original ARM64 locally in Unicorn. Five focused tests and TypeScript pass. Passive capture/end equality is sequential and cannot exclude ABA; it establishes initialized source dispatch, not a currently executing S1.

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_hou_yi_s1_extra_query.py
node --test tests/native-hou-yi-s1-extra-query.test.mjs
npx tsc --noEmit
```
