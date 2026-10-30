# Native battle HUD layout reference

This reference reads only the official Android **12.1.1.6 APK** retained outside the repository (SHA-256 `1704febca36a0540b23780a7cf76bba5af9fff37f846444b4f8b55be11387e6f`). It recovers serialized Unity UI defaults and packaged layout presets. No active gameplay layout, selected user preset, language, safe-area adjustment, or current skill-icon assignment was observed. The emulator remains behind the legal gate; its automatic asset patch to `.7` is not merged into this `.6` export.

- [Compact controls](../public/reference/native-hud-layout/controls.json): 42 priority control records, raw RectTransforms, qualified reference bounds, immediate visual associations, root form settings.
- [Detailed source graph](../public/reference/native-hud-layout/layout.json): seven form identities, enum definitions and exact `m_formWidgets` bindings, 477 selected controls/visuals/ancestors, four packaged profile data graphs, 311 image bindings, source identities and hashes.
- [Texture manifest](../public/assets/native/hud-layout/manifest.json): nine full PNG textures. The 2048×1024 `012_Battle_GroupCommon_Atlas_LOD3` is the actual atlas linked by selected native image descriptors. No arbitrary atlas regions were cropped.
- [Validation receipt](native-hud-layout-validation.json): 20 serialized file hashes, nine PNG hashes and nine texture stream hashes checked; all references/ancestor identities and finite derived coordinates checked; zero extraction errors.

## Form and profile identity

The font investigation included state-view overlays as well as the actual battle form. The controls are **separate forms**, not children of the state-view form. Form names below come from their root GameObjects; widget meanings join shipped metadata enum values to `CUIFormScript.m_formWidgets[index]`, then resolve actual GameObject PPtrs.

| Root form | Serialized file key | CUI reference resolution | CanvasScaler match width/height |
|---|---|---|---|
| Form_Battle | `148ebd4a86362259` | 1136×640 | 1 (height) |
| Form_Battle_Part_SkillBtn | `5c550cc28ebb5789` | 1136×640 | 1 (height) |
| Form_Battle_Part_Joystick | `5a146d1fc8e2d7ef` | 1136×640 | 0 (width) |
| Form_Battle_Part_Joystick_Right | `1100e236e30dff17` | 1136×640 | 0 (width) |
| Form_Battle_Part_CameraMove | `5747eace65571e1f` | 1136×640 | 0 (width) |
| Form_BattleStateView_Normal | `e3b66349d1c7aa1b` | 1280×720 | 0 (width) |
| Form_BattleStateView_Foreordination | `8c186b2a5e784990` | 1280×720 | 0 (width) |

The float CanvasScaler reference dimensions have small serialization residuals (for example 1136.0009765625×640.0009765625); exact values are retained separately from the CUI reference dimensions. `m_UiScaleMode=1`, `m_ScreenMatchMode=0` and every other root CanvasScaler/CUIForm field are exported without assuming that CUI runtime initialization leaves them unchanged. Root `CUISpecialLangStatus` includes Normal/Arabic alternatives; its stored currentIndex is a serialized default, not evidence of the active global locale.

`CustomLayoutSetting_Global` explicitly registers ten form paths, including `UGUI/SystemRes/012_Battle/Form/Form_Battle.prefab`, `UGUI/SystemRes/012_Battle/Part/Form_Battle_Part_SkillBtn.prefab`, and the joystick part path. The loaded native form at runtime is unknown. The export selects these forms by the shipped path registration plus their actual serialized root/widget structures.

The packaged TextAsset payloads are NRBF data graphs, not JSON. The bounded read-only [parser](../tools/extraction/decode_nrbf_layout.py) follows the Microsoft [MS-NRBF record framing](https://learn.microsoft.com/en-us/openspecs/windows_protocols/ms-nrbf/954a0657-b901-4813-9398-4ec732fe8b32) and [typed class record structure](https://learn.microsoft.com/en-us/openspecs/windows_protocols/ms-nrbf/847b0b6a-86af-4203-8ed0-f84345f845b9). It executes no CLR constructors or type loads. Four graphs consumed their complete payloads with all object references resolved; malformed truncation, absent MessageEnd and trailing bytes were rejected.

| TextAsset | File key | Payload SHA-256 | Contents |
|---|---|---|---|
| CustomLayoutSetting_Global | `24770a5936ed7ced` | `c8080a284c21f249ce1ca6017b026d9648f04f0da0236b1ebcdc402ca92a704d` | 10 form settings, 46 node settings |
| CustomLayoutSystemPreset | `ac5740f4bedcead4` | `88765fa3fdded5d9f21beee8f0daddb4a510885c470c68f6a23737be181015b3` | preset0, 10 forms, 46 node values |
| CustomLayoutCustomPreset11 | `de23467ccc25b1bf` | `2e6fcdedb1253e5eeb0fb1b74736df8640da103dac25728f0e48d62278090f53` | preset11, 46 node values |
| CustomLayoutCustomPreset10 | `8527134eb7120cdd` | `77c5e34f89db91ce1d9169371052ff47a42f2fa10b1f4c71c3810c9771d8df38` | preset10, 46 node values |

All preset screenWidth/screenHeight fields serialize zero. Preset11 mostly agrees with preset0 in XY, with small float/Z-scale differences. Preset10 contains substantial alternative positions and scales. No preset is asserted active. Setting strings are joined to **actual unique node names within the registered form**; missing form targets remain empty lists. There are no invented joins for unexported forms.

The metadata definitions establish `eCustomLayoutSkillCondition`: All0, ThreeSkills1, FourSkills2; and `eCustomLayoutEquipCondition`: All0, LeftHand1, RightHand2. Exact enum field IDs/default-data offsets/encoded bytes are retained. These are native enum names, not interpretations based on button ordering.

## Geometry and controls

Every selected node retains anchorMin/Max, anchoredPosition, sizeDelta, pivot, localScale, localRotation, GameObject active state through its ancestor chain, and source IDs. These are actual RectTransforms. Particle/3D children are not silently interpreted as UI rectangles.

**Root canvases serialize zero dimensions and zero scale.** Consequently `referenceBounds` are explicitly derived reference geometry: replace the root with `[0,0,CUIReferenceWidth,CUIReferenceHeight]` and unit XY scale, compose descendant anchors, pivots, scales and planar rotations, and report corners/bounds in bottom-left logical coordinates. This is a reproducible initialization assumption, not a claim of active screen pixels. The exporter rejects non-planar rotation from this derivation. It does not apply a preset, RTL mirroring, dynamic drag position, safe-area policy, or runtime CUI adaptation. Raw ancestor transforms are retained to allow a different initialization model.

Selected native anchored positions are parent-relative, **not automatically form-relative**:

| Native control | Widget binding | Authored anchored XY | Authored size | Authored XY scale |
|---|---|---|---|---|
| AtkBtn | Button_Slot_0 (0) | −83.5,94 | 266.7×262.5 | .95 |
| SkillBtn1 | Button_Slot_1 (7) | −272,79 | 115×130 | 1 |
| SkillBtn2 | Button_Slot_2 (8) | −203,198 | 124.7×130 | 1 |
| SkillBtn3 | Button_Slot_3 (9) | −84,267 | 133×99.6 | 1 |
| SkillBtn4 | Button_Slot_4 (10) | −84,267 | 133×99.2 | 1 |
| SkillBtn5 | Button_Slot_5 (11) | −460,67 | 95×88 | .9 |
| SkillBtn6 | Button_Slot_6 (12) | −371.5,67 | 95×88 | .9 |
| SkillBtn7 | Button_Slot_7 (13) | −545,67 | 95×88 | .9 |
| LastHitBtn | widget3 | −178.3,61 | 65×65 | 1 |
| AttackOrganBtn | widget5 | −31,188 | 65×65 | 1 |

The `AtkSkill` ancestor adds (−17,−1) in the canonical reference geometry. Thus SkillBtn1 canonical center is (847,78), not simply (1136−272,79). Both Slot3/Slot4 objects serialize active; hero/runtime conditions determine the operational three/four-skill presentation. Preset0 positions `Skill3Pos1/Skill3Pos2/Skill3Pos4` at (−272,79), (−203,198), (−84,267); the actual source name is **Skill3Pos4**. FourSkills positions are (−269.7,79), (−246.5,176.3), (−164.2,250.3), (−60,267), with .85 XY scale. These marker positions are not silently applied to live SkillBtn nodes.

Preset0 AtkBtn X is **−82**, differing from authored −83.5; both are exported. AtkBtn's large input rectangle extends outside the canonical viewport, whereas its `Present` visual child is 132×132, anchored (4.300037,0) inside the input object. Skill-button roots also have NULL sprites; visible frames, cooldown layers, skill levels and icons live on separate child nodes. Input bounds must not be used as circle-art bounds.

The three utility objects share placeholder `lblName=回城`, while icon PPtrs are empty/dynamic. These prefab labels alone leave utility meanings unassigned; the later native-array/localization investigation below proves default slot5 Recovery and slot7 Recall, while slot6 is statically labeled Smite. The original geometry export retains generic slots rather than guessing from visual order. `CoreDef.SkillSlotType` names and numeric values are retained, including the counterintuitive `SLOT_SKILL_4=5` and `SLOT_SKILL_5=6` labels.

`Form_Battle` supplies `Mini` (203×203, top-left), its separate inactive `Minimap3DUIAnchor`, clock `PVPTopRightPanel/ScoreBoardTime/TxtTime`, team LeftScore/RightScore and K/D/A counters. Canonical Mini bounds are (0,437,203,203); clock bounds (831,621,40,10). Text localization/font-size overrides remain explicit. The native map camera itself is not recovered from the rectangle.

Joystick `Joystick` is a large anchored hit region; `Axis` is a separate 240×240 visual at its own .3/.3 anchors and (0,5) anchored offset. `CUIJoystickScript` serializes cursorDisplayMaxRadius80, cursorRespondMinRadius0, screenPositionOffsetMax(600,600), axisChangedEvent1104 and axisDownEvent3602. The exported data also retains mirror/fade fields. This does not establish fixed versus floating runtime joystick behavior. The right-hand joystick is a separate source alternative.

## Image association and provenance limits

There are 311 image-capable components in the selected graph: eight have non-NULL native Sprite PPtrs; 254 have nonempty `uilodComp.sourceImagePath`; 252 have at least one source-backed Sprite candidate, covering 80 unique Sprite objects. A NULL sprite is preserved as NULL. Unresolved/dynamic images are not extraction errors and are not filled using guessed assets.

Direct PPtrs are distinguished from a **serialized LOD3 atlas basename + exact Sprite name** match. Named matches use the native component's own `lod3Path` and `lod3Name`, require the matching Texture2D and Sprite to coexist in the serialized file, and retain that authority string. The full VFS resource-path resolver has not been independently validated, so such matches are not mislabeled direct PPtr bindings. Every selected candidate then follows the actual `Sprite.m_RD.texture` PPtr to its Texture2D, exact stream path/key/extent and PNG hash. Native rect/pivot/border/renderDataKey/settingsRaw fields are preserved. Packed mesh rendering, nine-slice, material/shader effects and LOD selection are not reconstructed by this export.

The main atlas stream `baf0ec2c681f72ff` was missing from the early volume reconstruction and is read from `volume-0-current`, the corrected reconstruction of the same retained APK DB. Its SHA-256 is `7cc8984fe52119f63937bbd8ddaacf44122c098953fb52611b926248b17a9d99`. All nine exported streams match that corrected manifest. Both DB hashes were independently rechecked directly from the retained APK members: `0.db=8d1471ac246e6cc2cb4bb7af9ef0edfd20eba077eeddeda49eb8372a852f6470`, `0_0.db=7a57171bb36c6b4a4e6de62632409cc17c7ee173960ae67d5279a20c3a921f9d`.

## Reproduction

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/export_native_hud_layout.py \
  --volume /Users/teodev/Developer/hok-reference/volume-0 \
  --stream-volume /Users/teodev/Developer/hok-reference/volume-0-current \
  --metadata /Users/teodev/Developer/hok-reference/recovered/global-metadata-o0.dat
```

The exporter loads only selected serialized files through the SQLite catalog and packaged type-tree adapter. It does not load the 1.4 GB object inventory, access the native process, install dependencies, interact with the legal gate, or edit application source.

## Recovered runtime scaling and joystick fallback

The initial export above preserves authored data. Subsequent native-code investigation recovered a material runtime override: **`CUIFormScript.MatchScreen` (RVA `0x43ab734`) replaces the authored CanvasScaler match choice**. [Runtime-policy evidence](../public/reference/native-hud-layout/runtime-policy.json) retains bounded instructions, resolved pointer calls and exact passive registered-field-offset receipts for CUIFormScript, CUIJoystickScript and CanvasScaler.

The fallback sets CanvasScaler.referenceResolution from CUIFormScript.m_referenceResolution (the setter's `0xc1db778: stp s0,s1,[x0,#0x28]` is checked). It computes widthRatio=screenWidth/referenceWidth and heightRatio=screenHeight/referenceHeight. For `m_fullScreenBG=0`, it selects their **minimum** (fit); nonzero selects their **maximum** (fill). It writes ScreenMatchMode0 and MatchWidthOrHeight0 for width or1 for height, stores the selected ratio and toggles CanvasScaler.enabled false/true through RefreshCanvasScaler. All seven selected battle forms serialize fullScreenBG0. CanvasScaler's registered offsets independently establish referenceResolution+0x28, screenMatchMode+0x30 and matchWidthOrHeight+0x34; the CUIForm fullScreenBG field is +0x40.

The generated [browser solver](../src/native-hud-layout.ts) now defaults to this shipped fit/fill policy. `scaling:'authored'` retains the earlier authored CanvasScaler match behavior for comparison; explicit logicalExtent/scalerReference options remain. `solveHudScale` exposes both branches for verification. All 50 selected control paths reproduce their original canonical reference corners, and tests cover wide, square and portrait viewports, fit/fill containment, source hashes and authored-versus-runtime joystick scaling. The generator is [build_native_hud_layout.py](../tools/reference/build_native_hud_layout.py).

This improves the **policy inference**, while actual root mounting and live gameplay canvas state remain unobserved. Each method can branch through TsHotfixCommon before its fallback. Native code/metadata bytes match retained APK.6; the passive field-offset reads occurred in the same PID3236 lifetime after the known asset auto-patch to.7. Runtime asset state and active hotfix/profile selection are not silently attributed to `.6`.

Joystick registered offsets identify m_joystickType+0x68, offsetMin+0x78, offsetMax+0x80, axisTransform+0xd0, originalScreenPosition+0x110, current+0x118, target+0x120, and cachedAnchoredPosition+0x148. The field's **exact** registered type index109219 points to metadata type36360 `enJoystickType`, whose constants are Normal0, FixDisplayPosition1 and FixAll2; the selected prefab serializes Normal0.

`CacheAxisTransformData` reads the actual axis anchoredPosition/anchorMin/anchorMax and camera-projected world position. `ResetAxis` restores that cached anchored position, resets the cursor, recomputes its original screen position using the form camera, and copies it to current/target positions. `DownAxis` resets first, then:

- Normal0 clamps touch XY using GetAdjustedAxisScreenPosition, updates current XY and moves the visual axis through form-camera ScreenToWorldPoint.
- FixDisplayPosition1 updates the adjusted current XY while preserving the visual axis position.
- FixAll2 retains the reset axis position.

The clamp uses originalScreenPosition + formToScreen(offsetMin/Max), independently for X/Y. Those bounds can be changed by runtime settings. `UpdateAxisPosition` moves current toward target by one-third of the difference while squared distance exceeds1, otherwise snaps, then updates the world transform through the camera. The authored offset fields are (0,0)/(600,600), and active configuration is unknown. A fixed browser joystick should not be described as a measured active native Normal0 joystick.

## Utility slots and exact localization-key hash

[Utility bindings](../public/reference/native-hud-layout/utility-bindings.json) joins the actual initialized `CSkillButtonCustom.s_skillName` array, its default UI-slot map, shipped code and retained English text table. Passive class proof uses Il2CppClass.byval_arg+0x20: its data pointer lands exactly on metadata type37995, with zero 88-byte-record remainder. Registered field offsets independently identify s_skillName+8 and s_defaultUISlotMapToSkillSlot+16. The default map is `[0,1,2,4,3,5,6,7,8,9,10,11,12,13,14,15]`; the UI-slot map may instead use valid per-hero server customization.

`CTextManager.GetText` trims the key, then calls `StringExtension.JavaHashCodeUInt64` at RVA `0x7b564e0`. Its loop uses each UTF-16 code unit: `h=(31*h+codeUnit) mod 2^64`, starting at zero, with no case folding. Exact joins to APK English table `3cd364534e742e9d` are:

| Native UI slot | Actual s_skillName key | Native English customization label | Exact hash |
|---|---|---|---|
| 5 → SkillBtn5 | SkillButtonCustom_Tips15 | **Recovery** | `0x3dbf7633cfccb807` |
| 6 → SkillBtn6 | SkillButtonCustom_Tips17 | **Smite** | `0x3dbf7633cfccb809` |
| 7 → SkillBtn7 | SkillButtonCustom_Tips14 | **Recall** | `0x3dbf7633cfccb806` |

This replaces the earlier unknown labels for slots5/7 with evidence. Slot6's static customization label is **Smite**, not universally Flash. Flash is a genuine packaged skill80115 and is recommended by hero142/169 configurations; hero166 recommends80108. The exact active selectedFlash80115→slot6 initialization assignment has not been recovered. Browser selection of Flash in slot6 remains an explicit reconstruction choice. Native hero142/166/169 configuration also independently stores Recovery90000 at astSkill[5]. Mode-specific Recovery90003 and Recall90005 rows are retained as separate source rows, without assuming they are the effective live skills.

Reproduce the utility join without any runtime calls:

```sh
python3 tools/extraction/build_hud_utility_evidence.py \
  --reference /Users/teodev/Developer/hok-reference
```

This reads retained passive snapshots and bounded code exports. It verifies static field offsets, class/metadata identity, array contents, UTF-16 strings, exact English hashes, native form widget bindings and selected localized TDR records. No application gameplay/input code was changed by the source investigation; the separately authorized solver adjustment is restricted to its generator/module/tests.

## Exact common-skill icons

The new [utility-icon manifest](../public/assets/native/utility-icons/manifest.json) resolves the actual packaged resources for Recovery90000/90003, Recall90005 and Flash80115. [Reproduction tool](../tools/extraction/export_native_utility_icons.py) follows source identity at every step; [validation](native-utility-icons-validation.json) checks six serialized files, three texture streams and three PNGs.

Native `CSkillButtonManager.ChangeSkillButtonIcon` calls `CUIStaticVarsHelper.get_s_Sprite_Dynamic_Skill_Dir` at `0x62d55fc`/`0x62d57a4`, concatenates the passed icon string, and uses GetTexture2DFromPrefab or ImageExtension.SetSprite. The getter at RVA `0x5a11984` references encoded metadata-usage slot `0xf2db0e8`; its retained value `0xa001aa63` resolves string-literal index54577 to **`UGUI/SystemRes/902_HeroSkillIcon/Sprite/Skill/`**. This is a native literal association, not an invented icon directory.

The TDR skill rows provide `strIdIconPath` values HEAL1, 900050 and flash. Using the source-observed HOK/Common UI scope, the full 64-bit registry hashes match these exact resource paths **without `.prefab` appended**:

| Skill/source icon key | Full registry path suffix after HOK/Common/ | Full registry key | GameObject source |
|---|---|---|---|
| Recovery90000/90003 → HEAL1 | UGUI/SystemRes/902_HeroSkillIcon/Sprite/Skill/HEAL1 | `73ae7d0f4163a790` | `938473a1e1d9f090:2821018604210634619` |
| Recall90005 → 900050 | UGUI/SystemRes/902_HeroSkillIcon/Sprite/Skill/900050 | `ee0d13871cee38b7` | `b907a5c24be2c609:-1297859053022729054` |
| Flash80115 → flash | UGUI/SystemRes/902_HeroSkillIcon/Sprite/Skill/flash | `b27acb0ea0ddf3bf` | `30052bc9225d775e:-5087747123146897619` |

Each registry value identifies an actual GameObject. Its exact component PPtrs identify one SpriteRenderer, whose non-NULL Sprite PPtr identifies the Sprite, then the Sprite's actual texture PPtr identifies the Texture2D and exact stream extent. All three textureRects cover their full 128×128 textures with no separate alpha texture, packed rotation or renderer flip. The [Recovery](../public/assets/native/utility-icons/HEAL1.png), [Recall](../public/assets/native/utility-icons/900050.png) and [Flash](../public/assets/native/utility-icons/flash.png) PNGs were visually inspected. They are full linked texture exports; no atlas region was guessed or cropped. Native materials/rendering effects remain separate. Active area/locale overrides or selected gameplay resource instances were not loaded or invoked.

## Pointer release fallback

Additional bounded native evidence in runtime-policy.json establishes the constructor's default strategy: `CUIJoystickScript..ctor` at `0x43db780` invokes the registered `NormalJoystickStrategy..ctor` through pointer slot `0xe93ea60→0x44296dc`, then stores it to strategy+0x70 at `0x43db7fc`. Runtime ChangeStrategy/settings/hotfix selection remains unknown.

`CUIJoystickScript.OnPointerUp` first calls its base input handler, then dispatches `IJoystickStrategy.OnPointerUp` (interface slot3). The metadata interface declarations are retained with method indices/slots. In NormalJoystickStrategy.OnPointerUp, a main-pointer release with no available replacement touch calls **IJoystickUIHandler.ResetAxis** (slot3, call `0x442862c`), then **DispatchOnAxisReleasedEvent** (slot5, `0x44286b4`), with an optional clicked-event dispatch afterward. The previously recovered ResetAxis restores cached authored anchored position and clears/re-centers cursor/current/target state. An available extra touch transfers control and calls MoveAxis instead, so release of one finger is not universally equivalent to resetting the joystick. No native input was generated to obtain this evidence.

## Pure floating joystick math

[joystick-math.json](../public/reference/native-hud-layout/joystick-math.json) extends the release evidence with 17 bounded native method exports and 159 registered fields across CUIJoystickScript, CUIFormScript and PointerEventData. The pure [native-joystick.ts helper](../src/native-joystick.ts) implements the recovered mode0 math and projection callbacks; it adds no game listeners, pointer ownership, safe-area policy or touch-handoff implementation. [Tests](../tests/native-joystick.test.mjs) cover clamped floating placement, independent cursor/direction units, optional follow, release reset state, native vector equality and camera/browser coordinate conversion.

The source input is the actual `PointerEventData.position` field: registered field381687 is +0xe8; pointerId381686 is +0xe4. NormalJoystickStrategy.OnPointerDown reads the screen point directly and dispatches DownAxis through IJoystickUIHandler slot1 at `0x4427f04`. It does not first use PointerEventData.pressEventCamera or RectTransformUtility to convert to a local rectangle. Unity's [PointerEventData position documentation](https://docs.unity.cn/2019.1/Documentation/ScriptReference/EventSystems.PointerEventData-position.html) specifies a bottom-left screen-pixel origin; this historical official API documentation supports the coordinate convention, while this build's field offsets and dispatches come from its own metadata/native bytes.

Let `O` be the cached original axis screen point, `C` current point, `P` pointer position, `s` the matched form-to-screen ratio, `L/U` offsetMin/Max in logical units and `R` cursorDisplayMaxRadius. The source formulas are:

```text
adjust(P) = per-axis clamp(P, O+s*L, O+s*U)
DownAxis(mode0): ResetAxis(); C=adjust(P)
                if dragFollow: target=C
                move axis visual via form camera; cursor remains reset
MoveAxis: D=P-C                      // screen pixels
          d=length(D)/s              // form logical units
          cursor=D/s
          if d>R: cursor=normalize(cursor)*R
          GetAxis stores D, independently of cursor's R clamp
```

The native response dead-zone branch is separate: if `(enableRespondMinRadius || previousAxis approximately zero)` and `d<respondMinRadius`, it updates axis to zero. Otherwise it updates raw `D` only when `d>float(0x3a83126f)` (approximately0.001). Vector equality uses squared distance `<float(0x2edbe6fe)` (approximately1e-10), so tiny existing axis values can be retained rather than forcibly replaced. GetAxis returns the stored raw screen delta without normalization. Gameplay direction/speed normalization belongs to the downstream consumer and is not invented in this helper.

With Normal0 and dragFollow enabled, movement beyond `R` changes the target to `adjust(C+P-actualProjectedCursorScreen)`. The helper requires the actual cursor transform projection as a callback. It does not assume an unscaled parent, safe-area offset or camera. CustomUpdate calls the follow step **only** for mode0+dragFollow: return immediately if current/target are approximately equal; otherwise advance by one-third of their difference when squared distance exceeds1, or snap when it does not. This is per update call, not a recovered elapsed-time smoothing rate.

Form conversion is directly proved by CUIFormScript instructions: ChangeScreenValueToForm divides by registered `m_matchedFormToScreenRatio+0x17c`, and ChangeFormValueToScreen multiplies by it. CUIFormScript.GetCamera returns NULL for Canvas.renderMode0; the native icall strings at `0x1523ceb` and `0x1550b66` identify `UnityEngine.Canvas::get_renderMode()` and `get_worldCamera()`. CUIUtility's NULL-camera branches keep XY unchanged. With a camera, WorldToScreenPoint projects the full existing world position; ScreenToWorldPoint projects `(screenX,screenY,0)`, takes the projected XY, and retains the original axis world Z. The helper preserves that distinction through callbacks.

The browser `clientToNativeScreen` helper explicitly maps a measured UI surface rectangle to the chosen screen-coordinate extent and flips Y. It is an adapter, not evidence of native device-pixel-ratio or safe-area policy. The original rest point must come from cached source geometry/current viewport and the actual form camera. Primary-pointer release with no replacement touch restores the cached axis and cursor through ResetAxis; selecting which pointer may call that reset remains the integration's responsibility.

The prefab supplies Normal0, offsets(0,0)/(600,600), displayRadius80 and responseRadius0. The constructor sets enableRespondMinRadius true at `0x43db80c`; dragFollow is absent from serialized fields and remains its zero-initialized default until code changes it. These are defaults, not an active gameplay profile. The helper models formulas with JavaScript numbers; it does not claim float32 bit-for-bit equivalence at numeric boundaries.
