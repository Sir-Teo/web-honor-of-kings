# Minion behavior-tree decision clock

The native decision clock is now joined to its caller: ObjAgent update → BaseAgent step → tree evaluation → D8 increment → ObjAgent post commit. These original consumers execute together in46 prepared sessions, covering1,204 agent updates,1,088 BaseAgent steps and1,168 calls to the original gate. `NativeBtUpdateClock` matches every intermediate counter/flag observation. Live Game targeting is unchanged; the helper is ready for the persistent-target integration.

## A completed step increments the clock after evaluation

The source ObjAgent virtual80 thunk0x2d1afe4 selects0x2d1acd4. Its admitted branch calls0x4a901c8→0x27e06d8. That complete44-byte BaseAgent function invokes virtual78, optionally requests resource reselection for a nonrunning result, then increments unsigned32 fieldD8. A running tree also increments it when that invocation returns. Individual node checks and nested resumptions inside virtual78 do not incrementD8 themselves.

`CanUpdateCurFrame` at0x2d13d7c compares `uint32(D8-E4) >= period`. Success sets105; failure leaves105 unchanged. After the BaseAgent step returns, the original ObjAgent update calls0x4acfc60→0x2d1cf30. If105 is set, that function clears it and copies the already incrementedD8 intoE4. An enabled/resource update can reach this post function even when the tree itself was not selected.

With initial zeros and one gate3 check on every completed BaseAgent step, checks admit on steps4/8/12/16. The first three see differences0/1/2. The fourth sees3, thenD8 increments to4 and the post function commitsE4=4. This is not every third rendered frame. Repeated gate3 checks in one tree invocation share the same counter and both admit together; a successful gate0 followed by a failing gate5 still leaves105 set for the later post commit.

The helper keeps just those three fields and performs scalar updates. Inspection allocates a snapshot explicitly; clock updates do not. Native agent/tree admission and lifecycle resets remain caller responsibilities. No runtime performance improvement is claimed.

## Outer lane-unit admission is a separate clock

The selected source rows for all31 lane keys supply byte101=0, monsterTypeCD=1, attackSpeedTypeCF=1 and soldierTypeCE in1/2/3. Under those prepared controller/row inputs, the original update selects inline `root358+46c+20` for its outer scheduling period. Other period fields are supplied distinct sentinel values in the fixtures, so they cannot accidentally produce the same branch result.

Enabled/resource updates consume force107. A valid controller requests the BaseAgent step when forced or when `uint32(actorID + logicalFrame5c) % period20 == 0`. ARM division by zero retains remainder equal to the wrapped sum; it does not invent a default period. DisabledDC or false resourceDD suppress both step and post and preserve force. A stale controller suppresses the step, consumes force and still reaches post. A pending105 can therefore commit the currentD8 without an increment in that case.

This joins the source branch and counter semantics, not a current installed period value or upstream component visitation rate. The source row bytes are prepared native inputs; the complete row/controller factory is not replayed. Normal and siege tree assignment does not change this outer branch, though their authored node visitation differs.

## Execution boundaries

The complete original ObjAgent update, BaseAgent step, gate, post and identity config getter execute offline. The virtual78 adapter calls the original gate at declared visits and returns a prepared root status. It is explicitly a fixture producer, not an XML/composite interpreter. Nonrunning resource reselection records the request and preserves clock fields as a declared producer policy; its actual resource/lifecycle effects remain open. The ordinary infinite lane root's running result is represented separately.

Consequently the next gameplay join still needs the actual Parallel/SelectorLoop visitation, movement completion, skill waits and preemption. The normal XML's `chooseTargetCount >5` counts admitted visits to that particular precondition; this clock proof does not turn it into a fixed24-step replacement schedule when that node is not visited. [Target consumers](native-minion-targets-source.md) and [route distance](native-minion-route-distance.md) supply the other recovered pieces.

The later [Parallel checkpoint](native-minion-parallel.md) verifies the ordered child pass and terminal abort requests under declared child execution. Complete tree composition, generic entry/reentry and actual movement/skill lifecycle still determine the visits supplied to this clock.

The subsequent [Attack_Path integration](native-minion-attack-path-gameplay.md) now supplies compiled normal Attack_Path visits to this clock in Game. It preserves completed-step/post ordering under one prepared tree step per eligible Actor decision. It does not infer native outer-period installation or other behavior/control branches from this host policy.

## Reproduction and checks

`public/reference/native-minion-behavior/bt-clock.json` retains original source code/dispatch, the gate binding, all31 row inputs, each generated adapter's bytes,46 sessions and limits. Cases include periods0/1/2/3/5/7, repeated and mixed gate calls, unsigned wrap, suppressed/forced/stale updates and declared terminal resource requests. Reproduce with `/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_minion_bt_clock.py`; repeated authoring reports zero writes.

Six new regressions and all16 focused clock/distance/target-source checks pass, as do routine smoke/TypeScript checks. The preceding full integration checkpoint remains3,072 tests and a verified Pages build at `8f1f7ab`. A new full-suite/build checkpoint is reserved for the gameplay integration; this authoring step adds no Game import, dependency or browser behavior and requires no new stateful browser run.
