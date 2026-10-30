# Jungle spawn passive: source identity

The new [source addendum](../public/reference/native-jungle-config/passive-table126-source-join.json) closes the historical table-identity and field-position caveats for configured passive50028. It does not establish that a particular live monster owns or executes that passive.

The named `Scripts.Base.dll` method `skillPassiveDatabin.FindByKey`, metadata method167552 at IL RVA`53f97f8`, selects native table126 and copies184bytes. Fresh guarded passive reads select the public fallback table with stride184 and ID126. All441,820bytes match the retained package resource`cc02015efe411ace` at both endpoints, through seven reads of at most65,536bytes. The table contains1,657rows. The observed public wrapper has no override; a mode-specific lookup override remains a separate condition.

The actual installed IL registration callback and registration cells bind metadata type13302 to24registered field offsets. Metadata includes a leading static constant, `astPassiveConditon_length`, which must be excluded when comparing serialized instance positions. All23instance offsets equal their serialized positions plus8. The final field, `dwTogetherUpdateGroupID`, is observed at registered offset188. Native type pointers were not followed; this proves positions, not every enum or consumer interpretation.

Row50028 is unique at row261/offset48176. Its event type is1, its seven parameters are`[0,1,0,0,0,0,0]`, its conditions are empty and its sharing group is0. Immediate execution byteA4 is1; exposing byteA5 is independently0. The row’s StaticStringId resolves through dictionary offset327860 to`Prefab_Characters/Prefab_Hero/commonresource/R0`.

The previous [born-program graph](native-jungle-born-programs.md) remains unchanged with its historical candidate wording. This addendum resolves that specific source association. Actual monster installation, mode-specific overrides, action startup/rate, buff dispatch, target/collision gates and removal remain separate consumers. The capture stayed paused and used no target calls, hooks, writes or UI gestures.

Reproduce with `python3 tools/reference/build_native_jungle_passive_table126.py`; run `node --test tests/native-jungle-passive-table126.test.mjs`. Public receipts include every captured byte range, paired endpoint, maps, summary and PT_LOAD addendum. The generated source profile carries the proof digest and explicitly leaves current monster installation unadmitted.
