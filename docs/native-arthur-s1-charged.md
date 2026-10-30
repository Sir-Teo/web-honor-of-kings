Arthur charged predicates, growth and action startup
===================================================

The immutable addendum is `public/reference/native-combat/arthur-s1-charged.json`; generated row/profile data is `src/native-arthur-s1-charged-profile.ts`, with guarded helpers in `src/native-arthur-s1-charged.ts`. It uses retained 12.1.1.6 shipped programs/table79 and original ARM64 host execution. It does not edit Game or claim a live cast, collision result, dash destination or final HP result.

`nativeArthurChargedDistance31Prepared` executes the prepared common-frame arithmetic: signed32 X/Z subtraction, signed64 squares and wrapping addition, then **strict `<4000²`**. Y is ignored. Exact `FilterTargetDistance` template descriptor/factory/placement joins resolve constructor `28d9cf0`; its `STUR WZR,+57` clears both omitted source/target radius flags `58/59`. Different packed cells requiring the native frame converter, reference overrides, or invalid actor handles are outside this helper. Fixtures preserve native overflow as well as the 3999/4000 boundary; the helper does not silently replace the test with a JavaScript floating distance.

`nativeArthurChargedTypePredicatesPrepared` only supports explicitly classified ordinary Hero, ordinary minion, advanced monster and Organ contexts. Original complete aggregate fixtures establish:

| Predicate | Hero | Ordinary minion | Advanced monster | Organ |
| --- | --- | --- | --- | --- |
| A4 source29, with ordinary source Hero | pass | source remains Hero | source remains Hero | source remains Hero |
| A4 target30 / S1E9 silence filter | pass | pass | pass | reject |
| S1E2 ADDMARK filter | pass | reject | reject | reject |
| S1E1 base control / ordinary A1E1 control | reject | pass | reject | reject |

Flags named `bFilter…` exclude those categories. The fixture does not infer category from a model name, and excludes special summoned/controller cases and aggregate overrides. A1E1's exact enabled category flags match S1E1. S1E1 also explicitly serializes disabled buff-comparator parameter `operatorType=0`; A1E1 omits it, with no enabled buff check.

`nativeArthurChargedBonusFromSlot1Prepared` closes the growth input more narrowly than an assumed hero level: row166101 `bGrowthType` is byte `39b=2`, and special interval `3a4=0`. The original coefficient reader uses the normal growth path; original selector `2eac5f0` computes `%10` and requests **source SkillComponent slot1**. Its raw storage branch reads `slot+10`, adding one when byte `36` is true. Byte `A4=true` uses virtual encoded storage and is rejected by this subset. The divisor is one for growthType2, yielding `wrap32(325 + 65*(resolvedSlotGrowthLevel−1))`. Fixtures cover both raw-storage flag36 variants and prove the lookup index is 1. This value must not be sourced from soul level.

`nativeArthurChargedStartupPrepared` pins row immediacy to an explicit ordinary initialization/unit-rate/context-d720-false branch, with the request created inside an existing ActionManager snapshot. Combines166100/166101/166190 perform an initial update using the **full frame delta**; 166120/166130/166140/166141/166170 wait for a later snapshot's ordinary pass. Delta0 does not enter zero-start events. `nativeArthurChargedZeroTickPrepared` is only a one-shot Tick0 gate; it is not a Duration runner. A fresh Duration sample past its entire window may enter and leave without update, so callers must handle or reject that branch explicitly.

The two charged routes remain separate. A4 query track18 at300..600 requests166100,166101,166130 in that order. Direct Move12=true plus distance31=true enables track34's166101,166100, and additionally filters29/30 admit track32's166190 then track33's166120. No deduplication between those routes is proved. Requesting166120 does not synchronously add a mark: its own action is non-immediate and its ADDMARK is conditionally Hero-only. Similarly166130 does not itself contain a hurt function; its first admitted positive action update requests function29 TRIGGERMARK. Absent, expired, source-group-mismatched or otherwise ineligible mark means no admitted P5 request. A valid mark permits P5's166140/166141 requests; their own non-immediate action clocks remain separate. No unconditional same-frame mark-add-before-trigger ordering is asserted.

S1E1's conditional minion control requests move/skill/rotation forbid over nominal500ms; its damage function is unconditional. S1E9's conditional silence forbids skills, excludes basic slot0 and does not forbid movement. Its authored1000ms duration nominally rescales to row1250ms; target control resistance, cancellation and overrides remain explicit caller obligations. S1E2 also contains a periodic500ms query requesting166170; this proof records it and does not silently treat the mark action as only an ADDMARK.

Regenerate with `tools/extraction/build_native_arthur_s1_charged.py`. The six focused tests pin the proof/dependencies/code bytes, whole-predicate fixtures, growth provenance, row immediacy and zero-entry guards. Earlier `arthur-s1-combat.json` and `arthur-s1-lifecycle.json` remain unchanged.
