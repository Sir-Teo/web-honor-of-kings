# Angela S1 native projectile integration

The selected ordinary MoveBulletDuration path uses integer acceleration and displacement. Its raw velocity unit is coordinate counts per1000 action milliseconds. This is proved through the projectile's own consumers; it does not reuse the actor-walking formula by analogy.

For nonnegative elapsed delta `dt`, unchanged selected source and nonoverflowing arithmetic, the no-cap branch requests:

```text
velocityAfter = int32(v + trunc(int32(a * dt) / 1000))
distance = int32(trunc((v * dt + trunc(a * dt * dt / 2000)) / 1000))
```

The source branches initialize v to13000 or17000 and a to20000. The native template constructor proves omitted speedLimit=0 and bAdjustSpeed=false, so acceleration is enabled and the speed-cap branch is inactive. The scalar helper reads current mutable velocity, updates it after each call, and truncates at the recorded integer stages. Replacing this with a floating point `v*dt + 0.5*a*dt²` update can retain fractions the native path discards.

At v13000/a20000/dt33, the helper requests distance439 and velocity13660. At dt66 it requests distance901 and velocity14320. These are code-derived isolated helper fixtures, not measured casts. Actual native frame deltas and end-crossing rules determine which updates execute.

The worker's actual slot4a4aa48 selects22cd64c, which selects accelerated22cd580 or constant-speed22cd560. The selected acceleration helper uses a wrapped signed32 acceleration×delta product for the velocity update, then signed64 products and reciprocal division for the distance stages. The generator compares an exact ARM64 register-width/magic-multiply replay against the staged formula across10000 bounded signed fixtures. Overflow and negative-delta behavior are retained as limitations rather than proposed browser policy.

Direction conversion is also integer. Actual4bf0328→4334f84 shifts signed direction components left7, obtains the floor integer square root of their squared norm through4bf13a0→434f9f0, and divides each component×distance with signed nearest rounding. For direction(3000,0,4000), distance439 produces raw delta(263,0,351). A small diagonal direction(1,1,0) and distance1 produces(1,1,0), showing why floating point normalization is not an exact replacement.

For MoveType1, the extra-offset helper takes its non-type2 path and returns a captured zero vector. The worker adds the main displacement to the current tagged raw position using int32 addition when coordinate tags are compatible. It forwards the candidate tagged vector to the target object's virtual138. The downstream coordinate/world/float receiver, collision correction and prepared direction setup remain separate boundaries; no floating point arithmetic occurs in the bound scalar/normalization helpers.

The source13000 branch requires all three source filter results false; the17000 branch uses any-match flag1 for a true result. The filters request buff-layer checks585510/585511/585512. This proof establishes selection from valid filter-result booleans; it does not guess buff-presence polarity or invalid-result overrides.

[projectile-integration.json](../public/reference/native-combat/projectile-integration.json) retains source joins, exact defaults, code, passive receipts, fixtures and limitations. Regenerate with `tools/extraction/build_native_projectile_integration.py`; validate with `node --test tests/native-projectile-integration.test.mjs`. The earlier trajectory ledger remains unchanged. No app edits, native calls, hooks, writes or UI input occurred.

Subsequent implementation adds `src/native-projectile-kinematics.ts` as a conditional pure helper. It reuses the independently bound shared4334f84 integer direction consumer, preserves constant-speed MUL-W overflow and accelerated signed64 division stages, and returns a raw same-cell candidate. Fixtures show a single66ms step requests901 raw counts while two33ms steps request900: frame partition is observable and must not be replaced by a continuous float accumulator. The later ordinary Game adapter now uses this helper through `native-angela-projectile.ts`, together with the separately proved spawn, destination, local-event and hit-clock stages. Fresh startup, absent speed buffs, resolved target and flat/nav-height policies are explicit browser inputs. Native scheduling, installed collision shapes and full world/navigation handling remain separate requirements.
