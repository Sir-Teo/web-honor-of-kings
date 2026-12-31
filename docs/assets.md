# APK extraction and verification

[Play](../README.md) · [Guides](README.md) · [Testing](testing.md)

[Setup](#install-the-export-tools) · [APK checks](#check-against-the-apk) · [Touch layout](#touch-layout-editor) · [Resources](#resource-preparation) · [Terrain and motion](#terrain-motion-and-roster-checks) · [Audio](#sound-effects-and-hero-voices)

## Source package

The supplied file is `HonorOfKings-12.1.1.10-EN.apk`. Its SHA-256 is `a72ebfe064f77393bdabe2ed1bece0b9dc65e97ca8ea0ac542d3783d3ca6b1e4`. Keep the APK and unpacked data outside `web/`. Run commands from the repository root.

## Install the export tools

Use Python 3.12 or newer in a local virtual environment. Skip this step to play with the prepared assets.

```sh
python3 -m venv .work/env
.work/env/bin/python -m pip install -r tools/requirements.txt
```

## Check against the APK

Run `.work/env/bin/python tools/check_apk.py` first. It checks the package SHA-256 above, then compares each distinct package and key in `web/assets/sources.json` with the corresponding source bytes. Use `--apk /path/to/file.apk` to point to a different location. It reads the package without updating the cache or browser assets. The checks below also verify the exported results. Run them with Python assertions enabled.

Without the package, `python3 tools/check_apk.py --manifest-only` checks the recorded keys and hashes for conflicts within each package. Both modes check that derived entries point to an atlas, stream or prefab with a source record. They also check crop rectangles for positive area and rotations for whole quarter turns. Only the full check verifies the APK contents. Run `.work/env/bin/python tests/check-apk.py` to test the verifier with synthetic records.

Add `--include-exports` to either command to cover action timings and controls whose source hashes live in JavaScript files outside `sources.json`. This uses Node.js 22 or newer to read the checked-in modules. The verifier rejects duplicate JSON names and fields, colliding JavaScript source paths and conflicting hashes before reading the APK. Distinct names can still share a record, which is checked once per package.

```sh
python3 tools/check_apk.py --manifest-only --include-exports
.work/env/bin/python tools/check_apk.py --include-exports --apk HonorOfKings-12.1.1.10-EN.apk
```

Run `node --test tests/apk-assets.test.js tests/actor-frames.test.js` to compare the checked-in PNG dimensions with their atlas crops, check source keys and hashes across the exported data and confirm the playable length of each actor clip.

To compare the checked-in controls, structures, particles and timing records directly with that file, run the following checks. These commands leave the exported files untouched.

```sh
for tool in structure_mesh tower_smoke hero_defeat skill_actions charge_timers unit_bars attack_buttons attack_hints enemy_portraits spawn skill_controls skill_ready joystick layout_controls precision_art aim_shapes battle_info
do
  .work/env/bin/python "tools/$tool.py" --check --apk HonorOfKings-12.1.1.10-EN.apk || exit 1
done
```

### Daybreak range and glow

`tools/daybreak.py` checks both mobile tiers of `zb_zhurizhigong_01` and `zhuangbei_zhuri_01`. It exports the 96-triangle ring with its tint and blend settings, plus the size, color and fade curves of the five-second glow. The renderer scales the ring to the current attack reach. The original texture streams are detached, so the browser uses the forward attack strip with reversed V coordinates and paints a soft halo at the wearer’s feet. The Sunpool marker reuses the normal target ring at 80% size.

```sh
.work/env/bin/python tools/daybreak.py --check --apk HonorOfKings-12.1.1.10-EN.apk
```

### Stealth indicators

`tools/stealth.py` checks the two mobile tiers of both `Yinshen_ui_tongyong` effects. Each uses one stationary particle with a 128 × 128 ETC2 RGBA texture. The package lacks a direct link from the texture metadata to the detached pixel streams. The two eye images are visual matches. The browser assigns the plain eye to Hidden and the bracketed eye to Visible. The timer and its colors are browser additions.

```sh
.work/env/bin/python tools/stealth.py --check --apk HonorOfKings-12.1.1.10-EN.apk
```

### Spikemail reflection

`tools/countersiege.py` reads the two mobile tiers of `FuChouFanJia_02` and `FuChouFanJia_01` from the supplied APK. The browser uses the longer effect for the wearer and the shorter burst for a reflected hit. It adapts the active envelope to the three-second gameplay window. Canvas paths approximate the meshes, glow and masks in both renderers. The hit uses nine spikes, or five on Eco. Reduced motion keeps a static ring and skips the burst.

```sh
.work/env/bin/python tools/countersiege.py --check --apk HonorOfKings-12.1.1.10-EN.apk
```

### Smite

`tools/smite.py` follows both mobile `Chengjie_down_01` prefabs through the blade mesh, material, texture and animation controller to `chengjiedao_anim_01_CPgt_mj_01`. The 60 Hz clip controls the sword’s height and opacity. The browser tilts the mesh toward the camera, scales it for the battlefield and approximates the material with a single tinted pass.

Both `Chengjie_hurt_01` tiers share a short flare. LOD3 adds a radial burst and up to five rising flames from a 4 × 4 sprite sheet. The browser samples size, color and opacity over each lifetime and seeds the flames independently of combat. It brings the light forward so a large monster cannot hide it. The last flame can outlive the sword. The detached pixel streams are visual matches with keys and hashes in `assets/sources.json`. The radial burst shares the `baolie_RM_02` mask with Pure Sky.

```sh
.work/env/bin/python tools/smite.py --check --apk HonorOfKings-12.1.1.10-EN.apk
```

### Execute

`tools/execute.py` checks the two mobile tiers of `Zhansha_buff_01` in APK 12.1.1.10 against the meshes and animation tracks in `area-spells.json`. The higher tier draws both blades and the sweep. Eco draws the second blade and the sweep. Each cast uses separate UV offsets and integrates angular speed over the particle lifetime. Reduced motion holds the pose while the color and opacity change.

The detached ETC2 pixel streams are visual matches for the two texture headers. Their keys and hashes are in `assets/sources.json`. The browser tapers the open ends of the sweep, lifts it above the lane and adjusts the blade texture scale to fit the animated UVs. If the extra maps fail to load, the cast uses a simple ring.

```sh
.work/env/bin/python tools/execute.py --check --apk HonorOfKings-12.1.1.10-EN.apk
```

### Intimidate

`tools/intimidate.py` verifies the LOD3 and LOD4 versions of `ruohua_buff_01` in APK 12.1.1.10. It checks the spiral mesh against the existing area spell export and recovers its vertex opacity, two UV scales, scroll speeds and material tint. The cast also uses the red and green curves from `ruohua_attack_01_RMb`. The two detached pixel streams are visual matches for the linked texture headers. Their record keys and hashes are in `assets/sources.json`.

The browser widens the guard spiral to clear the selection ring. Two additive layers approximate the material with slower scrolling. Sparks use a seeded sequence and the recorded movement path. Eco uses one layer without sparks. Reduced motion keeps the spiral still. New replays record guard and penalty timers, including the five-second repeat window.

```sh
.work/env/bin/python tools/intimidate.py --check --apk HonorOfKings-12.1.1.10-EN.apk
```

### Purify

`tools/purify.py` compares the LOD3 and LOD4 versions of `jinghua_01A` and `jinghua_02A` in APK 12.1.1.10. It checks the mesh, particle settings, material links and texture headers. The four detached pixel streams are visual matches at the required dimensions and formats. Their keys and hashes are in `assets/sources.json`.

The browser samples the glow, delayed flash, rotating arcs and sparks against the immunity clock. Seeded births and a smooth approximation of particle noise keep the burst consistent across replay seeks. The browser dims the overlapping lights to keep the hero visible and adds two stationary arcs for the rest of the immunity window. Eco skips the spark sheet. Reduced motion shows only the stationary arcs. New field recordings include the timers for Purify, Sprint, Frenzy and Smite Aura.

```sh
.work/env/bin/python tools/purify.py --check --apk HonorOfKings-12.1.1.10-EN.apk
```

### Starburst

`tools/starburst.py` checks the green and amber equipment links and the recovery pulse in both mobile tiers of `zhuangbei_lianjie_02`, `03` and `04` in APK 12.1.1.10. The exporter reads the gradients, width, scroll settings, particle curves, material references and 24-vertex mesh. The three detached texture streams are visual matches at the recorded format and dimensions. Their keys and hashes are in `assets/sources.json`.

The browser switches to amber at ten units. It adds sparks that meet the heroes at the next pulse and uses blue for mana alone. Eco keeps the mesh and skips the light and sparks. Reduced motion keeps a stationary texture on the link. New replays store pulse amounts and times so the last pulse can play after the line disappears.

```sh
.work/env/bin/python tools/starburst.py --check --apk HonorOfKings-12.1.1.10-EN.apk
```

### Rescue

`tools/rescue.py` reads the Redemption activation and shield prefabs (`Jiuyuan_kaiqi` and `Jiuyuan_hudun`) from APK 12.1.1.10. It verifies both mobile tiers, material references, the shared 348-vertex mesh and the exported PNG pixels. Detached texture streams are visual matches. The browser approximates the scrolling mask and blending. It keeps the activation flash at its original speed and stretches the sustained three-second tracks to the four-second shield deadline.

Eco uses the two activation lights and the shell. Higher settings add the expanding halo, rim and inner light. Reduced motion removes the flash and holds the remaining layers still. New field recordings preserve the item and shield capacity alongside the remaining shield and deadline.

```sh
.work/env/bin/python tools/rescue.py --check --apk HonorOfKings-12.1.1.10-EN.apk
```

### Rally

`tools/rally.py` reads the team acceleration prefabs `zhuangbei_tuanduijiasu_LOD3` and `LOD4`. Both use the level-up glow texture. The higher tier also uses the 62-vertex `ms_CPgt_zw_0205` mesh and a 4 × 4 smoke animation. The detached smoke sheet is a visual match. The browser approximates the launch damping and blending, and scales the glow with movement bonus. Eco skips the mesh and smoke sheet. Reduced motion holds one glow per recipient.

```sh
.work/env/bin/python tools/rally.py --check --apk HonorOfKings-12.1.1.10-EN.apk
```

### Mirror Domain

`tools/mirror_domain.py` follows the three emitters in `zhuangbei_jinweixingzhao_xianyin_001_LOD3` to their materials and texture records. It exports the 297-vertex orbit mesh with vertex alpha, emitter transforms, material parameters and lifetime curves. The field fits the three-second fade to each hero’s remaining reveal time and scales the spiral and rays to the browser rig. The exact detached pixel streams are unconfirmed. The renderer uses the APK’s existing roaming glow, line and smoke textures and Cudgel rays as substitutes. Both renderers rebuild the glow particles from their emission indices when seeking.

```sh
.work/env/bin/python tools/mirror_domain.py --check --apk HonorOfKings-12.1.1.10-EN.apk
```

### Blood Fury hits

`tools/song_buff.py` checks the three lights in both mobile tiers of `caiwenji_buff_01`. It follows each renderer to the `other_bo_08` material and texture, combines the parent and emitter transforms and exports the local velocity, size, color and opacity curves. Each light lasts half a second. The browser pairs this effect with Cai Yan’s passive and fits it to the hero’s mount. The original texture stream is detached, so the lights reuse the tier’s Earworm flash mask. Reduced motion holds the lights steady.

```sh
.work/env/bin/python tools/song_buff.py --check --apk HonorOfKings-12.1.1.10-EN.apk
```

`tools/phantom.py` checks both mobile tiers of `zhuangbei_xuemozhinu_hurt`, including the animator, material and texture references. It exports the 350 ms glow, three 300 ms streaks and the ten samples of the 30 fps dissolve track. All three particle slots are occupied when the second burst is scheduled. The browser draws the glow and streaks with gradients and curved paths, approximates the dissolve with a fade, and skips the flash under reduced motion. The four diamonds and ring are browser cues for Phantom’s damage area.

```sh
.work/env/bin/python tools/phantom.py --check --apk HonorOfKings-12.1.1.10-EN.apk
```

### Pure Sky and Sky Dome

Both mobile tiers of `zhuangbei_cangqiong` start a one-second burst after 50 ms. Only LOD3 includes the 1.2-second glow. The exporter checks the particle, material and texture references and reads each position, size curve, tint and opacity track. The detached ASTC stream for `baolie_RM_02` is a visual match. The browser uses the same camera-facing burst for both items, approximates blending and skips the animation under reduced motion. Sky Dome kills extend the timer without restarting the burst.

```sh
.work/env/bin/python tools/sky.py --check --apk HonorOfKings-12.1.1.10-EN.apk
```

### Slow trail assets

`tools/slow_trail.py` checks both mobile tiers of `JianSu_tongyong_01` and its snow variant. It follows the ground emitter’s material to `wenli_CPxs_zxs_006` and exports the timing, particle limits, size curve, rotation range, colors and opacity. The detached 128 × 128 ETC2 alpha mask is a visual match. The browser approximates additive brightness and rotation and assigns the snow variant to ice slows.

`tools/impact.py --check --apk HonorOfKings-12.1.1.10-EN.apk` verifies both mobile tiers of the allied and enemy `ZhuangBei_Chongjikaijia_05` equipment prefabs. Both point to the 44-frame `ZhuangBei_ChongJiKaiJia_xt_5` clip. The browser samples rotation, team colors and opacity at 30 fps. Each side uses its own snow opacity curve from `eff_dimian`. The browser fits six markers and the existing frost texture to the live hit area. The ring geometry, brightness, choice of prefab for both items and gameplay values are browser approximations.

`tools/winter_particles.py` checks the separate `Lizi02` snow emitter and both mobile tiers of `wangzhaojun_hurt_spell02` and `wangzhaojun_hurt_spell03`. It verifies the renderer, material and texture references for six sprites, including the 2 × 2 snowflake atlas. The two `dimian` emitters share a size curve and a height of 0.25 map units after composing the parent transforms. Only LOD3 has the separate `guang` flash. The detached image streams are visual matches. The exporter also checks the burst mesh shared with Frigid Prison and reads each impact’s size, tint and opacity tracks.

```sh
.work/env/bin/python tools/slow_trail.py --check --apk HonorOfKings-12.1.1.10-EN.apk
.work/env/bin/python tools/winter_particles.py --check --apk HonorOfKings-12.1.1.10-EN.apk
```

### Impact sizes

`tools/contact_effects.py` and `tools/garuda_flight.py` follow Unity’s particle scaling mode when converting size curves. In both mobile tiers, Garuda’s basic and barrage impacts inherit a 0.5 scale from their parent. The boar and piglet impacts inherit 0.60 and 0.55. The barrage flash uses the full turn allowed by its starting rotation range. The browser derives a repeatable angle from the location and time of each hit so seeking through the same impact keeps its orientation.

### Tower and crystal meshes

`tools/structure_mesh.py` checks four intact models, two tower ruins and two animated crystal destruction models against their renderer prefabs, mesh records, materials, texture references and shared GLES program. It verifies the intact files, the lighting data in the four destruction files and the source hashes. Running the command below without `--check` rebuilds the intact meshes and adds the RGB codes to the existing destruction geometry. The standalone export preserves the rest of the manifest.

```sh
.work/env/bin/python tools/structure_mesh.py --check --apk HonorOfKings-12.1.1.10-EN.apk
```

The HKS1 crystal files and HKS2 tower files retain the APK’s integer position, UV and color codes and store triangle indices as unsigned 16-bit differences. Normals use three signed bytes per vertex. The red Station lacks normals, so the exporter computes them from the incident faces. The low bit of the fourth color byte identifies the floating pieces. In HKS2 the upper seven bits identify rigid pieces after welding UV seams, 26 for blue and 18 for red. Zero is reserved for unassigned vertices. The core selection and team light are browser additions. The detached albedo images are still visual matches.

Run `python tools/tower_smoke.py --check --apk HonorOfKings-12.1.1.10-EN.apk` to compare the four `yan` smoke emitters in `jiantashouji_tongyong_01` and `02` at LOD3 and LOD4. The exporter checks the material reference and the 64×64 `T_FX_Smoke` texture metadata. The detached ETC2 stream `070520f57593c215` is a visual match. The browser estimates damping and uses the same sheet for landing dust.

The same shader adds signed RGB corrections to 9,862 vertices in the two crystal animations and 1,686 vertices in the ruins. The JSON files store the original color codes and quantization parameters alongside the geometry. The browser leaves the floating core light off for all four meshes.

### Combat action timings

For **Hurricane Hammer**, action `f7cdde53451aac59` links damage event `117300` to circle 2. Field 11 gives a radius of 3,500 thousandths of a map unit. The browser uses 3.5 units for contact and estimates that the bonus starts beyond 3 units. The action gives a 400 ms interval over 3.2 seconds. The browser counts the first hit at 400 ms. For **Take It for a Spin**, action `c45f5e8e96ce6906` gives a 4-unit radius, a 600 ms windup and six contacts spaced 500 ms apart.

The exporter reads the scan and repeat values from contact event fields 4 and 6. The browser interprets them as it does for Arthur’s area attacks. For **Arrows of Gold**, both contact tracks in `51abcbe423ad9d97` give a 250 ms scan and a 400 ms repeat delay. A second hit on the same target is eligible on the second scan after contact. For **Winter Is Here**, `e591bef617272113` gives a 100 ms scan and a 500 ms repeat delay. The 30 Hz simulation rounds each scan up from its original offset. The browser’s per-target interpretation is an estimate.

To verify skill and attack timings on their own, [install the export tools](#install-the-export-tools) and run this check from the repository root.

```sh
.work/env/bin/python tools/skill_actions.py --check --apk HonorOfKings-12.1.1.10-EN.apk
```

The check compares the exported records with the action files in the supplied APK. A successful run exits silently. If you already unpacked the same version into `.work/raw/0`, omit `--apk HonorOfKings-12.1.1.10-EN.apk` to use that cache. Matching these records verifies the source timings. Movement, targeting and damage still need [simulation and browser tests](testing.md).

### Health bars

`tools/unit_bars.py` reads the Soldier, SuperSoldier, AnYingXianFeng, Organ and Base prefabs in the supplied APK. It restores rotated sprites from the atlas UVs and mirrors the sliced frames once at export. The browser loads the resulting `unit-bars.png` alongside `bars.png`. Run the check above to compare the generated pixels, sizes, icon offsets and source hashes.

### Skill upgrades

`tools/joystick.py` checks **Auto-Add Skill Points** in the regular and beginner settings forms. The regular toggle is off and the beginner toggle is on. The English help confirms per-hero selection. The browser retains its beginner default and six-second delay. The settings forms do not establish the live delay.

`tools/skill_controls.py` reads the four `LearnBtn` controls in `Form_Battle_Part_SkillBtn`. Each has a 76-unit hit target and a 60-unit icon offset 0.3 units left and 2.2 up. The default touch layout preserves those proportions. Desktop and custom layouts retain their own target sizes.

The browser maps Eco, Standard and High to the layers in `UI_skill_yujiadian_low`, `UI_skill_yujiadian_mid_RT` and `UI_skill_yujiadian_RT`. All three use the two-second rotating ring. Standard adds three sparks at the start of each loop and five per second moving inward from a sphere of radius 7. High adds a second rotating effect capped at two particles, half a second apart. The exporter checks the materials, emission settings, size curves, colors and opacity against the supplied package. The three detached pixel streams are visual matches.

The browser fits the ring’s final size to the icon and projects the sparks from fixed points on the sphere. The APK does not establish the live random sequence. Reduced motion keeps the suggested icon and countdown. The countdown uses the measured inner and outer radii of `AutoLearnSkillEffect`. The gradient, text and sweep are browser approximations of the shader.

When a skill gains a rank, `UX_SkillBtn1_skill_fadein` raises a gold arrow from that button. Each button has its own timer. The browser samples the low-detail prefab’s two emitters on every graphics setting and places the trail by distance traveled. Allied level dials use `UX_SkillBtn2_blood_fadein` with independent visibility, rise and opacity tracks. The browser chooses when to show these cues and scales them for the HUD. Both detached textures are visual matches. Reduced motion skips the arrows.

The attack controls and gold skill ranks use standalone sprites from the 12.1.1.10 APK. `tools/battle_controls.py` checks sprite references, format and size. Detached pixel streams were matched visually, including the angular gaps in each rank ring.

### Skill buttons and hold timing

All twelve numbered skill slots in `Form_Battle_Part_SkillBtn` point to the same four presentation clips. A press scales the icon and rank ring to 85% over five frames at 60 fps. Release reverses the scale. The hold event fires after 1,000 ms. The browser compares the input timestamps to that deadline before releasing a cast or spending an upgrade point.

Both layouts use the `Panel_SkillTip` prefab’s `Global_Frame_QiPao1` background, `Battle_Frame_SkillTagBg` frames and text colors. The English effect labels describe the browser skills. The prefab provides three placeholder slots. Active skills and common spells share their labels with the pause menu. Narrow screens use a compact header.

The live wheel uses `Form_Battle_Part_SkillCursor` and its GroupCommon LOD3 atlas. The 71-unit thumb tracks the finger inside a 210-unit wheel. The 114-unit Cancel target is centered 105 units from the right and 138 from the top on a 640-unit reference height. Browser sizing accounts for cutouts, the skill sockets, target portraits, status icons and quick signals. The red wheel tint comes from the cancel lesson. The detached atlas stream is a visual match. The dashed boundary, the 65% button-width cancel radius and the protection highlight are browser choices.

The three main skill buttons use the battle atlas for the half-ring behind each rank, the cooldown shade and pointer, and the low-mana and disabled overlays. The layout editor shares the same frames. The three-segment ultimate track comes from the separate `Battle_SkillLevelBg3` resource. The battle prefab defaults to the six-segment track for all three buttons. The browser mirrors the half-ring and scales the 96-unit frame and 82-unit disable marker against the 78-unit skill image. Timer text and desktop shortcuts stay above the overlays.

The eight smaller slots use a 76-unit face, a 78-unit cooldown shade and pointer, and an 88-unit frame and disable marker. `tools/skill_controls.py` verifies the prefab references across all twelve slots and crops the frame and overlays from the GroupCommon LOD3 atlas. Its detached texture stream is a visual match. The browser applies these proportions to the common spell, Recall, Recovery and active items. Recall keeps its channel ring.

The gold flash on a new cooldown uses the two particle emitters under `CD_Star/UI_anjian_01`. The APK clip switches them off at frame 31 of 60 fps. The ring lasts 0.43 seconds and the glow fades until the clip cuts it off. The browser samples their size and opacity against match time, fits the ring to the icon at peak brightness and uses screen blending. Both light textures are visual matches from the APK. Reduced motion skips this flash.

The cyan follow-up ring is `Battle_ComboCD`. The four main slots define a clockwise radial fill starting at twelve o’clock. `tools/skill_controls.py` checks those fields and exports the 71-pixel sprite. The live control scales the 111-unit ring around the 78-unit face.

`tools/skill_ready.py` follows the `CD_End` clip on all twelve skill slots. Each socket names `UI_anjian_02` and skips loading it on low-end devices. The exporter reads the inline instance in `Form_Battle_Part_VirtualHeroChangeSkill` and verifies each emitter’s material and texture references. The four detached streams are visual matches. The glow and rotating ring last half a second. The rim lasts 0.7 seconds. The spark emitter starts 0.1 seconds in and caps the burst at twelve particles. The clip shuts the effect off at frame 62 at 60 fps.

The browser samples the curves against match time and shares the poses between buttons. It uses fixed directions for the sparks, approximates velocity damping and fits the rim to the skill face. The low-device setting maps to **Low** graphics. For hero skills, the browser defers the rim and sparks until the player has enough mana. This timing is a browser design choice. The exported clip establishes the appearance and duration of the effect. The browser observes utility cooldowns at draw time. A slot that appears with time left shows that time without replaying the initial flash.

### Targeting and movement

`tools/enemy_portraits.py` reads the first five 48-unit touch buttons and their input events from `Form_Battle_Part_EnemyHeroAtk`. Both `EnemyHeroAttack_LOD3` and `EnemyHeroAttack_LOD4` use `Battle_Bg_BloodBg`, `Battle_HP_Blue_Ring` and `Img_light_bar5` from `MiniMap_Atlas`. The web HUD keeps their clockwise fill and the relative button offsets. It scales the arc with the skill sockets, keeps a 28-pixel minimum and shifts it just enough to clear the upgrade buttons. The ring scale and slot assignment are browser choices. The browser keeps portraits visible by default even though the serialized `ShowEnemyHero` toggle is off.

Both enemy portrait prefabs use `EnemyHeroAttackLinker`. The exporter follows the material reference to `Battle_YellowLine`, verifies the 2 × 12 yellow RGBA strip and checks the constant line width of 0.28 and direction offset of 6.17. The browser scales the line to the gold arrow, applies a minimum visible width and projects the endpoint near the hero’s chest. These placement and opacity choices are approximations.

`tools/joystick.py` verifies two English tutorial prompts in the APK. One calls for tapping an enemy avatar to attack, the other for dragging a skill onto an avatar. The browser uses its usual basic attack buffer and keeps the attack lock separate from one-time skill targeting.

`tools/attack_hints.py` checks the shared `lightImage` sprite on both auxiliary buttons. It resolves the four image layers under `AttackOrganBtn/Light` and samples `ApplyAttactOrgan` from frame 1 through frame 73 at 60 Hz. The atlas and clip establish the visuals. The browser chooses when to show them from the current attack target.

`tools/motion.py` reads the clip start and the first dense sample separately. For example, Lu Bu’s arena starts on frame 5, while Gao Changgong’s impact clip starts on frame 0 and its tint track begins on frame 6. Until a track begins, the exporter holds its first value. The arena, heavy attack, armor and Sling tests check these boundaries.

`tools/joystick.py` checks the movement, camera, attack and skill settings together. It reads named Unity fields for toggle groups and slider limits. It checks the English casting descriptions, the two-stop skill indicator and three-stop attack and movement sliders, and the buffer previews for Attack and all three skills. It resolves the direction strip and cursor in `aimCenter_new` by mesh path ID and measures their scaled bounds. The visual dimensions guide browser targeting. They do not establish the engine’s hit tests. Its outputs include `joystick.js`, `attack-controls.js` and `wheel-controls.js` under `web/assets`. The input record hashes are in `joystickSources`.

`tools/precision_art.py` follows the mesh, material and texture references in `aimCenter_new` and `aimCenter_new_red`. It projects the directional strip, two lines, three reticles and three range arcs onto a shared lossless WebP sheet. It also checks the shader reference, blend settings, vertex opacity and three stencil mask sizes. The nine detached texture streams are visual matches. The arc endpoints, center marks and strip edges line up with the mesh UVs.

The browser uses the directional artwork for a precise skill and the narrow line for a precise basic attack. It uses the red cursor when the gesture has no eligible target. It scales the guides to the browser’s target range and raises the directional cursor opacity to match the normal cursor for readability on water. These choices approximate runtime behavior. WebGL checks the cursor mask in ground coordinates and respects each layer’s depth test. Canvas clips the same gap in 2D. It draws the blue line and cursor above units and keeps depth-tested layers on the ground.

For **Minimap Aiming**, the exporter reads the mode names and recommended skills from the English help. It keeps numbered skills separate from ultimates. The current roster includes two of the four recommended heroes. The browser uses the existing two-position skill slider and [a calibrated response curve](controls.md#long-range-shots).

For **Basic Attack Target Priority**, the exporter compares `PickToggle` in `OpSettingBasicOpWidget` with `Form_NewbieSettings`. It checks the toggle group, left-to-right order, selected value and English labels. The box, checkmark and help icon come from the UI references in the regular panel. These records establish the choices and prefab selection. They do not establish the live combat code’s tie-breaking behavior.

The same tool exports the camera sensitivity track, fill and thumb from `OpSettingBasicOpWidget`. It checks the slider direction, 0–1 range, sprite borders and Slow/Fast labels. The prefab stores a value of 1. This alone cannot establish the live client’s default or its speed curve. The browser starts at 0.5 for one-to-one dragging and saves changes in 0.01 steps.

`tools/aim_shapes.py --check` rebuilds the ground circle and the 90°, 120°, 180° and 200° sectors in a temporary directory. It compares decoded pixels, placement settings and source references. The 200° sweep uses Lu Bu’s action data to widen the APK’s 180° mesh. The detached atlas was matched visually.

`tools/battle_info.py` reads the Battle Info switches, fog limits, Monster Health slider and preview images. It follows the battle prefab’s sprite references and checks the target panel geometry and stat order. The installed game may apply different preferences when a match starts.

The same exporter checks `KDASettingOpenType` in `OpSettingConvenienceWidget` and the English Scoreboard/Settings help. Both `ScoreBoard/btnViewBattleInfo` and `PanelBtn/MenuBtn` specify a 200 ms hold and a 500 ms double-tap window. None of the three toggles is preselected in this prefab, so the browser defaults to Single Tap. The gear comes from the active menu button. The separate pause button is inactive. The browser adapts the top shade, spacing and text size to the available width.

### Quick reports and Smite signals

With `--check`, `tools/battle_info.py` checks the 48 × 48 `Button_AutoMsg` control and click event 80451. It compares ten common spell badges and the ultimate badge against the pixels referenced by `Type_NoSkill_*` and `Type_NoUniqueSkill`. Teleport uses the portal sprite. The portrait, key hint and four-second window are browser adaptations.

The same check verifies the 38 × 38 defensive item controls. Both `Type_NoSkill_huiyue` and `Type_NoSkill_yueshen` reference the `mingdao` badge, while `Type_NoSkill_mingdao` references `chengji`. The browser uses the shop icons for Splendor, Moon Goddess and Destiny to distinguish the three reports. The web client also offers a report for Ardent Dominion when a visible hit triggers Mana Shield. It uses the item’s shop icon and the same cooldown as the protection crest.

The same check follows the 38 × 38 `Type_Disappear`, `Type_EnemyHide` and `Type_EnterArea` controls under `Button_AutoMsg/IconNode`. Two reuse the missing and brush markers. The invasion badge comes from `Battle_AutoMsg_EnemyEnterArea.png` in the GroupCommon LOD3 atlas. The [scouting suggestions](teamplay.md#signals-and-chat) use the browser’s team vision and the PVP_16 jungle boundaries.

`tools/battle_info.py` resolves `Type_PunishSkillCoolDown` under the battle form’s `Button_AutoMsg/IconNode` and checks the 32 × 32 cooldown sprite against the GroupCommon LOD3 atlas. The source image is `Battle_AutoMsg_PunishmentCooldown.png`. The browser uses it for a responding ally’s unavailable spell. The reply timing, team selection and cyan allied marker are browser adaptations.

### Teammate portraits

`tools/battle_info.py` verifies the four adjacent 40 × 46 slots in `Form_Battle` and follows the widget references in `HeroInfoElement`. It converts the portrait, health strip, selection ring, ultimate indicators and timer anchors to boxes measured from the top left of a slot. The 34 × 6 health border extends two units below the slot. Keep that clearance when positioning announcements.

The prefab specifies horizontal health fill, vertical ultimate fill, green cooldown text and two revival text colors. Using the white timer for Sage’s Sanctuary, showing the green timer during cooldown and draining the fill during a follow-up are browser choices. The prefab alone does not establish those conditions.

### Touch layout editor

`tools/layout_controls.py` checks the click events on ten skill slots, the separate Attack slot, the reset and copy actions, and the English instructions in 12.1.1.10. It follows the `Form_SkillButtonCustom` references into the Settings and Common atlases for the gold selection ring, cyan highlight and exchange arrow. The tenth slot has a blank image in place of the arrow.

The first slot’s `swapSuc` effect supplies the scale, material references, size curves, color tracks and burst limits. The browser samples the two glows, ring and eleven stars once for both buttons. The detached textures are visual matches. The browser approximates the cone projection, damping and additive blending. Reduced motion and Low graphics skip the burst.

## Resource preparation

The commands below build the local catalogue and regenerate terrain, navigation, action and attack records. They write to the working tree.

```sh
.work/env/bin/python tools/unpack.py HonorOfKings-12.1.1.10-EN.apk
.work/env/bin/python tools/catalog.py
.work/env/bin/python tools/terrain.py
.work/env/bin/python tools/navigation.py
.work/env/bin/python tools/skill_actions.py
node tools/shot-origins.mjs
```

Run `python tools/hero_defeat.py --check --apk HonorOfKings-12.1.1.10-EN.apk` to compare the two mobile versions of `siwang_tongyong_01`. The exporter reads the flash and pillar emitters and the animated three-strip mesh. The detached ribbon texture is a visual match. The browser reuses the crystal glow and spawn beam masks for the two short flashes. Their brightness and exact texture bindings are approximate.

Run `node tools/footfalls.mjs --check` after exporting heroes to verify left and right foot contacts against the trimmed run clips and rig transforms. Run without `--check` to regenerate `web/assets/footfalls.js`.

## Terrain, motion and roster checks

`tools/terrain.py` reads the tree sections in scene order and checks the foliage program, material settings and absence of tree lightmaps. It saves the red and alpha masks, omitting constant white channels where possible. A separate four-bit value estimates each vertex’s exposure to the sky and directional light. Rebuild the Canvas maps whenever the leaf cutoff changes.

After terrain export, run `node tools/bake-terrain.cjs` with Playwright and Chrome installed. It renders the static APK scene at the battle camera angle into two WebP files using local assets and SwiftShader. A separate pass writes the visible surface height to `terrain/heights.bin` at 12 samples per world unit. Each byte stores the height multiplied by 32 plus 64. The pass preserves the shader cutouts and skips antialiasing so a cliff edge keeps its actual depth. Run with `--check` to compare bytes on the same Chrome version.

The local server sends a compact representation of a motion when the client requests it. `server-motion.js` stores each channel as differences between successive frames. It keeps negative zero and falls back to the exported JSON when a value cannot be represented exactly. JSON remains the source for export checks and works on a static host. [Compare the two loading paths](testing.md#match-loading) after changing the encoder or loader.

After cataloging, run `.work/env/bin/python tools/hero_motion.py` to compare all 365 exported hero clips to the APK. The check reads the Animation and Animator components for 21 heroes and Devara’s Legacy form, follows controller references by object ID and re-decodes 18,958 samples. It also checks the source hashes, skeletons and exported transition times. An unassigned clip or a mismatched export fails the check.

The full audit also checks the stop times for all 604 actor clips in `tools/clips.json`. Each compressed track has a sample beyond its recorded end. The raw JSON keeps that sample for comparison. The browser and weapon sampling tool use the inclusive last frame in `web/assets/actor-frames.js`. For instance, Hou Yi runs through frames 0 to 22 in 22 intervals at 30 fps. After changing motion data, run `.work/env/bin/python tools/hero_motion.py --sync` and then `node tools/shot-origins.mjs`.

For one hero, use `.work/env/bin/python tools/hero_motion.py --hero 537`. Review the report in `.work/hero-motion-537.json`. It shows controller speeds, conditional transitions, automatic exits, channels without matching rig objects and skin bones without explicit tracks. The full report is `.work/hero-motion.json`. Export parity only covers the tracks that bind to the selected model. The audit records 3,193 unmatched transform channels across 365 clips. Bones without keys inherit motion from parents or use their base pose. A controller condition alone does not tell us when the game sends that event.

Run `node --test tests/battle-clips.test.js` to check usage in the client. The battle and hero selection screens share the same skill sequences. All 365 exported motions have a loading path. There are 320 required battle clips across all heroes and forms. Only the heroes in the current match need those files. Extra gestures and optional idle variations can load later.

After confirming assignments in `tools/clips.json`, add `--sync` to refresh the changed clips and source records. The four controller records for Garuda, Arthur, Devara and Ying are checked together. A normal audit leaves browser assets untouched. To update an older index, rerun `.work/env/bin/python tools/catalog.py` once so it includes AnimatorController objects.

Run `.work/env/bin/python tools/roster.py` after export to check hero skeletons against mesh bind poses and compare the exported idle, run, first two attacks, stun and defeat clips against fresh decodes. For 12.1.1.10 the catalog contains 2,534 meshes, including 207 with bind poses. All 21 playable heroes pass. The report flags six more mesh names with numeric prefixes outside the playable roster. Those names alone do not establish an additional playable hero. No complete additional rig and animation set was identified.

The audit also searches for the `Bip` bone names present in all 21 playable skeletons, independently of mesh filenames. Of 70 matching prefabs, 37 have rig assignments in the exporter. The remaining 33 include 21 field units, nine variants of existing heroes and three with no linked mesh. The latter are `Dummy_red_hero`, `Dummy_blue_hero` and a snow variant of Overlord.

A separate pass follows the 343 skinned renderers in 219 prefabs without filtering by name. Seventeen references are null. The others point to 202 distinct meshes. The report lists the 121 meshes found only outside the Bip prefabs, including weapons, map pieces and unit models. It also lists nine meshes with bind poses and no direct renderer link, including Ying’s alternate body and two A Gu Duo effect parts. These checks cover the assets in the supplied package. They cannot identify heroes that require a separate resource download.

With `HonorOfKings-12.1.1.10-EN.apk` in the project root, the audit also reads the Unity files stored directly under `assets/bin/Data`. The four skinned renderers in `level4` have empty mesh references. For example, Zhaoyun has 37 bones but all five animation slots are empty. The 13 meshes outside the package databases are Unity defaults. There are no animation clips in those files.

For audio, build [ww2ogg](https://github.com/hcs64/ww2ogg) and run `.work/env/bin/python tools/audio.py /path/to/ww2ogg-directory`. The directory must contain the executable and packed_codebooks_aoTuV_603.bin. The exporter checks each named Wwise event against the sound bank and records media IDs, original clip hashes and sample counts in web/assets/audio/sources.json.

The unpacker walks the APK's paired package databases and decompresses segmented LZ4 payloads. The catalog records Unity object types, names, source files, path IDs and byte ranges in `.work/index`. Exported assets retain their source keys and SHA-256 hashes in `web/assets/sources.json`. Streamed textures are associated visually, so texture bindings are provisional. The APK and raw extraction cache stay outside the web server.

For named field inspection run `.work/env/bin/python tools/apk_fields.py`. The APK stores 950 Unity type trees in a separate database, including 870 MonoBehaviour layouts. The reader matches the serialized type of each component, caches its layout and requires the entire record to decode. Run `.work/env/bin/python tools/apk_fields.py 510487f86361368d --fields m_Text` to locate menu labels by hierarchy path, or `.work/env/bin/python tools/apk_fields.py a79818fd1558dd54 --fields m_RenderMode m_LengthScale` to inspect the strike emitters. These layouts describe serialized fields. They do not identify detached pixel streams.

## Sound effects and hero voices

Web Audio starts on user interaction and loads individual clips on demand. The 234 effect recordings include tower shots, impacts, shields, destruction and healing, river bosses, nine common skills, UI feedback, gold, match entry, respawn, golems and combat sounds for Angela, Hou Yi, Lian Po, Ying, Garuda and Devara. Angela uses events labeled MeiLin in the package. This association is provisional. For 56 effect events the browser rotates through multiple recordings from the same APK sound container. The order is deterministic and independent of combat rolls. At most eight sounds play concurrently. Announcer calls and hero voices take priority over combat effects.

All 21 heroes have basic attack and skill sounds. A separate set of 126 original effects fills the gaps in the extracted recordings. These include two swings and two hit sounds per weapon for 16 heroes, cast cues for 15 heroes, Gao Changgong’s Shadow and skill impacts. Garuda retains the recorded casts. The effects use the battle effects volume control. They add no dialogue.

Run `python3 tools/combat_sounds.py` with NumPy and SciPy to regenerate `web/assets/audio/combat/`. Each hero’s effects share a mono WAV. The index stores the starting frame and duration at 24 kHz. The live mixer and replay player use the same boundaries, including when seeking and changing speed. The client primes the selected hero’s bank for a match and fetches the others as needed. It retains up to 24 MiB of decoded audio in the cache. Active sounds can keep evicted buffers alive until playback ends.

The player hears the APK’s `Play_ingame_gold_hero_bonus` recording on First Blood, a bounty above the normal reward for the victim’s level or a kill with a contribution bonus. Standard kills and assists retain their own cues. The APK names both hero reward events. The payout thresholds used to choose between them are browser estimates. When the first touch starts audio, a decoded cue can wait up to half a second for playback to become available. Leaving the screen or muting cancels it.

The English bank `1faa845aede6da1c` supplies eleven spoken announcements and seven companion effects. The exporter follows Wwise play actions to both embedded media and separate streams in the APK package table. The Defeat hit and the local Assemble command use streams. The result banner plays two effects for either outcome. The Defeat voice starts 300 ms after its effects. Mix levels are browser choices. Skip and reduced motion play the result once. **Settings → Audio → Battle announcer** controls the spoken lines independently of hero voices and battle effects.

5v5 matches use two more English recordings from the APK’s training bank for the first minion wave and enemy tower destruction. The timing is inferred. Commands and urgent warnings take priority. Attack, Retreat and Assemble each have separate lines for a marker and for a call at your feet. Caution uses the warning sound. Allied defenses under fire share a ten-second warning interval, with immediate escalation to high ground or crystal. The English spoken warnings for these two targets follow the recordings, since the bank labels appear reversed. The browser gives the crystal priority over commands and pauses hero chatter during spoken calls. Run `node tests/live-calls.cjs` to check desktop and touch playback.

Open **How to play → Battle guide** in the lobby or hero picker to turn on 5v5 coaching. The same switch is in **Settings → Battle** and the pause menu. It starts off. Six expandable sections cover controls, the map, jungle objectives, heroes, draft and practice. Controls reflect your saved key layout.

During a 5v5 match, the guide can highlight a purchase, movement control, skill upgrade, Recovery or Recall. Watch the caption above your hero. The tower warning changes when the tower locks onto you. The guide checks for allied minions before recommending a siege. Each lesson appears at most once per match. A normal match notice takes precedence and the guide stays off in Practice. Set Battle announcer volume to zero to keep visual hints without speech.

The 19 English lessons use streams from `b9f049458b505a05`, `fb2f059d498df071` and `dad891bfe88ab8df` in APK 12.1.1.10. The triggers, short captions and menu layout are specific to the browser build. Run `node tests/battle-guide.cjs` with the server running to check the menu, speech, desktop and touch controls and removal of completed hints.

The browser uses 103 English hero voice clips from the supplied APK for Lian Po, Hou Yi, Angela, Ying, Garuda and Devara. The hero picker rotates three lines each for Lian Po, Hou Yi and Angela. These three unnamed events from bank `7ac6c92ce83e7cb8` each share recordings with the corresponding individual hero bank. Their use as selection lines is inferred. Another 20 combat events rotate through two to five takes verified against Wwise random containers. In battle, only the player’s hero speaks. Available lines vary by hero. Ying has first movement and multi-kill lines, Garuda can speak on both stages of his ultimate, and Devara switches skill lines when transformed. The browser prioritizes kill and death lines over routine casts. The mapping of TP to a completed portal trip is provisional. **Hero voices** in Settings mutes these lines independently. **Game audio** mutes both voices and effects. Run `node tests/voices.cjs` to check playback and saved preferences.

Ying has purchase dialogue for Boots of Speed, Resistance Boots, Calm Boots, Ruby, Sapphire, Spell Tome, Swiftstrike Lance, Axe of Torment, Destiny, Overlord’s Might, Blazing Cape and Frostscar’s Embrace. The item matches use the Wwise event names and spoken lines. Spell Tome rotates four takes. Only completed purchases while alive can play these lines. If Ying buys several items while speaking about a purchase, the latest distinct item with dialogue gets one follow-up line. Combat lines and announcements take priority and clear the pending line. Run `node tests/ying-shop.cjs` for Quick Buy, Equipment and Auto-buy.

Ying, Angela, Lian Po and Devara use separate impact sounds on selected attacks and skills. Azure and Crimson Golems, Tyrant and Overlord have contact cues. A hit that consumes a shield can still be heard. Misses and hidden targets skip the new contact sounds. The browser groups simultaneous impacts and spaces out repeated beam sounds. Devara’s attacks and previews distinguish melee, ranged, enhanced and Legacy stances. The timing and assignments of J, D and S events to these states are inferred. Crystal destruction starts `Play_JiDi_Dead` at the same offset as the model animation. Skipping the sequence stops the clip. Run `node tests/destruction.cjs` and `node tests/audio.cjs` for playback checks.

See [browser checks](testing.md#browser-checks) for input, audio, graphics and match tests.
