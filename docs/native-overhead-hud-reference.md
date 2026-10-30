# Native overhead health UI

`public/reference/native-hud-overhead/profiles.json` exports six packaged UI3D profiles, 166 `Sprite3D`/`Text3D`/`BloodHudSprite3D` components, complete ancestor transforms and active flags, and their exact atlas associations. These are static defaults from official APK 12.1.1.6, not an active gameplay capture.

The join is native `HudComponent3D` constant → full64 VFS key → serialized GameObject → component `m_atlas` PPtr → atlas data `texturePrefabPath` → full64 VFS key → texture-prefab RawImage `m_Texture` PPtr → Texture2D and streamed bytes. The direct atlas is **Battle_Atlas**. `BloodBar_Atlas` was not substituted by filename similarity. Source serialized-file/stream and output PNG SHA256 values are retained. The manifest preserves every atlas UV corner and rotation value. Nine unrotated integer-UV rectangles are exported alongside the full 1024×1024 texture under `public/assets/native/overhead/`. Rotated entries remain in the UV manifest and are not guessed into PNG crops.

| Source profile | Important authored fields |
| --- | --- |
| Blood_Bar_Hero | Active BloodHud `Battle_greenHp`, world size 17.1875 × 1.55999994, local (-7.6875,-0.125,190.992996); level Text3D `SoulLevel` fontSize30; `SoulFore` uses `Battle_Experience`, world size5×5 |
| Blood_Bar_Hero2 | HP width17.1875, height1.5625; level/SoulFore serialized inactive |
| Blood_Bar_Soldier | Active sizeType1 pixel mode: Background `bl_soldier_empty`70×10 native pixels; Fore `bl_soldier_self`68×8. Stored customizedWorld fields6.5625/6.25 are inactive. |
| Blood_Bar_SuperSoldier | Same active custom pixel dimensions70×10/68×8; Fore `bl_surpersoldier_self`. |
| Blood_Bar_Organ | Active custom pixel dimensions: Background `bl_organ_self_empty`216×44; Fore `bl_organ_self`204×12. |

Hero sizeType2 values are UI3D world units, **not CSS pixels**. Nonhero sizeType1 values use the native standard1080-pixel sizing path; their active world geometry is calculated through `Graphics3D.GetPixelToWorldScale`, not the inactive stored world-size fields. They do not justify copying a 17-pixel bar width into the browser. The prefab chains, including root z=-100 and child z≈191, are retained without flattening them into an invented screen rectangle. Custom alignment/size/render/fill enum integers remain raw pending complete enum and consumer interpretation.

The primary hero has three authored `Battle_Mpline` tick providers. Small tick repeat unit is0.25×0.9687525 with spacing3.25; big tick0.3125×1.375 with spacing6.5. The third tick provider has width17.1875 and unit0.25×0.6875. Native health-dependent tick selection/count is not yet reconstructed. A separate optimized `BloodHudLite` provider preserves HP layers, bar repeat sizes and background placements, but its GameObject is serialized inactive. It is not substituted for the active regular BloodHud path.

The atlas `m_font` PPtr is null and `m_FontGroupId` is1. Consequently `SoulLevel` font size and anchor are source-backed, but its selected font through the group resolver remains unknown. Existing EN fonts are not claimed as its exact binding.

`height-policy.json` records the native actor world anchor chain. `HudComponent3DMoba5v5.GetNormalHudPosition`, RVA0x68d0330, adds `float32(hudHeight)*float32(0.001)` to actor world Y. `GetHudHeight`, RVA0x68d1514, reads the actual `CActorInfo.hudHeight` field at+0x128. For the three current hero XML profiles, raw3000 yields float32 world3.000000238418579. This is exported as `heroHudHeightWorld` in `src/native-hero-profile.ts`; no battleScale is multiplied into that conversion. An optional `m_starComponent` term can add another native integer×0.001; its applicability is not claimed for the browser heroes. `UpdateHudPos`, RVA0x68c118c, then projects through `SGameRenderManager.WorldToScreenPointEx` and contains additional fixed/adjustment branches.

`Graphics3D.GetPixelToWorldScale(Camera)`, RVA0x50f8704, uses `2*orthographicSize/1080` for an orthographic camera. The subsequent camera and scaling investigation is exported in `projection-policy.json`: CUIManager creates ortho50; C3DUIManager reuses that camera; the normal HUD group disables aspect compensation. Under constructor defaults and a full-height viewport, world extent maps to pixels as `worldExtent * viewportHeight / 100`. This gives hero HP width110px at viewport height640,123.75px at720,185.625px at1080. Custom group/actor scales, map `heroHudScale`, replay and later viewport overrides remain explicit qualifications. See the projection policy section below.

Reproduction:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/export_native_overhead_hud.py --reference /Users/teodev/Developer/hok-reference
```

The source reference directory includes the earlier metadata constant extraction `recovered/overhead-prefab-constants.json`; serialized prefab, atlas and texture bytes are freshly decoded on each export. `Blood_Bar_Hero3` has an exact registry file key but that serialized file is absent from both retained APK-volume reconstructions; the original loader `StopIteration` did not establish corrupt source bytes, and the English variant constant paths have no exact registry match in the tested Common/Shared scopes. These limits do not permit choosing a gameplay variant by name. Code/metadata proof uses the retained `.6` hashes; passive runtime registration receipts were captured after a native asset `.7` auto-update, and are not evidence that static `.6` assets were active in gameplay.

## Projection policy proof

`public/reference/native-hud-overhead/projection-policy.json` contains30bounded mapped methods, exact metadata enum/literal identities, passive generic-method argument/type proofs and registered field offsets.

- CUIManager.CreateCamera0x444b004 creates an orthographic camera, sets size50 (`0x42480000`), and stores `m_formCamera+0x68`. A passive singleton type read resolves exactly to metadata typedef36495 CUIManager.
- C3DUIManager.CreateCanvas3D0x44f2eb4 places that same camera into `IndirectCamera.camera+8`. UpdateUIHud0x68cbd18 converts projected battle coordinates through this UI camera ScreenToWorldPoint, with screen Z forced1, then sets XY while retaining the prefab transform Z. A separate damped component can intercept the XY update.
- Sprite3D.CalculateMeshSize0x50b13cc takes sizeType2 directly from customized world width/height. No pixel-to-world conversion is applied in that branch.
- CreatHudNode adds **C3DUIGroupSettingScript**, then sets its `m_needMatchScreen=false`. This is proved by encoded generic method specs: method289999 GameObject.AddComponent and method289959 GetComponent both use generic argument typedef36678; registered field offset is+0x18. Ordinary groups use compensation `min(1,(W/1920)/(H/1080))`; the created HUD groups bypass that compensation.
- C3DUIGroup.GetScale returns matchedCompensation×customScale. C3DUIGameObject.OnScaleChanged uses originalLocalScale×objectCustomScale×groupScale for XY and fixes Z1.
- HudComponent3D.set_scale additionally multiplies its supplied scale by **BattleLogic.m_levelContext.heroHudScale**. The registered field chain is BattleLogic42020+0x108→CLevelContext42263+0xaa4. CLevelContext constructor writes1; HudComponent3DMoba5v5.OnUse supplies scale(1,1,1). Passive legal-gate context also reads1; that observation is qualified by its `.7` asset-update lifetime and does not claim an active match setting.

The complete conditional extent formula is:

```
pixels = authoredWorldExtent * viewportHeightPixels/(2*cameraOrthoSize)
         * originalLocalScaleAxis * objectCustomScaleAxis * groupCustomScale
         * (needMatchScreen ? matchedCompensation : 1)
```

The native creator and canvas bridge do not assign a RenderTexture. External later targetTexture/viewport overrides have not been exhaustively excluded; the numerical examples require the proved constructor camera configuration with a full-height viewport. Uniformly fitting native full-screen pixels into a browser viewport permits the same displayed-height ratio in CSS pixels; that last mapping is a browser reconstruction decision.

The normal hero variant chooser is also exact: native `LanguageType` typedef42162 declares Default0/English1; HudComponent3D class initializer sets Default0. `simple=!IsFixedBlood||IsSimpleFixedBlood`. Default+simple selects Blood_Bar_Hero; Default+non-simple selects Hero2 unless NewFixedBlood, which selects HostToCall; English selects the corresponding English Hero/Hero2 paths. All five paths are decoded from untouched metadata-usage literal slots, not inferred from filenames. The active match choice remains unobserved.

Rebuild projection evidence using `python3 tools/reference/build_overhead_projection_reference.py --reference /Users/teodev/Developer/hok-reference` after the retained bounded disassembly/receipt captures exist. The generator checks generic type identities and registered offsets against retained metadata, source binary SHA and captured bytes.

## Browser integration profile

`src/native-overhead-profile.ts` and `public/reference/native-hud-overhead/render-profile.json` now export five compact profiles,18selected nodes and21exactly oriented source sprites. The generator is `tools/reference/build_native_overhead_render_profile.py` (use the task-local Python environment with Pillow). The object includes source hashes/PPtrs, root-relative world rectangles, per-node active **size mode**, alignment, draw/fill/slice/repeat parameters, logical sprite images and atlas UV corners.

The explicit browser choice is `heroDefault`: native LanguageType.Default0 plus the normal unfixed constructor path, with English browser text. The separate CI18N language EN2 does not prove HudComponent LanguageType.English1. No active native match choice has been observed. The missing English registry oracle does not provide a source content key/package ID for a bounded NIFS range acquisition; no guessed asset URL or asset replacement is claimed.

`Hud3DDefaultComponent.InitPvpHeroHudUI` resolves Find("BloodHud") then GetComponent<Sprite3D> and stores `m_bloodImage+0x48`. For nonheroes, `InitOherHudUI` resolves Find("Fore") and the same exact Sprite3D type. Both string literal slots and the generic method argument typedef30311 were decoded from retained metadata/registered structures. This establishes which concrete component is the health image.

`SetBloodFillValue` calls the Sprite3D fill setter, which writes renderType=Filled3 even when the prefab is serialized Simple0. For ordinary horizontal fill with no mirror/flip, it crops the geometry and interpolates the right UV corners by the same HP fraction. In Canvas terms: crop the **source** image to fraction p and draw it into a destination width also multiplied by p. Squeezing the whole texture into the shortened bar would distort its ends and differs from native behavior. Segmented HP can alter p before this setter; it remains separate from ordinary single-segment fill.

`Sprite3D.GetMeshRect` and metadata enums prove alignment: Left0/Center1/Right2; Top0/Middle1/Bottom2. Generated rectangles use y-up native coordinates relative to the projected root origin. They exclude the prefab root's editor XY translation because UpdateUIHud overwrites root world XY. For a root-relative rect(x,y,w,h), browser top-left is `(anchorX+x*S, anchorY-(y+h)*S)` with size(w*S,h*S).

Hero main HP remains world width17.1875 (110px at displayed viewport height640 under source defaults). Soldier HP uses **68×8 native pixels**, becoming approximately40.2963×4.74074 displayed pixels at height640. Its stored custom world width6.25 was inactive and must not be used. The generator catches this distinction explicitly.

C3DUIGameObject.Initialize records actual Transform.localScale into its original scale, and the native group constructor starts custom scale1. The source roots selected here are all serialized unit scale. OnUse supplies unit actor scale; CLevelContext.heroHudScale constructor default is1. These are default values, with custom/map/replay overrides retained as explicit parameters. No additional per-actor XML HUD scale has been proved.

Native tick `Battle_Mpline` and structure background sprites are packed with rotation1. Their exported PNGs follow all four actual UV corners via an exact quarter-turn, with native logical dimensions asserted after orientation. These are source-UV transformations, not visual guesses. Runtime tick spacing/visibility/count, deduction-marker repositioning, shield layering, sliced-background tessellation and radial level-experience fill remain separate consumers. Level Text3D font group1 is still unresolved; browser font selection must stay an explicit approximation.

Validation: `docs/native-overhead-render-profile-validation.json` verifies21PNG hashes/native logical UV dimensions, hero source rectangle/projection, soldier active pixel-mode calculation and exact quarter-turn tick orientation. No main/game/renderer edits were made by this export task.

## Nonhero policy and energy raw fields

`src/native-nonhero-overhead.ts` and `nonhero-policy.json` join31cfg+difficulty wave rows and24source structure actors to exact ActorInfo paths and XML hashes.20distinct ActorInfo files resolve;4spring/hidden structure actors retain explicit missing-source gaps. All reachable selected wave ActorInfos use HudCompType.Soldier1, including cannon models; SuperSoldier12 is a separate native selector. Tower height5200 and base4700 convert through the same float32×0.001 world-anchor consumer as hero heights. Wave melee/ranged height1500; truck variants1800 or2000.

Normal nonhero HUD initialization uses host view to replace `enemy`→`self` or the reverse in background/HP sprite names. The source enum/branch/literals, correctly oriented own/enemy crops and watch-mode qualifications are retained. The tower special resource-organ branch accepts native organ types9/10 only; current tower rows do not match those values.

ActorInfo.hudScale is not ignored: trucks use(1300,1000,1000). ScaleSoldierBloodBar applies the float32×0.001 conversion, scales serialized background pixel sizes with integer truncation, then resizes HP relative to the background's size delta. A70px background becomes91; its68px HP inset becomes89, preserving padding. `nativeSizedPixels` contains the exact resulting sizes for integration.

`src/native-hero-energy.ts` and `energy-policy.json` persist hero energy fields from exact ResHeroCfgInfo bytes. iEnergy offset0x200 yields Angela640,Arthur0,HouYi600. Their dwEnergyType values are0(MAGIC),1(NONE),0(MAGIC), as declared in RES_BATTLE_ENERGY_TYPE typedef16143. Subsequent movement/property evidence binds soul-level capacity growth to base+trunc(growth×(level−1)/10000), subject to its source cap. Recovery remains separate. Source row offsets/LEbytes, whole-table SHA256 and registered offset validation accompany each row.

The EnergyFore widget binding is separate: exact native FindChild("EnergyFore")→GetComponent<Sprite3D>→Hud3DEnergyComponent.m_energyImage+0x48 is proved through metadata strings, registered field offsets and generic argument typedef30311. The authored sprite is Battle_BuleMp and its GameObject is serialized inactive. Runtime sprite choice delegates to ValueLinkerComponent→EnergyContext and state-string entries. This source fact and raw max-resource data do not establish complete MP visibility/timing or every runtime sprite state.

The ordinary configured branch is now independently closed in `energy-visibility.json`: managed EnergyLogic key0 shows the bar and NoEnergy key1 hides it, through visibility slot10 distinct from the cost predicate. With no secondary widget, refresh selects state0's Battle_blueHp for Magic. The browser uses EnergyFore's recovered rect with that sprite for Angela/Hou Yi and hides it for Arthur. Unknown contexts, secondary energy and active native actor choices remain unobserved. `native-energy-hud-validation.json` records source hashes,159 passing checks, a successful build and browser captures of both visible and hidden cases.

The formerly unresolved level-font group now has separate completed source proof: `font-resolution.json` and `src/native-overhead-font.ts` recover Common group1→TitleFont→EN_Bold. That newer evidence supersedes earlier notes about the group resolver remaining unknown. Its native point scaling and baseline rules belong to that focused font proof, not a font-name guess.

Validation receipts: `docs/native-nonhero-overhead-validation.json`, `docs/native-overhead-render-profile-validation.json`, and `docs/native-energy-validation.json`. Generated source modules pass isolated TypeScript compilation.
