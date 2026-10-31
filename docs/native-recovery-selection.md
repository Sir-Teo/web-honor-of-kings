# Configured PVP16 Recovery selection

The PVP16 map configuration supplies Recovery90003 in extra logic slot5. This resolves the earlier ambiguity between Hero defaults and the browser's selected map profile: Hero142/166/169 each stores90000 as its default slot5, while every one of the27 exact source PVP16 scene-family map rows configures90003 for that slot. The prepared Map20011 is one of those rows. Its selected configured cooldown is60000ms, root `commonresource/Heal5v5`, and self combine90019. This is a source-profile choice, not a read of an installed native SkillSlot.

[recovery-selection.json](../public/reference/native-combat/recovery-selection.json) retains each full1048-byte row, row index/offset/SHA, the two exact scene-name joins, all extra-skill fields used here, and the existing source-table/registered-offset proofs. Native named table4's entire retained resident capture equals packaged source `2bacdc9d1922ec69` as recorded by the existing [level-table policy](../public/reference/native-camera/level-table-policy.json); the new generator reads that proof's actual source key and checks the complete source/resident bytes again.

`ResAcntBattleLevelInfo.stLevelGamePlayInfo` is raw row offset688 (registered boxed offset696). The registered73-entry `ResDT_LevelGamePlayInfo` field-offset capture validates every reconstructed nested field with the same+8 boxed bias. Selected nested raw offsets are:

| Field | Raw nested offset | Value for every selected PVP16 row |
| --- | --- | --- |
|`bExtraSkillLogicSlot`|5|5|
|`iExtraSkillId`|144|90003|
|`bExtraSkill2LogicSlot`|168|7|
|`iExtraSkill2Id`|148|90005|

The row bytes at688+5 and688+144 therefore independently preserve slot5 and90003. The same rows configure Recall90005 in slot7. A separately retained map20002 control configures90000; the new helper rejects that map instead of treating90003 as universal. The [Recovery graph](native-recovery-source.md) owns the two skill rows and their30000/60000 cooldown inputs.

`nativeRecoverySelectionForPvp16Prepared` requires an admitted listed map, unchanged extra fields and no slot override/remap. Its generated `NATIVE_RECOVERY_SELECTION_PROFILE` includes the source proof SHA and all27 map IDs. Complete native extra-slot installation, server/customization/remap callbacks, cooldown execution/haste/reset and active runtime selection remain unclosed. No behavior is inferred from the names Heal1/Heal5v5 alone.

The only direct90003 constant found in the bounded GameCore executable search occurs in `RuleTactics::Prepare` at44681f0 (constant construction4468598/44685ac). It classifies an already received main-hero skill and records its usability, rather than selecting/replacing90000. The new configured-map conclusion rests on the authenticated table fields, not that unrelated downstream classification. Global enum489 (`RECOVERSKILL_LEVELID`) points to a training-level value2002 and is not used as a map-selection proof here.

Reproduce with `python3 tools/extraction/build_native_recovery_selection.py`; run `node --test tests/native-recovery-selection.test.mjs`. Both tests pass, covering all retained row hashes/raw fields, prepared Map20011 selection, the distinct90000 control and rejection of unresolved providers.
