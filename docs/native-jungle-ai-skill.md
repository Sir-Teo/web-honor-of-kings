# ObjAgent ready/use/completion source bindings

The exact XML Action loader2674f54 recognizes `Method` and `ResultOption`. Method parsing proceeds through2651610/2651260, splits class/method names, hashes each with3e8f68c, finds the class and method maps, clones the method and loads its arguments. This hash includes one extra byte containing the string length and does not complement the final accumulator. A guarded passive1024-byte capture of the actual table4da5238, followed by five whole original hash executions with only strlen stubbed, binds class `behaviac::ObjAgent` toA1DCE39F and these methods:

| XML method | Registered key | Exact wrapper→cell→body |
| --- | --- | --- |
| IsSkillCDReady | 67FD7259 | 3739E08→4ACF360→2D13910 |
| RealUseSkill | 135CA219 | 3739760→4ACF008→2D0E288 |
| IsUseSkillCompleted | 10BE384F | 3739480→4ACF088→2D0EF14 |

Registration372C408..440 installs the ObjAgent class-metadata object in that class map. Its receiver stays unchanged across the three registrations. The method constructors store the supplied callbacks at98; original method invocation bodies call98 and store typed results. The proof retains these constructors/invocations and Action result-policy consumption. Current method map installation/overrides remain a runtime qualification.

`nativeJungleSkillCompletedPrepared` preserves the actual predicate: a valid SkillComponent78 use handle with a valid use28 Action handle means **not completed**. Null or stale use/Action handles mean completed. It does not test elapsed milliseconds, clip end, HP, or a guessed animation state. Upstream Agent108→controller10→ActorRoot170 ownership must be admitted.

`nativeJungleSkillCdReadyPrepared` requires a valid slot handle, valid slotE0 base-context handle, present base config88 and nonzeroSlot35. The existing pinned basic-attack-cd-state proof establishes Slot35's ordinary cooldown producer. Fifty-four original ready executions vary null/stale/valid slot/base contexts, config presence and ready bytes0/1/255; nine original completion executions vary independent null/stale/valid use/Action handles. Profiling/debug false is an explicit host stub, the config getter is its original two instructions, and no target function is invoked.

RealUseSkill is now positively named and source-bound, but has no unconditional browser-cast adapter. It validates the slot/context, has an override-versus-base selection, handles input/control acceptance and submits success/failure notifications. The body returns1 after an accepted path and2 on failure. `ResultOption=BT_INVALID` on the authored tree must preserve the callback result through the native method result machinery; it is not permission to ignore rejection. Further downstream control/target/parameter gates, SkillUseContext Action-handle release and the exact native composite resume/abort rules remain unclosed.

The source MonsterControler constructor359DA04 installs vtable48AE810. Its90 thunk359E810→4B2B4A0→359E2D4 validates ActorRoot128/gen130 and calls agent80 at359E380..3A4. This identifies the caller, not the upstream controller-manager visitation frequency. Note the separate source correction: MonsterControler+2E8 points3598148→4B2B0E0→3598144 RET, not the adjacent3598154 body.

`ai-skill-methods.json` is append-only. Reproduce with `hok-reference/.venv/bin/python tools/extraction/build_native_jungle_ai_skill.py`; verify `node --test tests/native-jungle-ai-skill.test.mjs`. The two predicates support future guarded composition. They do not yet admit a full monster combat cycle or Game cadence.
