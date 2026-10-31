# Prepared native circle projection

`world-circle-projection.json` executes the original world projection wrapper `0x3872c90`, a concrete `Physics::VCollisionCircle` virtual+0x90 implementation, its segment/circle worker `0x4350094`, and refinement `0x2288500`. All geometry and integer math execute as original ARM64. The explicit surface-sampling endpoint records its input and supplies a negative result; this does not establish the actual map's surface result.

For a parentless circle at0/0 with radius100, frame0 integer inputs and mode1, a segment from200/0 toward0/0 returns XZ99/0. A diagonal segment from200/200 toward0/0 returns70/70. These native integer results are separate from destination identity or a navigation-point query. A nonintersecting segment returns false, preserving output. The current-on-boundary100/0 to center case also returns false in this original worker.

The output's existing Y survives this admitted refinement path. With output initialized to777/888/999, current200/50/0 and destination0/100/0, the surface request is99/76/0 while the final output is99/888/0. Therefore this stage must not invent a ground height or conflate a scratch output's initial Y with the actor's eventual physical Y. Its caller's output initialization, later height stages and physical commit remain separate.

The12 fixtures cover both cardinal directions, a diagonal, an across-circle segment, zero-length and nonintersecting segments, boundary cases and different input Y values. They admit canonical zero and a prepared0/1 default rational for degenerate segment handling. No generic projection adapter is exported from these cases. Current provider registration, shape parameters, entity/mode eligibility and positive surface or coordinate-conversion branches still require their own inputs.

Run `/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_world_circle_projection.py`, then `node --test tests/native-world-circle-projection.test.mjs`. This work adds only new scoped evidence and does not alter Game, previous proofs or native/UI state.
