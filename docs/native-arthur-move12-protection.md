# Move12 protection state and clocks

The helper `src/native-arthur-move12-protection.ts` ports the selected ordinary MoveActor0 protection state. Its authoritative receipt is `public/reference/native-combat/arthur-move12-protection-state.json`, SHA-256 `6f9f37d312db29beec0d17f65e0661b1d90c0a20a49bd7108cf9576ba52f1d42`. The earlier `arthur-move12-protection.json` remains retained: the new receipt corrects its unproved description of the Enter parameter-bag wrapper as an input lookup. This does not change protection arithmetic.

The source requires a resolved Enter state. The helper does not invent destination94, direction58, CC, or initial19c. Enter passes94 to40cabc0, but that wrapper's found-key path does not write94; it therefore supplies no proof that94 came from the bag. Separate initializer work remains necessary. The authored maximum194=14500 is carried unchanged here; callers still need the selected upstream distance-clamp producer.

The ordered API is:

1. `nativeArthurPreOffsetProtection(state, input, admission)`: when unlocked, compares the new offset candidate against the previous94 using full XYZ integer floor distance. At distance >=10000, original3818ebc locks80, computes remaining travel19c from current physical point to OLD94, and restores OLD94 as this pass's projection candidate. This newly locked pass still resolves projection. An already locked pass skips retargeting.
2. The caller resolves the destination and runs the existing direction stage. Locked80 makes38108e8 false; if CC is already true,3813ef4 returns preserving58. Lock itself changes neither58 norCC. The selected no-forward-rotation path therefore disables realtime arrival clamping after lock.
3. `nativeArthurProtectionStepClock` caps the actual event-relative delta by19c and subtracts it before locked displacement. On the unlocked path, direction refresh is responsible for the newly computed travel clock before this call.
4. The caller performs the requested movement, world validation, enabled ground metadata work and physical commit.
5. `nativeArthurPostStepProtection` uses the actual committed point. The66 guard locks if remaining distance is strictly less than trunc(wrap32(speed*66)/1000), or remaining event time is strictly less than the Action-rate rounded66. Equality does not lock. The current11400/10000 rate produces75. Lock travel time itself is event-relative milliseconds, with no extra rate scaling. Completion checks newly updated19c<1 in the SAME pass; a newly triggered zero clock must not wait another frame.

`3812090` positively binds raw1a0 as the initial estimated travel time: it writes both19c and1a0. On zero acceleration and the selected no-curve route this is floor(wrap32(Context38*1000)/speed), clamped to at least1. Historical captured raw1a0=52 should not be called event delta or protection elapsed time. The complete initial-context producer and current selected max clamp still require their own proof.

The builder runs19 bounded original ARM fixtures in host-only Unicorn: complete lock3818ebc with original integer sqrt, cap/subtract instructions, original signed rate rounding, and the distance-horizon arithmetic. No live target function executes. The source receipt also records the realtime gate, direction retention and full consumer order. Full Enter, geometry/projection providers and completion cleanup are outside these fixtures.

Validation: `node --test tests/native-arthur-move12-protection.test.mjs` (3 tests); `npx tsc --noEmit`. No Game file was edited.
