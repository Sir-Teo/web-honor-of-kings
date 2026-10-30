# Native minion reward evidence

`minion-economy-profile.json` retains the 31 selected monster rows, exact gold/experience getter inputs, and all 241 timed reward coefficients. Its generated source module deliberately calls these **getter inputs**, not final awards.

The native monster builder copies raw `wStartingGoldCoinInBattle` at `0x42` to ActorStaticData `0x84`, `iSoulExp` at `0xe4` to `0x80`, and gold range at `0x103` to `0x88`. IncomeRuleLogicUnit ordinary getters `0x26b08f4` and `0x26b011c` consume those fields. Actor types 0 and 4 take separate policies; invalid actors and unknown kinds return zero.

Both rewards use ActorStaticData `0x98` / `dwDynamicPropertyCfg` (516 or 576), rather than assuming the separate `dwRewardDynamicPropertyCfg` field controls this path. EXP uses dynamic row `0x28`; gold uses unsigned16 coefficient `0x3c`. The helpers multiply into low32 bits before signed division by 10000. All selected gold ranges and reward-config IDs are zero. A second gold helper uses a fixed +6 only for positive range; these 31 rows therefore avoid that difference and RNG.

The established growth policy supplies strict-preceding millisecond row selection, with first-row clamping and optional actor-specific ID remapping. No selected remapping state is observed. A buff reduction wrapper `0x26afc00` additionally applies a sum capped at10000 from buff type0x79; its semantic label and selected actor state remain unknown.

The allocation reference separately retains all214 `ResIncomeAllocRule` rows from named native table159, plus source identity for assist table160. Whole retained source and resident table bytes match. All relevant registered offsets agree with the nested layouts. Native initialization filters `dwSoulID` using an incoming value, then indexes target and income type. Selecting the actual PVP16 `expAllocID` remains open; choosing soul1 just because it exists would not establish the mode.

Shipped metadata defines member types RANGE=2, LAST_KILL=3, ASSIST=4 and further equipment/hunter variants; divide types EQUAL=1, COPY=2, NONREDUCE_COPY=3, CONTRIBUTION=4. These enum names are exact source defaults, not a replacement for recipient code. The recipient dispatcher walks up to five rule members and passes `wMemberChooseType` to another policy. The share calculator uses recipient count, `IncomeChangeRate[min(count,5)-1]`, `wDivideType`, and `iIncomeRate`; divide type1 divides an intermediate amount by count, and type3 forces a10000 change rate. Final recipient eligibility, selected member policy execution, kill bonus, remaining modifiers and award setter are not yet closed. None of the exported raw amounts should replace a final payout without an explicit browser policy.

Reproduce with `python3 tools/reference/build_native_minion_economy_profile.py` and `python3 tools/reference/build_native_income_allocation_reference.py`. The generators validate table equality, source IDs, registered offsets and retained passive-code receipts. Source stays bound to official APK12.1.1.6; the running app auto-patched other assets to12.1.1.7 before its legal gate. No battle payout was observed or invoked.

## PVP16 source configuration and remaining selection gap

`minion-economy-level-policy.json` now retains every exact matching named table4 row. All27 agree on `stLevelGamePlayInfo.dwSoulAllocID=4`. The raw gameplay-field offset0x3c and every field in that nested type are validated against registered field offsets, and table4 remains wholly equal to retained source bytes. This does not require selecting one map ID from shared scene names.

The corresponding soldier source rows are EXP402 and gold419. Both contain RANGE and LAST_KILL members plus distinct equipment/hunter members; all are preserved. EXP402 has a10000 range rate with EQUAL division and2000 LAST_KILL COPY rate. Gold419 has a10000 RANGE COPY rate and5000 LAST_KILL COPY rate, with recipient-count change rates10000/8000/5500/4300/3700. These are source rule fields, not a completed final payout formula.

The exact recipient dispatcher jump table now binds RANGE2 to native0x2df16bc and LAST_KILL3 to0x2df1c9c. Both call shared eligibility0x40cd2cc: candidate component state at ActorRoot+0x158/+0x50 differing from1 permits the candidate; otherwise explicit override or the selected rule's `bDeadAddIncome` is required. The state enum and additional equipment/hunter/range predicates remain separately qualified.

Managed LevelConfigMgr.Load0x5db6644 first calls LoadLevelConfig0x5db9244. Source literals establish `{0}.lv`, `Level/{0}.lv` and `SkillViewer/Level/{0}.lv` paths in its branches. Failure takes SetupWithoutConfigFile0x5db8f5c. The retained design DOM has no GamePlaySetting block; a literal XMLsetting scan of retained volume0 yielded no match. The APK's1000-byte generic `assets/LevelTemplate/Level.lv` names MainLevel and omits expAllocID; it is not evidence for selected PVP16 settings.

Native initializer0x2b2bf6c filters allocation rows by incomingw2. Its facade0x2ce1188 forwards the argument, and a bounded static caller0x337f5a0 reads it from an evaluated variable. The selected Blueprint/LogicNode program supplying that variable is not yet identified. Therefore no automatic copy from raw table4 dwSoulAllocID4 to native GamePlaySetting.expAllocID+8 is asserted, and no active battle allocation group was observed. Source-matching rule4 is available for an explicit browser policy; it is not silently declared the observed native selection.

Reproduce this extension with `python3 tools/reference/build_native_minion_economy_level_policy.py`.

Additional recipient code is now retained independently of mode selection. RANGE's enumeration helper0x2df4284 checks valid handles, excludes the initially considered killer to avoid a duplicate, compares candidate camp to killer camp, evaluates distance, validates redirected owner handles for actor type4, rejects duplicates, applies the common state eligibility and additional virtual/equipment predicates. Thus “nearby” alone does not establish eligibility.

Its radius predicate slot0x4bda200→0x40cd4c0 treats radius0 as unrestricted. For nonzero radius it compares signed64 `dx²+dz² < radius²`, excluding exact equality. In the same-coordinate branch it reads signed positions at0/+8; a differing-coordinate branch calls a conversion helper. Rule402/419 raw radius10000 is exact, but the full position/coordinate conversion remains separately qualified before labeling it a world distance.
