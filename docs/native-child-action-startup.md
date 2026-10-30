# Selected S1 child-action startup

The native child initializer can update an Action synchronously **before** the child context is added to the manager's list. A queued-context append therefore does not by itself prove a one-frame startup delay. This is source control flow, not an observed Angela cast.

SpawnBulletTick3d826a8 calls child virtualF0 at3d82824. The selected BulletContext implementation2f854c4 copies its parent execution context, then calls4ad0648→2d2a7c4→4ad05e8→2d29498. The common initializer's tail checks context byte60, then (if false) calls4b37438→36a6de4, which reads CLevelContext+d72. If either is true,2d2a384..3a0 calls Action.Update through4ad0380→2d265f8 with the integer from current FrameSynchr+58. This happens before initialization returns. Manager accounting and vector insertion follow at3d82874 and3d82888.

The selected five S1 spawn records omit property22`bAgeImmeExcute`. Registered schema binds it to template offset165. Template allocation uses descriptor+150 callback36a2628→4b36f68=36a261c→initializer49feb70, whose constructor pointer is36a2660. Constructor36a2794/98 zeroes bytes15c..167, including165. The selected omitted flag therefore retains false. SpawnBullet stores that property into request+13 at2a60ab0; dispatch copies request+13 to BulletContext+60 at3d827d8. The remaining immediate-update override is CLevelContext+d72; its source installation and effective selected value remain open.

The later call3d82860→2f85944→4ad0460=2d27844 adjusts Action duration. It is not a second update or evidence of a startup tick. Manager iteration/queue drain ordering and initial Action current time still need independent binding before deriving absolute root-to-child flight timing.

The observed tutorial FrameSynchr+58 is66ms. This does not establish ordinary PvP cadence; the browser's16/17ms presentation update is also not native scheduling evidence. The proof only forwards the caller's actual integer interval on the gated initialization branch.

Reproduce with`/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_child_startup.py`. The generator verifies retained receipt SHA/length, source omissions, registered property offset, exact instruction fixtures and initialized function-slot bindings. Output is`public/reference/native-combat/child-action-startup.json`. Code/metadata are12.1.1.6; runtime assets may include startup12.1.1.7 diff. No target calls/writes/input or Game changes were made, and frozen actions/timing exports remain unchanged.
