# Hou Yi S1 duration, current cooldown and slot state

The separate [addendum](../public/reference/native-combat/hou-yi-s1-lifetime.json) leaves earlier proofs unchanged. [Lifetime helpers](../src/native-hou-yi-s1-lifetime.ts) model the admitted4000ms action boundary, current-slot CD transfer and synchronous main startup. [Action helpers](../src/native-hou-yi-s1-action.ts) prepare actual16903 rates and Spell1 speed and project the reset current ChangeSkill unit.

With original169100, no explicit override, duration observer/function148/modifier and ordinary completion, original getter36af39c returns4000. Action.SetDuration2d27844 changes authored5000 and scalable SkillFuncDuration55 length to4000. Exact4000 still updates the event. First action request greater than4000 performs its final clamped update, then stop leaves the active duration event and invokes55 phase2. Early external stop/removal can leave earlier. These are action-local milliseconds, not an observed wall-time promise.

The ordinary manager snapshots the **current** slot on both entry and final leave. Snapshot36672c4 decodes SkillCD+3c remaining into snapshot+c and +40 total into snapshot+10. Rebuild calls366781c→2c48d58→2c48b70. Selected snapshot mode0 restores those current remaining/total values and derives ready35 from remaining==0. Rebuilt calculated cache44 remains its newly supplied value; it is not restored from the old slot. Mode4 instead takes the rebuilt cache as total and is excluded. Native resource/rank/control/notification effects remain outside the CD projection. In particular, restoration does not resurrect a frozen original cooldown.

The saved unit+30 collection is copied into snapshot+68, separate from ChangeSkill state. Actual Slot+150 ChangeSkill cloning uses snapshot+a0 and is gated by request+2c. Function55 parameter14 iszero, so that branch is skipped. Rebuild allocates a new/pooled current-slot ChangeSkill unit through39b989c(nullarg)→39b4d0c→451b514. Nullarg invokes its virtual28→2c4c88c→2c4c7bc reset, clearing active10, duration18, remaining1c, combo20 and recovery28 while enabling89. No valid snapshot+a0 is copied afterward. Thus ordinary entry and final restoration have a reset **current** ChangeSkill unit. Saved identity16901 may still be restored, independently of its former5s chain timer. The lifetime/update of detached old objects is not claimed; no old timer is advanced or resurrected by this projection.

Actual16903 uses its own generic ordinary config+A8 path with execution+c8zero, action1300 and row158 bNoInfluenceAnim0. Its row159 bAtkSpeedNoInfluenceCD is also0. The rate helper accepts actual16903, retaining prepared effective properties18/27/B4, auxiliary150, slot120 override and initialized minimum as explicit inputs. It does not alias16903 to16900. Native iMaxAttackDistance is8250; iMaxSearchDistance is10000 and iAddSearchDistance500. They are distinct fields, not a proved final target-search boundary.

The two A4 condition0 animation tracks request verified legacy Spell1 for1000 action ms. Registered shared defaults applyActionSpeedtrue/playSpeed1/speedRatio1/layer1/start0/end99999. False condition retains crossfade.1/playNextfalse; true explicitly selects crossfade0/playNexttrue/breakSameLayerAnims true. The source curve end1.133333444595337 participates in the ordinary nonloop legacy speed calculation. Installed controller delivery, state reuse, crossfade and leave arbitration remain caller admission.

Main SpawnBullet explicitly immediate=true: synchronous Action.Update receives the complete current FrameSynchr+58 delta, not root overshoot. The strengthened A4B00 wrapper can therefore create its local0 fanout inline. Those three children omit immediate and, with admitted context+d72false and no reentrant/extra manager pass, begin at0 and wait for the next fixed ActionManager snapshot. Main and fanout clocks remain separate.

Validation executes original ARM64 getter/setter, five whole CD restore paths including actual native CD setters/decoder, one excluded mode4 contrast and a ChangeSkill reset fixture. Only declared unrelated setter/notification/collection callbacks are stubbed. Seven focused tests and TypeScript pass; no native target call or Game/view change.

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_hou_yi_s1_lifetime.py
node --test tests/native-hou-yi-s1-lifetime.test.mjs
npx tsc --noEmit
```
