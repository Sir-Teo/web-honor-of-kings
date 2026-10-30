# MoveBullet event-local step boundary

The selected movement component resets its previous event-relative time to0 on enter. Its first eligible update therefore uses `current child action time−200`, including a late activation overshoot. Later eligible updates use current-relative minus stored previous-relative time. For example, entry at child230 advances by30ms; an eligible update at266 then advances by36ms.

The source movement end858 is inclusive. An update exactly at858 reaches ordinary event update with relative658. A call past858 removes the event and invokes leave before ordinary update; it does not request a clamped update at858. The whole child Action's declared length1000 is a different clamp, so it cannot turn a movement-end overshoot into858. A first call at900 can enter then leave with no ordinary movement update.

This is joined through native consumers: enter2eefbe4 storeszero at component228; component update2ef4748..54 loads previous, stores current relative time and subtracts; the shared duration runner compares start+length against current and retains the inclusive end. The source200/658 values are used only after that native timing semantics is bound.

MoveBullet leave virtualc0 reaches2eff244 and component2ef1ac0. Base Duration leave only republishes the result. Component leave clears its target handle+20 and other owned handles; the actual null-handle setter writes incomingnull to handle[0]. A subsequent component update would fail the valid-target gate. The complete recovered leave body does not read event length224 or previous-relative228 and does not request a final scalar integration step. Its follow-up/indirect callbacks remain retained and qualified, so this does not claim that every other native movement system or hook produces zero motion afterleave.

Movement end858, hit-window end896/900 and spawned-object end1000 describe distinct events. This proof does not turn movement leave into visual deletion or a universal projectile lifetime. Actual fixed-frame cadence, child queuing, action speed/pause and earlier hero-hit stops still determine which eligible updates occur.

[projectile-event-boundary.json](../public/reference/native-combat/projectile-event-boundary.json) retains native code, passive receipts and exact/late/crossed-event schedule fixtures. Regenerate with `tools/extraction/build_native_projectile_event_boundary.py`; validate with `node --test tests/native-projectile-event-boundary.test.mjs`. No native cast was observed, no target function was called and no app code changed.
