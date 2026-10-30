# Hou Yi Arrow Volley selected source path

The [source proof](../public/reference/native-combat/hou-yi-s1.json) and [pure helpers](../src/native-hou-yi-s1.ts) recover ordinary16910→169100→slot0/16903/A4, selected main projectile stages and pre-modifier amounts. They do not turn S1 into an instant damage volley or admit the whole native cast.

S1's30ms root requests SELF169100 at local0. Its sole function55 parameters are `[0,16903,0,…]`: slot0, replacement16903, no current-ID guard, remaining optional flags0. The row duration is4000ms; its S1E1 program and SkillFuncDuration55 event are authored5000ms. Existing duration consumers replace/scale the action under their explicit no-override/modifier conditions. SkillFuncDuration setup copies its nonzero duration from wrapper34 into embedded SSF22c. Enter passes phase0; leave passes phase2. Function55 phase1 is a no-op; phase2 is suppressed if SSF22c is zero. Thus a duration-bearing selected source path can reach restoration, unlike an arbitrary instant55 call.

The counted manager is material to restoration. First ordinary entry saves the actual old skill ID; each entry increments the replacement count and requests16903. Unforced leave decrements only a nonnegative existing count. While it remains positive, no restore occurs. The last leave restores the saved alternate when nonzero, otherwise the saved original, then clears the temporary fields. The helper excludes alternate/newer/manual writers and projects only identity/count. Host fixtures verify original16900 and16901, nested enter/leave, last restoration, and unmatched leave. Source snapshot/rebuild functions also preserve cooldown/rank/control/resource references; these are opaque external stubs in the identity fixtures. The helper does not claim complete slot/CD/resource restoration or that buff reapplication necessarily admits another entry. Native duplicate-buff admission and early removal/death ordering remain separate.

Selected16903 uses A4, a1300ms root with Spell1 animation at0..1000 and350ms movement/abort locks. Its configured basic cooldown is950ms, growth0. The retained legacy Spell1 curve begins0, ends1.133333444595337 and is hash-bound in the profile. Shared PlayAnim defaults apply Action speed; current engine layer/controller/crossfade delivery remains separate.

A4's main SpawnBullet at local200 explicitly sets immediate execution true. Normal selects A4B0; the verified function113 slot0 mask consumer selects A4B00 under unchanged ordinary execution1e8false/no-random conditions. A4B00 fanout creates its three moving children with omitted/false immediate flags. Root release, fanout, moving children and recipient callbacks therefore retain distinct clocks and startup branches; an absolute cast-time+200ms flight schedule is insufficient.

| Main child | Birth translation | Move window | Initial velocity / acceleration | Physical / magical | SELF |
|---|---|---|---|---|---|
|A4B0|0,1400,1000|0..3000|18000 /0|169020 /169021|169920,169910|
|A4B01|0,1400,1000|0..3000|12000 /50000|169040 /169041|169920,169910|
|A4B02|500,1200,1000|132..3068|12000 /50000|169042 /169041|169910|
|A4B03|−500,1600,1000|264..3264|12000 /50000|169042 /169041|169910|

The pure spatial helper reuses the source integer scalar, full XYZ normalization and XZ arrival comparison under valid destination/target, same cell, default Move0, zero gravity, no cap or runtime overrides. An arrival candidate is not a successful hit. Birth uses the actual parent pose at event entry. The destination remains the source-resolved ActorInfo/root380 path, not an arbitrary target position.

All selected physical rows grow through native mode2, fixed S1 slot1; supplied growth level must come from that admitted slot/provider, including its +36/+a4 rules. Let `A` be the actual physical snapshot and `I` the actual property36 snapshot when HurtComponent+a1 enables it. The normal calculator uses:

- 169020: flat`100+20*(L−1)` plus separately truncated`A*7500/10000` and enabled`I*7500/10000`.
- 169030: flat`50+10*(L−1)` plus separately truncated3750-coefficient terms.
- 169040/169042: selector10, flat`400000+80000*(L−1)`, coefficient30000000 terms, then divide the **entire sum** by10000.
- 169050: selector10, flat`200000+40000*(L−1)`, coefficient15000000 terms, then divide the entire sum by10000.

This ordering matters. AtL3/A333/I25/enabled,169020 returns407 and169040 returns163. `trunc(407*.4)` returns162 and is not the source result. All integer widths, growth wrap, per-term division, final outer division and signed32 return are preserved.

Magical secondary169021/169031/169041 use AP coefficients750/375/300 and opaque Param15=10. The helper admits their normal amount stage only, preserving that unresolved downstream parameter. Zero AP is a raw zero substage, not permission to delete the request or declare zero final HP. Armor, crit/forced type, hooks, output/category modifiers, shields and actual HP acceptance remain outside these helpers.

A4's extra-target query uses a local200..400 sector at radius8000/height10000/degree200, interval500, per-target500, TriggerActorCount2, CollideMaxCount1, current-target exclusion, organ exclusion and sight. Its normal array is A4B11/12; strengthened array A4B11s/12s. The strengthened extras fan out at their own0/100/200 to169050 leaves with no SELF/magical secondary. Candidate acceptance/order, exact array index remain unadmitted here. The separate [Bezier proof](../public/reference/native-combat/hou-yi-s1-bezier.json) and [prepared helper](../src/native-hou-yi-bezier.ts) now bind exact ordinary cubic control construction, integer sampling and strict arrival clock; actor/target frames and successful callbacks remain caller guards. In particular, extra arrows must not reuse the straight main-arrow flight or apply damage at button press.

Validation:48 whole original normal-calculator cases, six original scalar cases, four complete function55 paths, six whole counted-manager sequences with documented external snapshot/rebuild stubs, eight focused tests, and TypeScript. Replay with the reference venv:

```
python tools/extraction/build_native_hou_yi_s1.py
node --test tests/native-hou-yi-s1.test.mjs
npx tsc --noEmit
```

No Game/view or target state changed.
