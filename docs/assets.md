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

After exporting textures, run `.work/env/bin/python tools/optimize_pngs.py` to recompress them. It keeps every decoded byte and the color type, so the `--check` commands below still compare equal. Pass file paths to limit it to those images. The exporter stores the three game fonts as WOFF2.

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

### Common skill contacts

`tools/skill_actions.py` checks the summoner sound cues and launch paths against the matching AGE contact records in APK 12.1.1.10. It exports the radii for Heal (8 units), Stun (4), Execute (5) and Intimidate (4.5) to `web/assets/common-actions.js`. The same export supplies Flash’s four-unit reach and 50 ms delay between its departure and arrival effects.

Heal, Stun and Execute each allow one contact and their scan intervals cover the full action. Intimidate has a four-second contact track with a higher hit limit, an attached effect and no explicit scan interval. The browser checks it after movement on every simulation step. The browser assumes that each cast weakens an enemy once per life until the guard expires. The tracks do not specify how to refresh the penalty or how long a late entrant keeps it. The guard spiral and range circle fade linearly over the closing layer’s 404 ms, starting at 3,592 ms.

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

Radiance action `1b55c30229b37a88` supplies the 12-unit radius in `web/assets/roaming-actions.js`. Its 917170 contact lasts 500 ms with a one-hit limit per target and no explicit scan interval. The browser interprets this as a continuous check during each half-second sweep. The four repetitions, remaining reveal time, slow and cooldown refund are gameplay assumptions. The action alone does not confirm how late arrivals are handled.

`tools/mirror_domain.py` exports the caster’s `chuyingjingshi_zhuangbei_01_LOD3` effect. Its 116-vertex annulus carries the line and mist materials. The renderer samples the size, opacity, color and texture scroll curves, plays the two-second expansion once and repeats the short center flash on each sweep. The boundary and countdown arc are browser cues. Reduced motion holds the ground effect still and omits flashes. The recorded field deadline lets replays restore a moving sweep even on a complete miss.

`tools/mirror_domain.py` follows the three emitters in `zhuangbei_jinweixingzhao_xianyin_001_LOD3` to their materials and texture records. It exports the 297-vertex orbit mesh with vertex alpha, emitter transforms, material parameters and lifetime curves. The field fits the three-second fade to each hero’s remaining reveal time and scales the spiral and rays to the browser rig. The exact detached pixel streams are unconfirmed. The renderer uses the APK’s existing roaming glow, line and smoke textures and Cudgel rays as substitutes. Both renderers rebuild the glow particles from their emission indices when seeking.

```sh
.work/env/bin/python tools/mirror_domain.py --check --apk HonorOfKings-12.1.1.10-EN.apk
```

### Cai Yan’s songs and Earworm

`tools/skill_actions.py` matches the two Healing Hymn contact masks to effects 184111 and 184116. They have separate hero and troop values. The English tooltip says “extra 50%” for non-heroes. The simulation treats the masks as distinct and uses the troop effect alone, pending a timed client comparison. Tune uses 184300 for healing and both defense entries of 184310 for the 500 ms ward. Earworm uses 184291 on first contact and 184292 on a repeat, with separate stun durations of 750 and 187 ms.

The passive’s trigger applies 184920, 184930 and 184940 together. Action `8f254126fd9756c0` adds 3,500 × (level − 1) / 14 basis points to the initial speed bonus. The two heals scale separately with level and magical attack.

### Cai Yan’s healing lights

`tools/song_buff.py` checks the three lights in both mobile tiers of `caiwenji_buff_01`. It follows each renderer to the `other_bo_08` material and texture, combines the parent and emitter transforms and exports the local velocity, size, color and opacity curves. Each light lasts half a second. The browser pairs this effect with Cai Yan’s passive and fits it to the hero’s mount. The original texture stream is detached, so the lights reuse the tier’s Earworm flash mask. Reduced motion holds the lights steady.

```sh
.work/env/bin/python tools/song_buff.py --check --apk HonorOfKings-12.1.1.10-EN.apk
```

### Scepter of Reverberation

Run `python tools/reverberation.py --check --apk HonorOfKings-12.1.1.10-EN.apk` to verify the Echo data. Action `1afce0e848c63665` places a separate effect object at the target. Its 912332 contact checks a four-unit radius for 500 ms and allows one hit per target. The action omits the scan interval. The browser checks on each simulation step and assumes the center stays at the original hit point after either hero moves or dies.

Both mobile tiers of `Huixiang_hurt_01` use the `zb_huixiang` animation. The exporter samples the material tint and vertical texture offset at 30 Hz, measures the radial mesh against its UV rows and reads the two smoke bursts. The higher tier also has a 150 ms flash. The browser approximates the texture masks with gradients, fits the outer edge to the damage radius and marks the contact window with a stationary outline. Reduced motion keeps only that outline.

### Wish of the Living

`tools/skill_actions.py` reads the wave motion, contact windows and strike positions from Devara’s attack actions. The final Legacy shape begins when movement ends. The browser keeps that shape active for the remaining 300 ms of the 500 ms contact window in both forms. This interpretation still needs a native timing comparison.

`tools/wish.py` checks both mobile tiers of `DaSiKong_attack02A_01`, `DaSiKong_attack02A_01a` and `DaSiKong_attack02A_01b`. The detached ETC2A8 textures for the five-frame flash and cracked ground are visual matches. The browser cycles through the variants in a fixed order for replay and uses Devara’s 3D weapon mesh in place of the weapon billboard. The ring and smaller electrical arcs are omitted.

```sh
.work/env/bin/python tools/wish.py --check --apk HonorOfKings-12.1.1.10-EN.apk
```

### Devara’s Legacy lightning

The basic ranged action selects between projectile motion and an immediate hit with a line from actor 0 to actor 1. The browser maps the branch with mark 537700 to Legacy. Its 200 ms line begins 1.1 units forward at height 2.5 and ends at height 1. The bounce action connects actors 6 and 7 for 300 ms at height 1.5. These durations describe visuals. The browser interprets field 5 in event `0xe5c464c4` as the interval between successive jumps. The value is 66 in Devara’s action and all four Reign hop actions. Its meaning and millisecond unit are inferred.

`tools/devara_link.py` checks the line width, tint and eight-frame animation at 40 fps in both mobile tiers of `DaSiKong_attack01C_02`. The material references the texture by ID. The detached ETC2A8 pixels are a visual match based on the eight horizontal gold arcs and their fading coverage. The viewer scales the width to fit the projected distance from the hand to the preview target. The separate flare and ring emitters are omitted.

```sh
.work/env/bin/python tools/devara_link.py --check --apk HonorOfKings-12.1.1.10-EN.apk
```

### Sparkforged Dagger

`tools/skill_actions.py` reads the electric knife attack and hit actions. The attack starts at the victim and specifies a search radius of 5,000, a travel speed of 30,000 and a 4,950 ms lifetime. Each hit places a 500 ms link at height 1.5 and a flash at height 1. The action does not specify a bounce count. The browser retains the existing damage and four-target limit.

`tools/spark.py` checks the two mobile tiers of both prefabs. The link starts after 30 ms and plays six frames at 16 fps. Its detached ETC2A8 sheet is a visual match. The 200 ms flash uses the prefab’s size, color and opacity curves with the level-up glow texture. The higher tier adds two small discharges, 100 ms apart, on a visually matched nine-frame ASTC sheet. Their positions approximate the emitter’s spread and stay fixed during playback. Reduced motion holds one fading link frame and skips the flash. A shared lightning mesh draws the flight between hits and covers the time while the sheet loads.

### Frostscar’s Embrace

`tools/frostscar.py` checks both charge actions and both impact variants. Each charge action attaches the effect to the right and left hands for 2,000 ms. The browser keeps the existing five-second gameplay window because the animation records alone do not establish its expiry. Both impact actions place a three-unit circle at the target. The contact interval and field duration are both 3,000 ms, so the simulation checks once at impact.

The 30 Hz burst ends at 600 ms. Both mobile tiers of the red prefab add a three-second rim and a four-frame ice particle sheet. The green prefabs have no renderers. The browser treats red as hostile, uses the shared winter rim and a visually matched ice sheet, and stores the caster’s team with the fixed impact point for replay. The hand and ground effects respect vision. The ice particles hold a single frame under reduced motion.

```sh
python3 tools/frostscar.py --check --apk HonorOfKings-12.1.1.10-EN.apk
```

### Dawnlight

`tools/skill_actions.py` checks both 9135302 searches, the two 1353 equipment parameters, the 913533 cooldowns and three shield variants. Both searches have a six-unit radius. The variants attach a one-second burst and a three-second shell. The browser retains immediate delivery on damage, lowest-HP-percentage selection, level scaling, the max HP bonus and melee versus ranged cooldown assignment as gameplay interpretations. The differing search windows do not establish projectile travel time.

`tools/firstlight.py` verifies the two mobile tiers of each effect. It exports the opening mesh, vertex alpha, paired rotation and UV curves, material colors and the two sustained emitter fades. The browser reuses the hero dome and the extracted healing band, Cudgel ray and Rescue mask. The original detached textures and the shell geometry have not been matched. Replay age comes from each recorded shield deadline. Reduced motion holds the gold layers steady and omits the burst.

```sh
python3 tools/firstlight.py --check --apk HonorOfKings-12.1.1.10-EN.apk
```

### Defensive equipment contacts

`tools/skill_actions.py` exports nine roaming equipment actions to `web/assets/roaming-actions.js`. Both tiers of GuWuZhiDun and JiYing have an eight-unit circle with 500 ms and 200 ms contact intervals. The first contact uses the same effect ID as the wearer’s grant. The browser interprets this as the shared stat check and uses the second contact for entrance feedback. The records do not establish the buff lifetime between checks or the exact purpose of the secondary contact. The browser holds eligibility until the next stat check.

The 917120 and 917220 shield fields scan once during their one-second lifetime. The 917231 and 917331 speed fields last five seconds and limit each recipient to one contact. The browser uses the common radius for Rescue and Rally and the moving field duration for Rally. Shield strength, shield duration and the speed ramp are separate gameplay estimates.

`tools/skill_actions.py` exports the defensive item timelines to `web/assets/armor-actions.js`. The Blood Fury variants share the activation effect and five buff events. The upgraded variant launches `KeySpell/22005/S1B1`. The browser associates this with the unique 9135009 contact in the same effect family. That association is inferred from the IDs. The field has a radius of 6, a 4,800 ms lifetime and a 1,000 ms repeat interval. Its contact track starts at zero and omits a scan interval. The browser checks immediately and every simulation step, tracking the repeat interval separately for each target. The four-second shield uses the duration of the attached `Xueshou` effect.

The Frigid Charge and Winter slow tracks last 750 ms with a 1,000 ms scan interval. Both detonation circles start at 750 ms. Their radii are 4.5 and 2.25 for Frigid Charge, 6 and 3 for Winter. The two circles share the same hit ID on each item. The browser draws both bursts and assumes a single damage and freeze application within the overlap.

Glacial Buckler action `32df9d87609cd69e` moves slot 3 toward `_TargetPos` at 16 units/s with acceleration of −7.5 units/s² for up to 800 ms. Track 9 gates the impact tracks. Slot 4 owns contacts 913360 and 913361 in a radius of 3, with a 30 ms scan interval and one hit per target over 500 ms. The browser assumes the position is the attacker's location when Frost Shock triggers, that the ice detonates at the travel limit of 10.4 units if necessary, and that a launched shot survives the wearer's defeat. The action alone does not confirm these choices.

`tools/frost_items.py` reads the two mobile tiers of `ZhuangBei_JiHanFangBao_001`. It exports the crystal meshes, rotations, sizes and material tints. The browser approximates the shading and trail, uses the smaller prefab on Eco and draws the `bingmai_zhuangbei_01` ring at the impact point.

### Blazing Cape

Run `python tools/blazing_cape.py --check --apk HonorOfKings-12.1.1.10-EN.apk` to verify the contact and visual records. In action `b5bbdd14475af312`, slot 2 follows the wearer. Contacts 913310 and 913311 and the extra 913314 track each allow one contact in a 1,000 ms scan with a 3.75-unit radius. The browser starts the first pulse one second after equipping or respawning and resolves it after projectiles, before either team walks. The start delay and the order relative to other attacks are browser assumptions.

The Cape artwork uses the two mobile tiers of `ZhuangBei_HongLianDongPeng_01` and `_02`, identified by their equipment names and separate effect actions. The contact record does not directly link the prefabs. The exporter verifies the meshes, fire materials and animator, then reads the two scrolling layers, the higher-tier glow and the 32 samples of color and UV animation at 30 Hz. The browser fits the rings to the damage radius, approximates the texture masks with gradients and paths and adds the countdown arc. The effect follows the visible wearer in live play and replays.

### Blood Fury hits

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

### Match progression

`tools/match_progression.py` checks PVP_16_Design modes 20011, 20111 and 20211 in `2bacdc9d1922ec69`. Offset 884 selects group 4 in both the level and streak tables. The browser uses the first 15 of 25 levels. The 48-byte rows in `74e5d6e686a377f4` supply XP costs and defeat XP at offsets 8 and 12, then base gold and the First Blood bonus as 16-bit values at 32 and 34. The signed rows in `73f85da641606be3` give rates at 8 and 12 and the next streak after a kill, assist or death at 20, 24 and 28. The browser interprets the first rate as gold and the second as XP.

Mode offset 748 selects group 4 in `697ba4fe1b1d5a25`. The exporter reads the 392-byte rows for reward types 1 and 2. Records 402 and 419 agree with the full-value blocks of 404 and 421. The XP description specifies an equal split within range and extra experience for a kill. The XP row uses split mode 1, and the gold row uses mode 2 with five rates at offsets 20–36. Each pair has a radius of 10,000. The separate finisher rates are 2,000 for XP and 5,000 for gold, in ten-thousandths. Applying these common rules to ordinary minions, camps and side monsters is an interpretation of the records. The client’s selection of special reward blocks and the rounding order have not been confirmed in a live match.

Hero defeats use resource type 3 in the same group. Record 403 contains a full XP pool for target 5 with split mode 1 and a 2,000 rate for the killer, target 3. Record 420 assigns the killer 10,000 of the gold rate, target 4 a pool of 5,000 and target 14 an additional 3,000. None of those entries sets a radius. The browser interprets targets 4, 5 and 14 as assistants, the full credited group and the dominant contributor respectively. This differs from record 303 in another mode group, where the XP pool explicitly uses target 2 and a 10,000 radius. The exact participant rules and rounding need native verification.

Mode offset 908 selects group 1 of `49b9dd387b5b765b`. Its type 1 rows run from 30 to 2,100 seconds. The browser uses offset 44 with a 15-second base, truncates to milliseconds and applies rows at their timestamps, extending the first and last values beyond the table. The scale is inferred from other groups with rates of 6,667 and 13,333 for approximately 10 and 20 seconds. Offset 48 differs for the first seven rows. The APK tables alone do not establish which field is active, the base duration or how the client handles the first interval.

The same group’s 31 type 2 rows have deadlines from 30,000 to 900,000 ms at offset 8 and an interval of 1,000 ms at 12. XP at 40 and the 16-bit gold amount at 62 both start at zero. The next two rows give 2 XP and 3 gold. XP rises to 7, while gold stays at 3. Mode offset 688 holds the opening 300 gold. The browser treats each timestamp as the exclusive end of its band, pays at whole seconds and repeats the final amounts after 15 minutes. This interpretation lines up with the observed rate changes at minutes 1, 4, 7, 10 and 13. The precise boundary tick still needs a native recording.

```sh
.work/env/bin/python tools/match_progression.py --check --apk HonorOfKings-12.1.1.10-EN.apk
```

### Combat action timings

For **lane waves**, `tools/combat_tables.py` follows formation rows 2320–2331 in `c39d02f131c34d4f` to both teams’ opening, ballista and cannon formations. Rows 2340–2351 cover breaches and Vanguard replacements. The browser selects this family because it pairs three lanes, distinct Farm and Clash rewards, a ten-second opening and a 33-second interval. The live server’s mode selection remains unconfirmed.

The exporter joins units in `03ce4d2871099f4d` to skills in `d98d347e2b0c0ac5` and growth groups 16, 76, 71 and 80 in `49b9dd387b5b765b`. It checks that the mirrored team records agree before writing `web/assets/combat-tables.js`. Growth multipliers use basis points. Field meanings, especially attack speed and XP, are inferred from patterns across records.

For **jungle camps**, the scene exporter and combat exporter share the PVP_16 actor IDs in `CAMP_SPECIES`. The extractor checks that paired unit rows agree across sides. All ten species use group 17. The second pair of skill distances at offsets 244 and 248 distinguishes melee swipes, venom and the two quill ranges. Unit speed comes from offset 60. Speed applies to movement orders. The Lizard's combat tree does not give it a chase order.

The melee super minion links skills 10016 and 10017. Cannon skills 100145 and 1001451 reference the new siege cart action. Run `python tools/skill_actions.py --check --apk HonorOfKings-12.1.1.10-EN.apk` to check the tables and animation timing together.

For **Nimbus Cloud**, action `e2e1a6a290d58ff2` starts moving Wukong toward `167_JinDouyun_BackPos` immediately. The browser interprets fields 20 and 22 as velocity and acceleration, using the same thousandths scale as other movement tracks. The state change and loop sound both occur at 567 ms. The 11-second track is an upper bound. The browser preserves the remaining Recall deadline and shortens the boarding pose to at most 40% of a short trip.

Action `c7422a9ff5cac244` gives the jump variants 500 ms. The browser estimates where to jump from the widths of blocked spans along the flight path, matching the apex of each available clip to a crossing. Action `7124b2a6c36518e7` plays HomeStop for 1.1 seconds and its ending cloud effect for 686 ms. The browser uses the mounted cloud and a ring for that effect. Moving or attacking immediately replaces the landing pose.

For **fountain recovery and Home Guard**, `tools/spring_rules.py` reads both teams’ PVP_16 triggers. The health trigger targets actor types 0 and 1 every 250 ms. Its effect 90015 points to `Spring/HealInstant` and stores 5, 500 and 500 in the three recovery fields. The browser interprets these as a 5% pulse for health and mana and grants the first pulse on entry.

The speed trigger targets heroes and applies filter 900051. Action `dea83f190c41194b` checks elapsed match time at 600,000, 900,000 and 1,200,000 ms. It grants 900050, 900054, 900056 or 900058. Each row specifies 5,000 ten-thousandths of movement speed and repeats its duration in the decay parameters. The APK’s English base help describes a fading boost after respawn. The browser assumes a linear fade, keeps full speed inside the platform and carries the effect outside only after a normal respawn. The exact refresh behavior still needs a native comparison.

```sh
.work/env/bin/python tools/spring_rules.py --check --apk HonorOfKings-12.1.1.10-EN.apk
```

For **structure stats**, `tools/defense_stats.py` reads the placed actors in PVP_16 (`1cd66375ce632345`). It checks their team, lane, battle order and dependencies, follows ConfigID into the 280-byte rows of `19449db6ab285176` and checks attack paths and distances in `d98d347e2b0c0ac5`. Both teams agree across all three lanes. The outer and inner tower IDs are 1690–1691 and 1693–1694. High ground uses 1696–1699 and 16100–16101. The placed crystals reference 92 and 95. Spring guns use 44 and 46.

```sh
.work/env/bin/python tools/defense_stats.py --check --apk HonorOfKings-12.1.1.10-EN.apk
```

The browser reads HP and attack at offsets 44 and 60. It interprets 76 and 84 as physical and magic defense and applies the same mitigation and penetration rules as for units before subtracting tower shields. The crystal uses 55 at offset 32 and 5,000 at 188 for repair per second and delay in milliseconds. These field meanings and mitigation order are inferred.

Offset 136 links the placed structures to growth group 180 for outer and inner towers and 18 for high ground and crystals. The extractor checks the 20 half-minute timestamps at offset 8 and equal attack rates at offsets 20 and 24 in the type 1 rows of `49b9dd387b5b765b`. Attack rates use ten-thousandths. HP and defense rates stay at 10,000. The browser floors scaled attack before applying the chain multiplier.

The tower rows carry gold at 126 and XP at 132. Mode field 748 selects income group 4. Rows 401 and 418 of `697ba4fe1b1d5a25` have flat five-player rates and a full team award followed by a second block with radius 10,000, XP rate 2,000 and gold rate 5,000. The browser interprets this as a base award for all teammates, plus an equal split among living allies within 10 units. It treats proximity as sufficient for this bonus even on a minion finish. The exact assist criteria, eligibility while dead and rounding order have not been confirmed in a native match.

The radius at 36 matches tower skill reach (8,900) and the value at 40 matches ordinary tower sight (10,000). For the crystal the browser uses the actor radius of 9,300 for targeting and the range display. Its skill reach is 10,100. Whether that extra distance affects a retained lock needs a native comparison. The spring gun has an actor radius of 8,000 and a skill reach of 13,000. The browser uses the 8-unit radius around each `Tower_Spring` emitter for firing, vision and danger indicators. The separate `Trigger_Spring` only accepts the owning team. Its center and radius still govern recovery.

For **tower fire**, `tools/skill_actions.py` follows the `towerAttackCount` conditions in four actions to the three `jianta_fly` effects on each team. The first two effects share a motion branch and the third uses a separate branch starting at count five. Both branches start at 300 ms, run for 4,650 ms and specify 15,000 thousandths of a unit per second. The browser keeps the last effect for higher counts and ends pursuit when the motion track runs out. The effect thresholds do not determine damage.

Both teams’ crystals and fountains use `Play_FangYuta_Attack` at the start of their own bullet actions. They fire immediately. The four uncharged `jianta_fly` actions share a speed of 12,000 thousandths per second, 4,950 ms of motion and the tower impact effects 50000 or 500009. The browser uses those timings for both structures. The named launches and detached flight records lack a direct link. The browser assigns the taller L pair to the raised crystals and the S and M pair to the spring guns. This pairing still needs a native comparison.

```sh
.work/env/bin/python tools/station_bolts.py --check --apk HonorOfKings-12.1.1.10-EN.apk
```

Wuyan’s basic attack, empowered attack, slam and spin use a separate contact for effect `117900`. Fields 18 and 35 are enabled on this contact. The English text in `3cd364534e742e9d` identifies enemy heroes as petrification targets. The browser uses this to limit petrification while leaving the damage circles active against soldiers and monsters. Effects `117991` and `117900` give a 750 ms control duration and an 8,000 ms lockout per target.

The Wuyan export pairs the slam and spin damage rows with `117210` and `117310`. Each bonus adds half of every damage component. The four speed and shield stacks use `117320` and `117330`, with an opening speed boost from `117321`. The Earth shield refreshes at the 3,000 ms interval in passive rows `11730` and `11731`. Its effect `117360` gives 300 base shield and 8% bonus health. The browser still estimates the additional growth to 600 at level 15.

For **Hurricane Hammer**, action `f7cdde53451aac59` links damage event `117300` to circle 2. Field 11 gives a radius of 3,500 thousandths of a map unit. The browser uses 3.5 units for contact and estimates that the bonus starts beyond 3 units. The action gives a 400 ms interval over 3.2 seconds. The browser counts the first hit at 400 ms. For **Take It for a Spin**, action `c45f5e8e96ce6906` gives a 4-unit radius, a 600 ms windup and six contacts spaced 500 ms apart.

Liu Shan’s empowered slam combines the normal attack in `114030` with the bonus in `114031` for a total of 122% physical attack plus the rank value. Robo Smash scales with total attack and the rotor with bonus attack. The structure contacts for all three include repair effect `114900`. Only the slam and claw also disrupt structures for 1,200 ms with `114911`. Rotor effect `114050` lasts 500 ms and repeats every second.

The exporter reads the scan and repeat values from contact event fields 4 and 6. The browser interprets them as it does for Arthur’s area attacks. For **Arrows of Gold**, both contact tracks in `51abcbe423ad9d97` give a 250 ms scan and a 400 ms repeat delay. A second hit on the same target is eligible on the second scan after contact. For **Winter Is Here**, `e591bef617272113` gives a 100 ms scan and a 500 ms repeat delay. The 30 Hz simulation rounds each scan up from its original offset. The browser’s per-target interpretation is an estimate.

Garuda’s Blessing action `41b63fb8b39a72e5` applies two effects at release. Speed effect 110203 has a 3,000 ms duration and fade. Effect 110200 has the untimed value 0xffffffff at offset 160. The third effect slot contains shield type 27 at offset 536 and its power fields at 548, 556 and 624. The browser keeps this shield until broken or replaced.

Burst action `92032417806bd1fb` links both nearby contact shapes to 110202. Its first effect removes equipment attack for 2,000 ms. Its second effect is magic damage at offset 360, with 150 base, 75 growth and a coefficient of 3,000 basis points. The browser applies it once per target at the start of the scatter and uses the ultimate rank. The overlap rule and exact timing remain interpretations. Arrow effects 110300 and 110301 match. The export also checks formation effects 110100 and 110101, Blessing damage 110201 and movement effects 110250 and 110350.

For Xiao Qiao, the fan, whirlwind and storm actions all link to 106900 in contact field 82. Effect 106900 grants 2,500 basis points of movement speed for 2,000 ms. The exporter reads damage from 106100, 106200 and 106300 and takes the storm’s 5,000 basis point repeat reduction from offset 92 of 106300. Honeysweet Breeze applies 106290 and 106200 beginning 300 ms after release. The 1,800 ms value on 106210 belongs to a separate contact track that starts at release. It does not establish how long the launch lasts.

Wang Zhaojun’s Shattered Ice, Frigid Prison, Winter Is Here and shield burst all reference 152990. The browser reads the related movement effect 152991 and attack speed effect 152992 in `d87f9dff4a929959`. Both have 2,000 ms at offsets 160 and 212 and 2,500 basis points at 196. Growth at offset 272 is 0 for movement and 200 for attack speed. The browser interprets byte 923 set to 1 as scaling with caster level and uses a linear fade for mode 2 at offset 208. The exact fade curve is unverified.

The same export reads base power, growth and magic attack coefficients at offsets 196, 272 and 204 for skills 152100, 152200 and 152300 and the frozen target bonus 152280. Icicles 152040, shield 152950 and burst 152900 supply base power and magic attack coefficients. Their growth field is zero. The browser retains its estimated level scaling for these three passive effects.

Luban’s action contacts identify the effects in `d87f9dff4a929959`. The grenade uses IDs 112100 and 112990 for damage and slow. The aircraft’s S2B2 shell uses 112200 and 112201. Both slows start at 2,500 basis points, but the per-rank increments at offset 272 are 500 and 1,250 respectively. Offset 160 gives 2,000 ms for grenades and 1,000 ms for bombs. Shark Cannon uses 112301 for physical damage and 112300 for a percentage of missing HP. For Suppressive Fire, contact 112042 gives the flat level term against heroes. The two non-hero contacts use 112041. The browser treats its mode 10 values as fixed point, dividing the base and level increment by 10,000 and the attack coefficient by 100,000,000. This matches the displayed endpoints to the nearest point. Fractional damage rounding on Android remains unverified.

For **Air Support**, the ship action `f542c94bc71c861f` contains two 14-second contact tracks. The one linking to `s2b2` has a 750 ms scan and a 1,500 ms repeat delay. The browser applies that delay to the marked target for that flight, independently of splash damage. It samples one eligible unit at random. The selection rule is an estimate. The second track, event `112210`, runs every 250 ms. The browser holds the last sampled sight circle between updates. The shell action `7656459d04eac0ed` releases at 200 ms and hits at 670 ms.

For **Arrow Volley**, action `9e47788b8cff92f7` places a sector 250 thousandths of a unit behind Hou Yi along `targetdir`. The sector and the `a4b11` search share the same slot and start at the 200 ms arrow release. The sector has a radius of eight units, an angle of 200° and a limit of two extra targets. The browser keeps the attack’s initial direction and ranks visible candidates by distance to Hou Yi. The event alone does not establish the ranking rule.

Daji’s **Strike a Pose** and **Heartbreaker** use targeting records 10920 and 10930 in `d98d347e2b0c0ac5`. Offsets 236, 240 and 244 agree on 7500 and 8000 respectively. Heartbreaker’s action `5f92436c2d706232` searches a larger radius of 9 map units (9000 in the action record), five times at 100 ms intervals. Its primary heart `5e8ed1232cf06042` uses damage effect 109300. Strike a Pose `9b1e073869251d7a` applies effect 109290 for a 1500 ms stun and 109200 for damage. Damage records store the base at 196, the magic attack ratio at 204 and per-rank growth at 272.

Consort Yu’s **Vaulting Shot** uses skill 17430 in `d98d347e2b0c0ac5`. The three range fields at offsets 236, 240 and 244 read 7500, or 7.5 map units. Action `ae43e09f5cb29603` applies effect 174360 at 650 ms. The effect grants 20% attack speed plus 10 percentage points per additional rank for 4000 ms. Effect 174391 slows by 90% for two seconds. The browser still estimates the 0.5-second stun and allows four extra units of tracking after takeoff. For **Blessing of the Dryads**, effect 174010 gives 90 base damage plus 12% of total physical attack. The additional level bonus remains an estimate. Effect 174090 has a base slow of 1000 basis points and gains 72 per level.

**Arrow Volley** (`492bc9a83b49dab5`), **Protecting Winds** (`6b7773a3d99fa700`) and **Time Flux** (`03d3705d713a019c`) each take 30 ms. At time zero, Hou Yi applies effect `169100` and the other two launch child actions. The browser associates Consort Yu’s child with `f8573b470a8b44d5` by its effects `174260` and `174250`. Sun Bin’s field `91c4327be35ec467` applies `118200`. None of the three parent actions contains a windup or basic attack lock. The browser interprets that as permission to finish an attack already in progress and keep a reserved tap.

**Scorching Barrage** (`b6dce0f3c45d047d`) starts all five projectile actions at time zero. Their motion begins at 200 ms. **Chaos Cinders** (`358860a2070bc182`) has a 200 ms caster windup and launches its orb at the end. Both orb actions (`a6a86f9654e2f1e6` and `4e11a9d91c8d9fe6`) place it at the caster’s horizontal position. The default animation tracks last 1,066 and 1,000 ms respectively. Basic attack recovery lasts 350 and 300 ms. The browser interprets the Cinders windup as a movement lock that control can interrupt. It samples the book pose at its original speed through 200 ms, then fits the remaining frames to the track length. These movement and pose choices are estimates.

Hou Yi’s **Burning Sun Arrow** uses seven consecutive contact IDs, 169390–169396. Both projectile actions reference the same sequence. The exporter matches each ID to `U1E9` in the 1,048-byte records of `d87f9dff4a929959`. Offset 160 gives stun durations of 750, 1,000, 1,500, 2,000, 2,500, 3,000 and 3,500 ms. The action tracks set the switching times. The 300 ms draw is separate from flight.

The same table supplies Arrow Volley’s four-second duration (169100) and Chastising Shot’s three-second duration (169900 and 169920). For Afterglow, 169200 and 169210 have identical damage terms. The browser adds both in the inner circle and applies one at the rim. Effects 169290 and 169291 give matching two-second slows. Burning Sun Arrow uses 169300 for damage and 169310 for a one-second slow. The exporter reads the base at 196 and per-rank increase at 272. Slow rates and the bonus attack contribution at 224 use basis points.

**Afterglow** (`4aad28cfd883b183`), **Burning Sun Arrow** (`0f72e931bd67af13`) and **Earworm** (`3ffefbad0d504b28`) start their animation tracks at time zero. Their launch events are at 250, 300 and 200 ms respectively. The browser preserves the original frame rate through launch and fits the remaining frames to the track lengths of 1,500, 1,200 and 1,500 ms. These are animation lengths. Basic attacks and queued skills use separate deadlines.

Kaizer’s **Vortex Brand** tracks last 1,200 ms (`3e043fcc2cbaadaa`) and 1,500 ms in armor (`6f85c777ddaf096e`). **Blade Tempest** uses the full Spell2 track of 1,300 ms (`bdafbe7a4f32f4fa`) or 1,900 ms in armor (`4c7b22b23e89962b`). A follow-up attack can interrupt that animation at 600 ms. **Invincible Warrior** (`ea005cd678d04941`) transforms at 1,000 ms and has a 1,500 ms pose track. Frame choices for the blade and sword extensions are visual estimates.

**Time Bomb** (`121b236a60740402`) and **Time Lapse** (`d44c96152640d0fe`) start their default animation tracks at 66 ms and launch at 266 ms. Both apply Hourglass (118900) at 66 ms. Time Flux applies it on its opening frame. The passive reads the level term from `f35a947e41f38a17`. The attached bomb timer in `f4453cdd863783e7` runs for 3,000 ms. The throw animations span 800 and 1,100 ms. The browser aligns the first forward frame of the two-handed throw and the furthest reach of the left hand to launch. That choice of frames is an estimate. Only control flag 39 continues past launch. Its purpose is uncertain. The browser allows a ready basic attack on the launch tick because neither action contains the usual later attack recovery event.

#### Jungle swipes

The six swipe actions in `web/assets/camp-actions.js` share Tyrant’s contact settings. The exporter checks the target filter (field 64), hit limit (75), scan interval (4 and 6), damage event (88) and box dimensions. The 500 ms scan interval exceeds the 300 ms window. The browser therefore uses one area check at the first contact. The shared filter is interpreted as heroes and lane minions from both teams. The Spiketail Beast’s box is centered 0.5 units ahead, compared with 1.5 for the other swipes.

The exporter reads the replacement time and duration from event `0xb693893c` on golems, cheetahs, bears and the river bosses. Tyrant switches attacks after 1,529 or 1,500 ms, Overlord after 1,433 or 1,300 ms. Dark Tyrant and Tempest Dragon switch after 1,500 ms. Each boss has five seconds to follow up. The browser applies the switch when the action ends or another action interrupts it.

The camp exporter checks 11 actor profiles against the golem tree `12decc4a00da9e79`, ordinary trees `b9fd40f08b8ec0ff` and `0b1f4e1ff9478734`, and Lizard tree `7527b3fb07ae5408`. In each tree nodes 103 and 104 search for a nearer eligible target after the attack counter check. The browser considers the current target and heroes who attacked within three seconds. It keeps the current target on a tie and checks each pack member separately. The exact filters and tie order remain inferred. A committed attack keeps its previous victim or its placed hitbox.

All four camp trees check target validity at node 100. After an empty search, node 175 increments the counter. Node 168 requires one prior miss before node 169 starts draining endurance. Finding a target clears the count at node 4. The browser allows one 30 Hz tick to find the same hero or a replacement. It treats the second miss as the start of the reset and still returns immediately if the monster itself crosses its sector boundary. The native drain rate, exact search interval, visibility filters and 12-unit target cutoff remain unverified. Node 246 in the three walking trees compares distance from home with 600. The browser uses 0.6 units as the threshold for starting a return and finishes the walk at spawn.

The six passive slots starting at byte 108 in unit table `03ce4d2871099f4d` link to `cc02015efe411ace`. Both Lizard actors have listener 2660130 for pursuit range on attack. The browser draws the map sector for the local attacker while the Lizard looks around or targets that player. The color and duration are inferred. Replays save only whether that player saw the outline.

Spawn passives 50000, 50028 and 50128 specify four seconds of control immunity for golems and two seconds for ordinary monsters. The simulation subtracts each site's display duration, leaving one second on golems and none on other camps. This timing is inferred. The initial scene offsets differ slightly from the display durations, and the precise native start and cancellation rules remain unverified.

Death listener 50013 names R14 and occurs on eight types of camp leader. It is absent on the two smaller companions. Action `8640841d1435c505` launches R14B1. The package does not directly identify which healing projectile implements R14B1. Both flat-heal candidates `06a42a1f345eb2c1` and `15022795a7b72591` carry 225 HP at 10 units per second. The browser uses the latter's 5.96-second motion and instant effect 90205. A separate percentage heal, 90206, shares the same visual. The English jungle guide confirms 225 HP for both golems. Applying the same amount to smaller camp leaders and directing the orb to the killer are estimates.

### Golem buffs

The 5v5 golem death listeners grant the same effects in both killer branches. Listener 50017 uses R11 to grant Azure effects 902120 and 902130. These give 20% cooldown reduction and 3% maximum mana every 1,000 ms. Crimson listeners 50015 and 50035 use R10 and R21 to grant 902100, 902110 and 902114. All five effects last 70 seconds. The English jungle entries in package 2000000000, record `3cd364534e742e9d`, describe the reset on transfer. The browser starts a new mana pulse schedule on each grant and pays the last pulse at expiry.

Crimson slow 902109 lasts two seconds and stacks twice at 15% per stack. The English description linked by the key at byte 136 of 902110 matches the damage rows. Effect 902112 starts at 35 and adds 7 per level against non-monsters. Effect 902115 starts at 60 and adds 14 per level against monsters. The jungle overview still lists 30–128 for non-monsters. Only the monster row specifies a 1,000 ms period and 2,000 ms duration. The browser follows the overview for timing on both target types and interprets the trigger intervals of 350 and 500 ms as minimum times between burn refreshes by the same hero on a target. These timing choices need confirmation from gameplay.

The Xueqiu_hp prefabs `79e45a630bf6bb88` and `e271621eb0fc4efb` supply the orb's tint, opacity and size curves. Only the higher-detail prefab has a trail. The renderer approximates the glow with a radial gradient and samples the trail along the recorded flight. Reduced motion uses a steady orb. The HP preview estimates arrival at the hero's current position and recalculates as the hero moves.

Wukong’s monster execution line comes from listener 92701. It stores 1,500 basis points at byte 80 and effects 167602 and 167600 at bytes 88 and 92. The marker uses the battle atlas execution ticks, separate from the Smite marker. All ordinary camps except Mountain Bear carry the listener, as do Fire Falcon and the Teleportation Sprite. The absence of a UI listener on Mountain Bear does not establish immunity to the damage effect.

The Lizard profile `b379692c011819d4` references `Lizard_5P_Stop`. Node 78 requires an attacker in range before entering combat. Nodes 162 and 149 show an exclamation mark and call `PlayDoubtAgeAction` on the distant-hit branch. Alongside the 400 ms alert, action `358c112b8720ce9f` starts `Look` and the question mark on `Bone001`. The browser interrupts the 1.5 second action on a close hit. It places the mark below the health bar to avoid obscuring the name. The size curve comes from `b4287ff9e6fb31a8` and the 32 px ETC2 stream is a visual match. The stationary prefab `9bf22a13e91a173a` binds both `Look` and its own three-second `Born` clip. In combat, node 57 routes an out-of-range attack to the empty node 7. Other camp trees use `RealMoveToActor` at node 201. Lizard movement back to the burrow is separate. Action `35783e08c7b33656` references `LizardZhanzhuangMovable.gl`, and graph `e35574b9511621b6` includes the hole and return positions. Both `LizardHolePos` transforms coincide with their spawners in XZ. After displacement, the browser walks back to `PreReturnToBornPos` and moves the model into the hole. It keeps combat on walkable ground. Action `d50542c9a77aa99e` supplies the 500 ms dive window, direction change at 300 ms, 800 ms reset animation and 1,100 ms exit timer following the move. The browser approximates the native region check with displacement from the walkable marker. The path and depth are estimates. The stationary rig has no separate `Reset` clip, so the final 800 ms of `Born` stand in for it.

The browser reads the movement lock from event `0x6c29c8ce` in each camp attack. It keeps the projectile release, movement lock and next attack on separate clocks. The two golem slams have different locks even though they share a contact frame.

Run `.work/env/bin/python tools/camp_swipes.py --check --apk HonorOfKings-12.1.1.10-EN.apk` to verify the Spiketail and Fire Beak effects. Both start at box placement. Spiketail uses the prefab’s curved mesh, vertex opacity and 30 Hz color and texture tracks. Fire Beak starts a streak on the caster after 160 ms and a ring at the original target position after 230 ms. LOD3 also adds a star. Eco uses LOD4. Reduced motion keeps only the ring.

The detached ETC2A8 images are visual matches. The browser approximates Unity’s stretched billboard and combines the 30 overlapping particles in the star burst into a single sprite. Target positions are sampled at placement. Replay retains the two anchors and the attack speed.

#### River boss attacks

The six active PVP_16 spawners select five unit records in `03ce4d2871099f4d`. Overlord uses 166018 and 166009, Tyrant uses 166012 and 166022, and both dragon sites use 1660221. The browser applies the growth rows in `49b9dd387b5b765b` at spawn and holds those stats until the next life. First cast delays and the choice of attack when both skills are ready remain estimates.

For river rewards, the browser reads base gold at offset 66 and XP at 228 of those five unit records. The growth group at 244 supplies the multipliers at offsets 60 and 40 respectively. The browser uses the current row at defeat, rounding gold down and XP to the nearest point. It then applies group 4 income records 405 and 422 from `697ba4fe1b1d5a25`. Both have a full team grant and a separate target-3 entry. The browser interprets the latter as 20% extra XP and 70% extra gold for the finisher, rounded separately. This matches the 34, 136 and 170 gold totals for finishing Overlord, Dark Tyrant and Tempest Dragon. Linking this rule to all five river actors, including the treatment of dead teammates, is inferred. The [reward table](map.md) lists both outcomes.

The two skill IDs at bytes 72 and 76 point to rows in `d98d347e2b0c0ac5`. The exporter checks their M1S1 and M1S2 paths and reads the cooldown at byte 192. M1S1 takes 12 seconds and M1S2 takes 10 seconds. Overlord uses M1S1 for Sweep and M1S2 for Slam. Tyrant and Tempest Dragon use M1S1 for Slam and M1S2 for Roar. Each cooldown runs from the start of the cast. The browser allows a new basic attack when the action lock ends. For Tempest Slam this is 1,927 ms, or tick 58 at 30 Hz.

Actor profiles `769a7088a46f1c98`, `0e8dcb347c16a166` and `c9850fac7bfa37ad` reference `BTMonsterBossPassive` in `34b660da46297c22`. The idle selector at node 67 checks for an incoming attack or a request for help from another camp member. Each river boss occupies its own camp. On attack, nodes 69, 232 and 13 select the attacker and call `ShowHeadExclamationMark`. The browser uses the Battle_Atlas exclamation sprite `Battle_EnemyInGrass` and one 400 ms cycle of `UI_Blood_hatred` when another player engages. The sprite binding and duration are inferred. A personal threat takes priority.

Nodes 35, 315, 33 and 6 keep a valid target until the attack counter reaches four, then search for the nearest enemy and restart the counter. The browser counts committed basics and spells, limiting the search to the current target, recent attackers and heroes assigned to the pit. The exact native filter is unknown.

Nodes 107, 158, 176 and 175 allow one empty search before node 169 begins draining endurance. Node 165 clears the count when a target is found. The browser retries on the next 30 Hz tick, keeps the current attack through recovery and starts the reset if the next search also fails. The APK tree gives the search count. The delay per search and the duration of the endurance drain remain unverified.

Node 246 compares distance from spawn with 600. The browser interprets that as 0.6 units. Outside this radius nodes 257 and 114 send the boss home and clear the attack flag. Once home, node 21 restores its starting direction, including for Overlord. The browser gives the same protection during this walk as during a retreat from the bank. The exact native rules for damage during the return remain unverified.

Nodes 162 and 168 read the active slot’s attack range. The browser interprets the matching values at skill offsets 236, 240 and 244 as center distances in thousandths. The two Overlord abilities both use 7.5. Tyrant uses 5.5 for Slam and 4.5 for Roar, dropping to 2.5 for Dark Tyrant’s Roar. Tempest Dragon uses 5.5 and 5 respectively. Contact checks use the action shapes independently. Nodes 292, 296 and 297 replace the ordinary slot 2 choice with slot 1 below 3,000 basis points for the two dark bosses. The ordinary selector at node 469 gives weight 180 to node 380 and 120 to node 473. The former leads to a shuffled slot search at 381. The latter returns false and lets the parent try the basic attack at 194. None of the five actors has a third spell at offset 80.

The separate half-health check at node 283 leads to the extra slot at node 287. Actor variants 2003122 and 2003123 have skills 21456 and 20689 at byte 84. The five river actors used here all have zero there. The browser leaves this extra cast inactive.

The browser applies the 180 to 120 split when both a basic and at least one spell can start. It gives each eligible spell equal priority and consumes no random draw for a single legal action. This keeps a moving target or a long attack lock from changing future rolls every simulation tick. A separate seeded sequence for boss decisions leaves hero procs and the Tempest site draw independent. The opening delays, forced-cast conditions and the exact sequence of random draws remain approximations.

Node 195 reads basic reach. Nodes 57, 9 and 201 check distance and movement before pursuing the target. The browser uses skill offset 244 for basic reach and actor offset 60 for movement speed. PVP_16 sets both Overlord pursuit radii to zero. Tyrant, Dark Tyrant and both Tempest sites have four distinct 80° sectors with 11,000 mm radii. The browser uses the same terrain transform as other camps and tests the boss position against the sector after each step. It approximates the endurance system with an 11-unit target limit from spawn, immediate retreat at a rejected step and 10% recovery per second. Exact reset timing and target filters are unverified.

Tyrant’s controller `1ce35acbcea86a5c` references Run clip `d16d7978234dacac`. Tempest Dragon’s prefab `18bf2a628a8b57e9` references `87fe363b358308d4` directly. Both run at 30 fps, through frames 40 and 44 respectively.

Effects 2145603 and 21457 supply the penalties in the enhanced pits. Sweep and Roar reduce both defenses by 20%. Slam reduces outgoing physical and magic damage by 15%. Each penalty lasts three seconds.

`web/assets/river-actions.js` records the animation and action lock, collision checks, per-target hit limit and damage multiplier for each attack. The exporter checks the opening and enhanced effects separately. It reads damage coefficients from byte 200 of the 1,048-byte records in `d87f9dff4a929959`.

| Attack | Opening action | Enhanced action | Collision checks |
| --- | --- | --- | --- |
| Overlord sweep | `97227c5c25477455` | `b4dfe634461d1b80` | 654 ms, then 500 ms later, one hit per target |
| Overlord slam | `54a03200e671d6f1` | `371996c10586aece` | 1,000 ms, three units forward |
| Tyrant slam | `e9aef71b1bb241b7` | `35822c3b47d91e52` | 1,500 ms |
| Tyrant roar | `092bafd8bb567b28` | `b6d6ac8c2454a2e1` | 1,100 ms, then every 528 ms for five or six total checks |

Overlord’s basic attacks use the single-target damage events in `33405741016d6cff` and `65c916f8d7a7c570` at 366 and 349 ms. Tyrant’s `38c5c758ea1cf8b3` and `eea2c4f53cdd9008` alternate through skill links 20681 and 20680. They use effect 21350 at 296 and 361 ms. Dark Tyrant’s `64a6474036bf15b0` and `320f33d9e0926a0d` link 20686 and 20685. Effect 21550 deals 80% of attack at 413 and 368 ms. Both pairs use a box three units wide and four deep, centered 1.5 units forward. A 300 ms window with a 500 ms interval gives one check. The unit records give both precursors and enhanced forms a 2,000 ms basic attack interval at byte 236.

Sweep has a radius and no sector parameters. The browser interprets this as a circle. For Tyrant’s slam, the V72 jump pair matches both the frame 44 landing and the enhanced weakness effect. The APK also contains 838 ms jumps (`df2c8b456d75914f` and `ca4f409358f8dd14`). The action assignment and the 1.67-unit offset measured from Tyrant’s skeleton remain estimates. These records cover the two river bosses before the Tempest stage.

Tempest Dragon’s `266d6aee544da6e0` and `a518ea9c17d58943` link skills 21006 and 21005. Effect 21650 hits at 505 and 451 ms in a five-unit square centered three units ahead and one unit to alternating sides. The dragon’s 1,500 ms interval matches its clip and skill link. The animation aligns the reach of `Bone_015` at frame 12 in Atk1 and `Bone_015_L` at frame 13 in Atk2 with those contacts.

The dragon’s Spell1 (`772b8678c59bd1a9`) uses effect 21652 at 838 ms for twice its attack plus a launch from 21653. Spell2 (`f4b0d2eb86cf00c3`) checks effect 21651 six times starting at 1,100 ms, spaced 528 ms apart. Each hit deals 60% of attack before mitigation. Both spells center on the dragon.

#### River boss passives

The actor’s passive slots at bytes 108 through 128 point into `cc02015efe411ace`. Overlord and Tyrant in both phases carry 50101, with a 6,000 ms cooldown and a path ending in `R87`. The action `bf061e1f0d158454` binds its origin to `refPos` and checks the attacker for Primal Bond effects 600123 and 600124. These effects last 90 seconds and reduce outgoing boss damage by 50% and 60% respectively.

The browser calls the counterattack **Thunder**. The ordinary contact uses 600154 at 1,400 ms with a radius of 2.4. The conditional track uses 600157 at 1,403 ms with a radius of 3.12. Both use 50% of the boss’s attack. The sound event is `Play_V72_SFX_Monster_Baojun_Thunder`. The browser interprets the conditional tracks as a wider strike against a bonded attacker and takes the first damaging hero hit after cooldown as the trigger. The exact trigger filters and the use of a shared warning ring remain approximations.

Tempest Dragon carries passive 500881. Actions `d0b3d2fc82813b1d` and `45eb940037dbcd7c` install listener 21556, which references 21555. That effect lasts 1,000 ms and has two −9,000 basis-point entries in the same fields used by healing reduction items. The browser applies it to the attacking hero on damage, including ability and pure damage. The dragon’s own action tracks use the 21650 family of hits.

Tempest Dragon’s claw, Slam and Roar use effects 21650–21652. All three have damage type 2 at byte 184, matching Lu Bu’s enchanted strikes. The other river bosses use physical damage on these attacks. The same flag drives forecasts and damage resolution.

#### Tyrant claw effects

Run `.work/env/bin/python tools/tyrant_swipes.py --check --apk HonorOfKings-12.1.1.10-EN.apk` to verify both basic attack effects. At the start of each attack the action creates a box centered 1.5 units forward and binds its effect to that box with a −0.4 offset. Both mobile tiers use the 55-vertex `xiaolong_zhuazi_01` mesh. The two 30 fps clips animate the color and texture offsets of the attached renderers for 15 and 21 samples. The second clip also targets two absent renderers, which the browser ignores.

LOD4 keeps the masked edge. LOD3 adds a second, darker pass with a texture alpha cutoff and a ground flash starting at 280 ms. The three detached 128 × 128 pixel streams are visual matches for `LLW_07_RM`, `LLW_07_RM_a` and `LLW_mask_RM`. The flash shares the halo used by Tyrant’s roar. The browser approximates shader blending and uses the recorded attack clock, facing and swing number when seeking.

#### Tyrant lightning

Effects 206903 and 206913 set a 90-second lifetime, three targets and a three-second cooldown. The hop actions give each jump 4,000 range. The exporter reads magic damage and level growth from 2069033 and 2069035 for Tyrant, and 2069133 and 2069135 for Dark Tyrant. The browser retains its current level scaling and combat timer. Dark Tyrant grants 1,000 basis points of movement speed from 20710041 and another 500 outside combat from 207100420.

`tools/skill_actions.py` checks four Reign records for effects 2069035 and 2069135. They bind the two actors selected by the buff to a 300 ms link at height 1.5 and start the impact and sound on contact. The actions establish no travel speed between victims. The browser keeps the existing three-target chain, four-unit search radius and three-second cooldown. It resolves all jumps on the simulation tick after the triggering hit.

`tools/reign.py` verifies that both link prefabs and the Eco impact contain only transforms. The browser uses its shared lightning meshes and the Tyrant halo texture for the higher tier’s 200 ms flash. The flash follows the APK size, color and opacity curves. Reduced motion skips it. New recordings store the two actor references as replay IDs along with the cooldown. Hidden actors and actors that have respawned stop moving the link.

#### Angela hit effects

Run `.work/env/bin/python tools/flame_hits.py --check --apk HonorOfKings-12.1.1.10-EN.apk` to verify the four hit actions, both mobile tiers of the three impact prefabs, the full Burning mark and their material references. The actions for basic attacks (`ff8991604dcd7e31`), Barrage (`820bcbe4705acd79`), Cinders (`ad0fa568df9fe29e`) and Brilliance (`0aa8a68178911b10`) pair their sound cues with target effects one unit above the ground. The browser selects the flying star variant for Barrage. Its 300 ms emitter plays at triple speed. LOD4 adds a short fire burst. The other hits use three flames each, with a 4 × 4 sheet in LOD3 and 3 × 3 in LOD4. The low-tier beam has its own color curve.

The two `Anqila_buff_10` prefabs place a stationary rim at the mark. The renderer uses the material gain and particle opacity with a white ring as a visual match. The detached mask is unconfirmed. The other pixel streams are also visual matches. The browser estimates the velocity damping, random distribution and blending. A 24–36 pixel mark and collision checks against other labels keep it readable on small screens.

#### Storm Awakening

Slots 944–946 of `d35a73e1a13e5716` select 600141, 600656 and 6006560. The shield starts at 20% of maximum HP, gains 1.5 percentage points every 30 seconds after minute 20 and stops at 50% at minute 30. The marker lasts 90 seconds. Passive 50092 sets the five-second refill delay.

The regular action `34f5d0ffa6402db8` applies 600144 twice and 600142 once across three target filters. The browser interprets the two 20% contacts as monster and minion groups and the 200 basis-point contact as the hero group. The formats match Arthur’s Judgment and Dian Wei’s Fury respectively. Only the winter variant 900600142 carries the extra slow.

### Shadow Path

The English Shadow Overlord entry with `{900013}` in package 2000000000, record `3cd364534e742e9d`, gives the minion sweep damage, split gold, summon timer, path duration and damage modifiers. Its companion entry gives the 0.5-second freeze. The exporter reads both into `river-actions.js`. The browser uses the same four-unit radius for the freeze and minion sweep and treats immunity at first contact as protection for the whole pass. These contact rules remain estimates.

### Tempest Vanguard

Tempest Vanguard actor 60231 carries passive 501030. Both `4bb8803bf9572557` and `bec0b68daca297a7` install 20691111, adding 2,000 to the base 6,000 attack range. Effect 602310 protects the attacker from control for 3,200 ms. The lightning impact applies 20676, which disrupts a tower for 3,200 ms. The attack alternation and one disruption per tower per Vanguard remain browser assumptions.

Four actions in the supplied APK pair `Play_fengbaobaojun_Buff` with `xiaolong_buff_002`. Their one-second effect attaches to the victim at height 0.7. The circular search has an eight-unit radius. Its 500 ms scan refers to a follow-up trigger, so it does not establish the damage interval. The browser keeps the provisional three-second cooldown and uses the Tyrant thunder cue.

`tools/awakening.py` checks both mobile tiers. The 300 ms vertical strike uses the same material and six-frame sheet as Spark. A second emitter adds two bursts at 0 and 100 ms plus ten particles per second. The separate nine-frame texture stream is a visual match. The browser approximates the stretched particle directions and seeds the bursts for repeatable playback. Reduced motion keeps a single fading frame. New recordings keep the target ID and life so later sparks cannot follow a respawn.

#### Fire Falcon

The 5v5 map has a single-spawn Farm Lane actor 164101 at 30 seconds. The browser maps its visible gust to the APK’s Alert Wind action (`f39107ab41924eb8`, effect 1641010). That record starts a warning immediately, checks a four-unit circle at 700 ms, releases the action lock at 900 ms and sets a 1,530 ms Spell1 track. The detailed BlueBird prefab (`fec94daf6cbfaf41`) references Spell1 (`ded475038c4cdb4a`). Both WebGL models use its 113 tracks. The browser fits the 33 playable frame intervals to the recorded duration and lets movement interrupt the recovery after the lock.

The wind hit action (`c4f12094b6f7205a`) aligns displacement, control lock and the target’s Stun animation for 300 ms. The browser applies control resistance to that duration. The assignment of the warned sweep to this bird is inferred. The APK also has a wind action without the advance warning (`7017541e02acdfc3`) with a five-unit radius and 400 ms contact. The exporter follows the warning prefab (`9cbac5140e709a03`) to controller `59ae9984ebcfd21a` and clip `eb6d4c0ed91f31a6`. The browser draws the two animated layers as rings, using the extracted scale, opacity and color curves. Ring widths and the fit to the gameplay boundary are browser estimates.

The PVP_16 scene (`1cd66375ce632345`) links the active Falcon to a six-vertex RangePolygon. The Teleportation Sprite’s spawn order 704 links actor 16411 to PortalEntryArea 243. Its radius is 3,000 in the scene’s fixed-point units. Both scene anchors lie outside the browser’s playable banks. The browser moves the Falcon’s patrol and opening gust inward together. It centers the Sprite on the portal trigger and moves the full circle onto reachable ground.

Unit table `03ce4d2871099f4d` assigns both actors growth group 171 in `49b9dd387b5b765b`. The browser fixes HP and defenses at spawn and calculates gold and XP at defeat. The Sprite’s spawner starts at 60 seconds, repeats after 60 seconds and has InvalidTime 240,000 ms with KillCurrentWhenSwitch off. The browser treats the cutoff as exclusive and leaves an existing Sprite alive. The spawner does not establish when the portal itself closes.

To verify skill and attack timings on their own, [install the export tools](#install-the-export-tools) and run this check from the repository root.

```sh
.work/env/bin/python tools/skill_actions.py --check --apk HonorOfKings-12.1.1.10-EN.apk
```

The check compares the exported records with the action files in the supplied APK. A successful run exits silently. If you already unpacked the same version into `.work/raw/0`, omit `--apk HonorOfKings-12.1.1.10-EN.apk` to use that cache. Matching these records verifies the source timings. Movement, targeting and damage still need [simulation and browser tests](testing.md).

### Health bars

`tools/unit_bars.py` reads the Soldier, SuperSoldier, AnYingXianFeng, Organ and Base prefabs in the supplied APK. It restores rotated sprites from the atlas UVs and mirrors the sliced frames once at export. The browser loads the resulting `unit-bars.png` alongside `bars.png`. Run the check above to compare the generated pixels, sizes, icon offsets and source hashes.

### Skill upgrades

`tools/skill_actions.py` exports `web/assets/hero-skill-stats.js` from the supplied APK. The 960-byte actor records in `02cdbf7c50706834` supply the level curves and skill slots. Base HP, HP recovery, attack, armor and magic defense are at offsets 92, 96, 104, 112 and 116. Their growth values at 144, 100, 148, 156 and 160 use ten-thousandths. Movement speed at 124 uses tenths. Attack speed at 132 uses hundredths of a percentage point and growth at 128 uses millionths. Resource type 0 at 500 identifies mana. Its capacity is at 512, growth at 516, recovery at 524 and recovery growth at 528. The last three use ten-thousandths.

The actor records store critical chance at 136 and bonus critical damage at 140 in basis points. Wukong has 2,000 and 5,000 respectively. Hero 116 has 0 and 2,500. Their 150% and 125% critical multipliers agree with the English skill tips when the stored bonus is added to normal damage. The other playable heroes have 0 and 8,500. This interpretation prioritizes combat data over the conflicting comparison in Wukong’s tip.

Actor byte 81 distinguishes melee (1) from ranged (2) for the 21 playable heroes. The browser reads ordinary melee targeting reach from offset 244 of the attack skill, in thousandths of a map unit. This field distinguishes Wuyan’s replacement hammer (11703) and Kaizer’s armored swings (19304–19306) from their ordinary chains even when offset 236 is identical. Wuyan’s dash actions explicitly swap 11700 for 11703. Kaizer’s effects 193360 and 193370 switch to 19304 and back to 19300. Dian Wei’s cleave (12903) adds exactly six 350-unit steps to his ordinary 2800. These targeting distances have not been measured in the Android client.

The distance at offset 248 exceeds the one at 244 by 1200 across all ten ordinary melee chains, including Wuyan’s hammer, Kaizer’s armor and the targeted follow-ups below. The exporter checks this difference across the skill variants. The browser interprets it as the distance an already locked target may move beyond weapon reach before contact. This interpretation needs Android confirmation. The extra 1.2 map units apply only after windup starts. For a lunge, the game measures from the landing using the weapon range at windup. Secondary targets use the action’s own contact shape. Area attacks such as Dian Wei’s charged cleave and Ying’s Spear Will check their own areas.

In the combat effect table `d87f9dff4a929959`, Magma Slam uses three separate physical damage rows (105200–105202). The two inner rows each add 162 base damage and 32 per additional rank. All three have the same contact time in `058a82b97748a383`. The browser sums the applicable rows before resolving a single shield and damage check.

The two damage tracks in Souleater’s `783f7ce00aed9890` both apply shield 123220. Its duration at byte 160 is 4,100 ms. The five-second visual curve does not determine how long the shield absorbs damage. The shield can stack three times. Bytes 228 and 232 give the spend and healing ratios in basis points. Souleater and Magma Slam (105250) store their bonus HP coefficients as 16-bit values at offset 260, followed by attribute 1312.

The ground placement limit comes from four matching distances at offsets 236, 240, 244 and 248 of the skill row in `d98d347e2b0c0ac5`. Lian Po (10530, 10539) has 5 units, Xiao Qiao (10620) has 8, and Wang Zhaojun (15210, 15220, 15230) has 8.5. Garuda (11010) and Luban (11210) have 9 units, Hou Yi (16920) has 10, and both Lu Bu variants (12330, 12331) have 12. These distances locate the center. The action tracks determine damage radii and movement timing. Lian Po and Hou Yi have different values at offset 268, so the browser uses the four agreeing entries for these skills. This interpretation still needs comparison with an Android match.

The ultimate skill rows for Arthur (16630) and Dian Wei (12930) in `d98d347e2b0c0ac5` give 6000 at offsets 236, 240, 244 and 248. Both heroes select targets within six units. The action tracks separately define the stopping distance and the seal or strike area. In `d87f9dff4a929959`, row 166300 scales in whole percentages of maximum HP. Dian Wei’s 129301 links to 129302, which uses basis points for the extra true damage. Whirling Strike reads total attack at offset 200. Dian Wei’s three attacks scale with bonus attack at offset 224.

For enhanced attacks, offsets 236 and 244 agree on 6000 for Arthur (16603), 5000 for Wukong (16703–16705) and 4000 for Kaizer (19303 and 19307). These values set the targeting radius. Movement has separate parameters. The browser interprets the signed −600 in Wukong’s targeted movement as a stop 0.6 map units before the target. The search for a nearby clear landing on blocked terrain is an approximation.

Ying’s Spear Will records 53803–53805 point to A4–A6 and match the action IDs in their CallActorUseSkillFinish events. Offsets 236, 240, 244 and 268 agree within each record, giving aim distances of 10, 7 and 11.5 units. For target acquisition the browser caps the first two at the front edge of their damage boxes (3.5 and 7 units). The moving Wildfire wave stops at 11.5. Bytes 288–290 are 0, 3, 2 for all three forms and 1, 1, 2 for ordinary attacks. Allowing a deliberate Attack tap without a target and choosing movement or facing for that tap are browser interpretations of this difference. The records alone do not establish the mobile input rules.

Ranged attack limits use the matching distances at 236 and 244 of the linked skill in thousandths of a map unit. Wang Zhaojun’s third shot uses 15202. Devara’s basic skills replace 53700 with 53709. In the 1,048-byte records of `cdd4c006bfc378ae`, passive effect 537703 and ultimate effect 537360 point at 53709 and 53705 respectively. The browser uses the latter for the longer reach of an empowered attack during Legacy. This mapping is inferred from the effect links and has not been timed on Android.

The basic attack ID at offset 200 points to a skill with a base interval in milliseconds at offset 192. The exporter checks the ordinary chains for Luban, Dian Wei and Wang Zhaojun and reads separate intervals for the cleave (12903) and icicle volley (15202). Luban’s barrage follows the three-shot action recovery.

For each playable hero the exporter reads skill IDs at bytes 220, 240 and 260. Luban’s second slot points to 11230 and the third to 11220. Gao’s third slot is the automatically learned Shadow (15330). Strike (15331) comes from byte 280 and occupies the third upgrade button in the browser.

The 1,088-byte skill rows in `d98d347e2b0c0ac5` give the base cooldown at byte 192 and signed change per rank at 340, in milliseconds. The browser adds the increment at byte 332 to the mana cost at byte 328 for each rank after the first. Fifteen skills have an increasing MP cost. Both Lu Bu leap rows (12330 and 12331) have a 50,000 ms cooldown with zero rank change. Shadow has 24,000 ms with zero change. Existing cooldown modifiers on ordinary casts still apply.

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

### Recall progress

`tools/battle_info.py --check` reads `Form_Battle/Center/GoBackProcessBar` from the supplied APK. It checks the 1136 × 640 reference canvas, the label’s position and color, the frame’s slice borders and the horizontal fill direction. The 338 × 16 frame stretches an 8 × 16 atlas crop. The fill clips the 340 × 16 `Battle_BackBar` sprite from the left.

The sprite reference identifies the texture and its dimensions. Of four equal-size pixel streams, the blue ornamental strip was selected by visual comparison. The manifest records this as a visual match. The check decodes that ETC2 stream and compares every pixel with `return-fill.png`.

The desktop HUD uses the original vertical anchor when the controls leave enough room. Short screens keep the strip above the touch controls. The countdown, orange warning tint and reuse for Teleport and the lane portal are browser adaptations.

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

The full audit also checks the stop times for all 608 actor clips in `tools/clips.json`. Each compressed track has a sample beyond its recorded end. The raw JSON keeps that sample for comparison. The browser and weapon sampling tool use the inclusive last frame in `web/assets/actor-frames.js`. For instance, Hou Yi runs through frames 0 to 22 in 22 intervals at 30 fps. After changing motion data, run `.work/env/bin/python tools/hero_motion.py --sync` and then `node tools/shot-origins.mjs`.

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
