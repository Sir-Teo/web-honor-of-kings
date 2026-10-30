# PVP16 camera level-table inputs

`public/reference/native-camera/level-table-policy.json` resolves the named native level tables and all exact scene-matching common rows. It deliberately does not invent a unique selected map ID from the scene filename.

The native `pvpLevelDatabin.FindByKey` uses table4 and copies1048bytes. Its actual output type is **ResAcntBattleLevelInfo**, typedef13428; the byref parameter metadata type30401 was resolved through the registered type array to that exact metadata definition. It is not a guessed `ResPvpLevelCfg` type name. Native `levelSwitchDatabin.FindByKey` uses table422 and copies280bytes, the exact ResLevelSwitch layout.

| Named table | Source key | Records | Stride | Full bytes |
| --- | --- | --- | --- | --- |
| pvpLevel4 | 2bacdc9d1922ec69 | 68 | 1048 | 75120 |
| levelSwitch422 | d5613983e7334b2e | 35 | 280 | 10016 |

Both complete passive resident-table captures are byte-equal to the retained APK12.1.1.6 files, with their SHA256 values and capture receipts in the policy. Runtime asset state had auto-patched to `.7`, but the equality specifically proves these two resident tables still contain the retained `.6` bytes. It does not establish equality for other assets.

ResAcntBattleLevelInfo contains `stLevelCommonInfo` at rawoffset8. Its nested ResDT_LevelCommonInfo field `dwLevelSwitchID` is at rawoffset0x134. Registered offsets for all152common fields,7level fields and153switch fields match the recovered raw layouts with a uniform+8boxed-value bias. Raw TDR offsets and unboxed inline consumers do not add that bias.

The exact design string `PVP_16_Design` plus artist string `ART_Valley_01_High_Artist` match **27different map rows**. They include20011 and many other mode IDs. Their level-switch IDs are6,30,or0. Existing switch6 and30 both have:

- bFixCameraHight(raw0x3a)=0
- iCameraXOffset(raw0x3c)=0
- iCameraZOffset(raw0x40)=0
- iCameraAdditionHeight(raw0x44)=0

Switch0 is absent; the named native lookup wrapper zeroes its entire0x118byte output on a missing row. Therefore all27exact shared-scene candidates provide the same four camera inputs. A unique active map ID remains unobserved, but these camera fields do not depend on resolving that ambiguity.

CLevelContext.InitPvpData uses commonInfo.dwLevelSwitchID, stores the copied switch at context+0x800, and its CameraAdditionHeight getter reads context+0x844. The camera agent separately owns how PrepareFight uses bFixCameraHight and how the startup/rate pipeline consumes these values.

Reproduce the generated policy from retained decoded tables, layouts and passive captures:

```sh
python3 tools/reference/build_native_camera_level_tables.py --reference /Users/teodev/Developer/hok-reference
```

The table decodes use `recover_tdr_layout.py` with ResAcntBattleLevelInfo/ResDT_LevelCommonInfo and `decode_tdr_rows.py` with exact table-key overrides. Appended static-string dictionaries validate through EOF. No localized map title is guessed from an unjoined StaticStringId2. Validation is recorded in `docs/native-camera-level-table-validation.json`. No app source was edited.
