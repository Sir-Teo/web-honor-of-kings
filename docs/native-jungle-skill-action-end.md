# Ordinary skill root Action end

The source factory37286C4 chooses ordinary SGSkill::Skill when skill-row60 is not1. The exact factory/placement/constructor chain ends2D2CC0C, which installs vtable473C798; descriptor2D2B490 names `SGSkill::Skill`, sizeB8. ItsA0 start method resolves2D2C184→4AD0780→2D2BC58, calls the common action start and installs the skill object/member pair in Action60.

The original ELF's readable RW segment contains pair49F8A40=`(F8,1)`. Fresh guarded GL capture independently matches all16 bytes. This is not an absolute callback address: original functor invocation3ADADCC uses second-word bit0 as virtual flag, this adjustment secondASR1, and first-word vtable byte offset. Thus the exact ordinary SkillF8 path is2D2C468→4AD07B0→2D2C1E0. It is distinct from neighboring functions.

The end callback removes its membership immediately or defers removal during Action60 dispatch. After owner notifications, it tests the current Skill28 Action handle. It clears28 and generation30 only when that current handle is valid and its pointer and generation match the ended callback argument. A callback for an older action cannot clear a replacement. A null/stale current handle is left unchanged; the independently bound IsUseSkillCompleted predicate already treats that handle as completed.

`nativeJungleSkillActionEndPrepared` models this final check. Its input must reflect the state **after** notifications; callback reentry cannot be assumed absent from native source. Sixty-four host fixtures execute the original member-invocation/thunk, whole end callback and original handle setter. Membership operations/profiling are count-only stubs, and Skill48 is prepared null to bypass owner notifications. The proof therefore does not simulate notification side effects or establish their absence during an actual cast.

Shared ActionStop/end-crossing source is pinned through the unchanged repeat-completion proof. The root's declared1500ms is not an AI repeat timer: Jaguar's cache event1100 can independently process command caches, controls can abort/replace actions, and source manager phase order matters. This helper closes the ordinary normal-end handle transition, without admitting those other branches or observed native execution.

Proof `ai-action-end.json`; reproduce `hok-reference/.venv/bin/python tools/extraction/build_native_jungle_skill_action_end.py`. Verify `node --test tests/native-jungle-skill-action-end.test.mjs`.
