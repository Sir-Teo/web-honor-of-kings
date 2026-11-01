# SuperArmor kind-3 control predicate

`superarmor-control.json` is a successor to the frozen ultimate self-effect
proof. It preserves all earlier files and adds a staged predicate helper; Game
is unchanged.

SuperArmor Enter/Leave adds and removes a matching kind-3 holder contribution.
The holder query reads the contribution-vector count at `2c + kind*32`, so kind
3 uses `8c`. The incoming combine's `iIgnoreImmune` mask is checked separately:
bit 3 bypasses this holder kind. Add/remove and matching-token code are retained
as instruction evidence; the new execution fixtures begin with an explicitly
prepared holder count.

The original target-controller query `3597f9c` reaches holder `2e8ed2c`. Its
kind-3 branch calls `2281154`, which requires valid candidate and UseContext
handles, a row, and `row74 bEffectType == 2`. Exact metadata names value 2
`SKILL_COMBINE_TYPE_CONTROL`. Neither `bEffectSubType75` nor
`bControlEffectType76` limits this branch; the latter is carried in its
notification. Selected source controls include control category NONE0, HARD1
and SOFT2. The metadata-declared ONLY_SHOW_UI3 is tested as a prepared
counterfactual, without claiming a selected authored row uses it.

A valid source actor/controller can exempt a candidate through the separate
rule query `358e62c`, with key 3 and the target handle. That rule dictionary is
an explicit provider. A stale source handle skips the query and grants no
exemption. A stale candidate, UseContext or holder instead makes this immunity
predicate false; that does not establish that a complete Buff application is
otherwise valid.

The original caller `36ab640` queries this controller predicate before its later
admission checks. An immune result emits its rejection notification and returns
false at `36ab72c`. A nonimmune result reaches other dependency, death, effect
and overlay gates; those gates are not replaced by this helper.

The proof executes 223 original-code fixtures, including 19 exact table rows.
Angela 142290/142291, Arthur 166140/166190/166290/166390, Hou Yi 169290/169291 and
169390–169396 reach kind-3 rejection under neutral other policies and no
exemption. Angela 142200 and hurt combine 142300, plus Hou Yi hurt 169200, have
NEGATIVE1 classification and are not rejected by kind 3 alone. The positive
self-effect 142310 is also outside this control branch. Source numeric
classification is retained instead of inferring mechanics from prefab names.

This establishes incoming control suppression, not universal damage immunity.
It does not show that adding SuperArmor purges existing control contributions,
that root cancellation removes it, or that it changes HP. Shield function 27,
other immunity kinds and the damage pipeline remain separate. The pure helper
returns only `blockedByKind3`; a false result is not general permission to apply
damage or a Buff. Three focused tests pass.
