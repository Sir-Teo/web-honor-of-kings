# Pure native projectile hit clock

`src/native-projectile-hit-clock.ts` ports the selected S1 component scheduler from [angela-s1-hit-cadence.json](../public/reference/native-combat/angela-s1-hit-cadence.json). Its exported `NATIVE_PROJECTILE_HIT_CLOCK_SOURCE` binds the proof SHA and interval66.

Create one state per native hit component with `createNativeProjectileHitClock()`. Call `advanceNativeProjectileHitClock(state, actionTimeMs, startMs, endMs, componentEligible)` with the absolute child-local integer action time and a stable source event window. It returns a new state and `workerInvocations: 0 | 1`; it does not mutate the input.

The first eligible update invokes the worker immediately and stores that update's relative time without adding activation overshoot to the accumulator. Later eligible updates accumulate actual time since the previous eligible update, using signed32 addition. A threshold crossing invokes once and subtracts66 once. Backlog remains for later calls. Ineligible updates preserve the first flag, previous eligible time and accumulator.

`componentEligible` represents the native component's actor/flag prerequisites before its cadence test. A geometry miss, no accepted candidate or zero HP damage must not be passed as component ineligibility. Those outcomes occur after the worker request and do not restart its interval origin.

The event window includes its exact end, where normal cadence still applies. A call past the end marks the clock left and returns0; it never generates a forced endpoint check. Reset with a new state for another component lifecycle. The caller owns the child action clock, action-update invocation cadence, pause/stop gates, candidate enumeration/order, target counts and the separate per-target30ms interval. Calling on every render frame would not establish native action-update cadence.

State fields are `firstEligiblePending`, `previousEligibleRelativeMs`, `accumulatorMs`, `left` and `lastActionTimeMs`. The last field is an input monotonicity guard, separate from the native previous eligible time. Inputs must be nonnegative signed32 integers; child action time must not decrease. The helper accepts repeated action times because an actual repeated component update can consume one pending interval from backlog.

`node --test tests/native-projectile-hit-clock.test.mjs` replays every cadence-ledger fixture exactly and checks independent state, skipped eligibility, backlog, integer wrap and end crossing. `npx tsc --noEmit` verifies the module's types. This change does not integrate the clock into Game or alter native evidence ledgers.
