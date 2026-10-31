# Flash recorded-direction consumer addendum

`public/reference/native-combat/flash-recorded-direction-consumer.json` binds the
temporary `ChageDirByFlush` key to the original `SetAttackDirDuration` consumer
`2e44b4c`, through slot `4adae40`. This addendum leaves older sealed Flash and
Angela proofs unchanged.

The consumer first requires template `+51` (`bChangeRotateByFlash`), validated
actor, SkillComponent, current-context and context-bag handles, and a successful
typed VInt3 key read. It decrements controller counter 5 (`+250`), requests the
recorded direction through `38017cc` with `w2=1,w3=0`, increments counter 5, and
removes the key. Eight offline original-byte fixtures establish those guards,
argument values and ordering. They execute the real increment/decrement methods;
typed dictionary operations, trace/notification and direction application are
explicit prepared endpoints. A direction request is not an observed pose change.

The counter release does not force direction application. Native `3800d58`
rejects a nonzero direction when `w3=false` and controller `+250 >= 1`. A count of
2 therefore remains blocking after the temporary decrement; the consumer still
restores the count and removes the key. Count-0 fixtures exercise arithmetic,
without claiming such a state occurs in a live action.

`SetAttackDirDuration` calls this consumer on Enter, Update and Leave. Angela S3
authors that event only at action time 0–150 ms. Its separate `RotateActorDuration`
occupies 300–3300 ms. The existing `angela-s3-geometry.json` binds that event's
ordinary omitted flags to false and its move-command/bounded-turn route. It does
not select the record-position route or directly read this key. Neither authored
window is itself a wall-clock or cross-action scheduling observation.

The omitted `bChangeRotateByFlash` template default, cross-action scheduling,
indirect key consumers, effective Flash eligibility and actual actor2 beam
follow remain distinct questions. These fixtures do not justify changing an
ongoing browser S3 beam to Flash aim. There is no native process access, UI input,
native target invocation, Game edit or production helper in this addendum.
