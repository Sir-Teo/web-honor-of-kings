# Angela passive mark layer and ordinary amount rounding

`public/reference/native-combat/angela-passive-layer-amount.json` records the downstream arithmetic edge independently of mark ownership, TTL and lifecycle. The unchanged142900 type1 record contains parameters `[0,10,0,200,0,…]` and19 zero growth coefficients. Source mark14200 has layerEffect1, maximum layer10, trigger threshold1 and costLayer0.

Hurt builder412e624..668 fetches parameters1/2/3 through4addec8→2eaccdc with `w2=1`, enabling the growth/overlay branch. The getter loads the explicit SSkillFuncContext word+224 at2eacd98. A **nonzero** value branches directly to2eacdc8, multiplying the integer base-plus-growth parameter by that value. Only a zero word falls back to a valid BuffContext+70 or default1. BuffContext's overlay count need not carry the captured mark count when the explicit word is nonzero.

For an explicit mark-layer word `n` in1..10, unchanged source parameters and ordinary amount selection, this produces payload+104=`10*n`, +108=0, +10c=`200*n`. The ordinary amount calculator then evaluates:

```text
10*n + truncSigned64(APsnapshot * (200*n) / 10000)
```

The native signed32 parameter multiplications happen **before** the signed64 attack-stat term division. For AP333/layer3 the baseline is49; multiplying the already rounded one-layer amount would incorrectly give48. For AP49/layer10 the baseline is109, versus the incorrect100. A zero explicit word is a separate fallback branch, not zero-layer zero damage. These are pre-mitigation ordinary HurtData baselines, not observed finalHP changes.

The earlier SELF-as-Target1 dependency remains withdrawn. That trace followed SELF combine offsets68/6c/70 and mislabeled+78; the registered schema places Self1Probability at+78 and TargetSkillCombine_1 at+84. The base ledger retains its historical producerForwardingClosed=false. The separate superseding `angela-passive-target-recipient.json` now closes the actual Target1 route under ordinary conditions: objId−1 and RotateBodyBulletfalse select an alive mark-owner candidate; the Target1 dispatcher forwards the parent context through4aec310 into the new child, preserving+198. The child's owner+118 is that candidate, its source+130 remains the caster, and child actor1→SSkillFuncContext+0 is independently bound to the HP recipient. Child Action+1d0 context attachment then supplies+198→S224. The new conditional forwarding flags are true through this exact selected Target1 proof, while fullPassiveDispatchAdmitted remains false for separate scheduling, lifecycle and final-output requirements.

Conditions remain explicit: no source-record/parameter-array replacement, no property overrides, no alternative amount/splitting branch or optional keyed additions. Mark add/trigger event order, expiry/clearing/ownership remap and actor lifecycle are separate. No app code changed. Two focused tests validate record identity, exact branch/source instructions and the rounding-distinguishing fixtures.
