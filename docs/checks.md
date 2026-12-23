# Tests by feature

[Game guides](README.md) · [Test setup](testing.md) · [Browser checks](testing.md#browser-checks)

Find the tests for a game mechanic below. The [browser checklist](testing.md#lobby-and-draft) covers shared screens and the [performance guide](testing.md#live-performance) covers measurements.

The links open the test files. Run **Simulation** entries with `node tools/test.mjs tests/vision.test.js`. For **Browser** entries, [start the server](testing.md#browser-checks) and use `node tests/practice.cjs`. Substitute the linked filename in either command.

[Lobby and draft](#lobby-and-draft) · [Controls](#controls) · [Heroes](#heroes) · [Battle](#battle) · [Equipment](#equipment) · [Map](#map) · [Team play](#team-play) · [Reports](#reports) · [Rendering](#rendering)

## Lobby and draft

| Topic | Simulation | Browser |
| --- | --- | --- |
| [Practice and the lobby](setup.md#practice-and-the-lobby) | [change-hero](../tests/change-hero.test.js) · [pit-guide](../tests/pit-guide.test.js) · [practice](../tests/practice.test.js) · [skill-combos](../tests/skill-combos.test.js) | [change-hero](../tests/change-hero.cjs) · [mirror](../tests/mirror.cjs) · [pit-guide](../tests/pit-guide.cjs) · [practice-aim](../tests/practice-aim.cjs) · [practice](../tests/practice.cjs) · [skill-combos](../tests/skill-combos.cjs) |
| [Hero gallery](setup.md#hero-gallery) | [gallery](../tests/gallery.test.js) | [card-picker](../tests/card-picker.cjs) · [gallery](../tests/gallery.cjs) |
| [Loadouts](setup.md#loadouts) | [loadouts](../tests/loadouts.test.js) · [popular-loadouts](../tests/popular-loadouts.test.js) | [loadouts](../tests/loadouts.cjs) · [popular-loadouts](../tests/popular-loadouts.cjs) |
| [Hero selection and team chat](setup.md#hero-selection-and-team-chat) | — | [select-chat](../tests/select-chat.cjs) |
| [Lane preferences and bot loadouts](setup.md#lane-preferences-and-bot-loadouts) | [lane-guide](../tests/lane-guide.test.js) · [player-swap](../tests/player-swap.test.js) · [prepick](../tests/prepick.test.js) · [role-opening](../tests/role-opening.test.js) · [skill-order](../tests/skill-order.test.js) | [lane-guide](../tests/lane-guide.cjs) · [player-swap](../tests/player-swap.cjs) · [prepick](../tests/prepick.cjs) · [role-opening](../tests/role-opening.cjs) · [skill-order](../tests/skill-order.cjs) · [team-picker](../tests/team-picker.cjs) |
| [Draft](setup.md#draft) | [ban-pick](../tests/ban-pick.test.js) · [match-confirm](../tests/match-confirm.test.js) · [wanted](../tests/wanted.test.js) | [ban-attacks](../tests/ban-attacks.cjs) · [ban-display](../tests/ban-display.cjs) · [ban-pick-clock](../tests/ban-pick-clock.cjs) · [ban-pick-find](../tests/ban-pick-find.cjs) · [ban-pick-layout](../tests/ban-pick-layout.cjs) · [ban-pick](../tests/ban-pick.cjs) · [ban-presets](../tests/ban-presets.cjs) · [ban-preview](../tests/ban-preview.cjs) · [help-ban](../tests/help-ban.cjs) · [help-pick](../tests/help-pick.cjs) · [match-confirm](../tests/match-confirm.cjs) · [wanted](../tests/wanted.cjs) |
| [Common skills](setup.md#common-skills) | [common](../tests/common.test.js) · [spellbook](../tests/spellbook.test.js) | [common](../tests/common.cjs) · [spellbook](../tests/spellbook.cjs) |
| [Match entry and hero cards](setup.md#match-entry-and-hero-cards) | [loading-cheer](../tests/loading-cheer.test.js) · [selection-fit](../tests/selection-fit.test.js) | [canvas-entry](../tests/canvas-entry.cjs) · [hero-grid](../tests/hero-grid.cjs) · [lineup-inspect](../tests/lineup-inspect.cjs) · [lineup-models](../tests/lineup-models.cjs) · [loading-cheer](../tests/loading-cheer.cjs) · [selection-fit](../tests/selection-fit.cjs) · [team-stage](../tests/team-stage.cjs) |

## Controls

| Topic | Simulation | Browser |
| --- | --- | --- |
| [Keyboard and mouse](controls.md#keyboard-and-mouse) | [match-keys](../tests/match-keys.test.js) | [azerty](../tests/azerty.cjs) · [key-editor](../tests/key-editor.cjs) |
| [Desktop combat](controls.md#desktop-combat) | — | [attack-move](../tests/attack-move.cjs) · [live-skill-ranks](../tests/live-skill-ranks.cjs) · [teleport](../tests/teleport.cjs) |
| [Desktop casting modes](controls.md#desktop-casting-modes) | — | [click-cast](../tests/click-cast.cjs) · [hero-casting](../tests/hero-casting.cjs) · [quick-cast](../tests/quick-cast.cjs) |
| [Walking and queued routes](controls.md#walking-and-queued-routes) | [movement-input](../tests/movement-input.test.js) · [navigation](../tests/navigation.test.js) · [navmesh](../tests/navmesh.test.js) | [map-walk](../tests/map-walk.cjs) · [movement-input](../tests/movement-input.cjs) |
| [Slide between attack buttons](controls.md#slide-between-attack-buttons) | [attack-input](../tests/attack-input.test.js) | [attack-override](../tests/attack-override.cjs) · [attack-settings](../tests/attack-settings.cjs) |
| [Tap enemy health bars](controls.md#tap-enemy-health-bars) | [bar-contacts](../tests/bar-contacts.test.js) | [touch-bars](../tests/touch-bars.cjs) |
| [Aiming and targeting](controls.md#aiming-and-targeting) | [attack-range](../tests/attack-range.test.js) | [attack-range](../tests/attack-range.cjs) · [health-loss](../tests/health-loss.cjs) · [shields](../tests/shields.cjs) |
| [Precise basic attacks](controls.md#precise-basic-attacks) | [precision](../tests/precision.test.js) · [target-rings](../tests/target-rings.test.js) | [precision](../tests/precision.cjs) · [casting methods](../tests/precision-modes.cjs) · [ground-rings](../tests/ground-rings.cjs) · [target-rings](../tests/target-rings.cjs) |
| [Common skills and movement](controls.md#common-skills-and-movement) | [control](../tests/control.test.js) · [flash-combo](../tests/flash-combo.test.js) · [skill-buffer](../tests/skill-buffer.test.js) | [area-spells](../tests/area-spells.cjs) · [buff-spells](../tests/buff-spells.cjs) · [control](../tests/control.cjs) · [flash-direction](../tests/flash-direction.cjs) · [flash](../tests/flash.cjs) · [skill-buffer](../tests/skill-buffer.cjs) |
| [Movement joystick](controls.md#movement-joystick) | [joystick](../tests/joystick.test.js) | [battle-multitouch](../tests/battle-multitouch.cjs) · [follow-stick](../tests/follow-stick.cjs) · [joystick](../tests/joystick.cjs) · [steering under load](../tests/steering-load.cjs) · [viewport-gestures](../tests/viewport-gestures.cjs) |
| [Skill upgrades](controls.md#skill-upgrades) | — | [upgrade-input](../tests/upgrade-input.cjs) |
| [Skill aim](controls.md#skill-aim) | [aim](../tests/aim.test.js) · [skill-indicators](../tests/skill-indicators.test.js) | [aim](../tests/aim.cjs) · [cone-aim](../tests/cone-aim.cjs) · [skill-indicators](../tests/skill-indicators.cjs) |
| [Skill direction and touch controls](controls.md#skill-direction-and-touch-controls) | [dash](../tests/dash.test.js) · [skill-wheel](../tests/skill-wheel.test.js) | [skill-wheel](../tests/skill-wheel.cjs) |

## Heroes

| Topic | Simulation | Browser |
| --- | --- | --- |
| [Hero viewer and skill previews](heroes.md#hero-viewer-and-skill-previews) | [entrance](../tests/entrance.test.js) · [skill-preview](../tests/skill-preview.test.js) · [stage-effects](../tests/stage-effects.test.js) | [entrance](../tests/entrance.cjs) · [hero-actions](../tests/hero-actions.cjs) · [hero-viewer](../tests/hero-viewer.cjs) · [skill-preview](../tests/skill-preview.cjs) · [stage-effects](../tests/stage-effects.cjs) |
| [Sound effects and hero voices](assets.md#sound-effects-and-hero-voices) | [audio](../tests/audio.test.js) | [audio](../tests/audio.cjs) · [combat-audio](../tests/combat-audio.cjs) · [voices](../tests/voices.cjs) · [live-calls](../tests/live-calls.cjs) |
| [Attack previews and controls](heroes.md#attack-previews-and-controls) | [contact](../tests/contact.test.js) | [attack-preview](../tests/attack-preview.cjs) · [contact-preview](../tests/contact-preview.cjs) · [contact](../tests/contact.cjs) · [shot-stage](../tests/shot-stage.cjs) |
| [Stats and attack timing](heroes.md#stats-and-attack-timing) | — | [attack-limits](../tests/attack-limits.cjs) |
| [Status effects](heroes.md#status-effects) | — | [frozen-reflection](../tests/frozen-reflection.cjs) |
| [Angela](heroes.md#angela) | [flame-motion](../tests/flame-motion.test.js) | [angela](../tests/angela.cjs) · [flame-motion](../tests/flame-motion.cjs) |
| [Arthur](heroes.md#arthur) | [arthur](../tests/arthur.test.js) · [excalibur](../tests/excalibur.test.js) · [valiant](../tests/valiant.test.js) · [weapon-swings](../tests/weapon-swings.test.js) · [whirl](../tests/whirl.test.js) | [arthur](../tests/arthur.cjs) · [combat-stats](../tests/combat-stats.cjs) · [valiant](../tests/valiant.cjs) · [whirl](../tests/whirl.cjs) |
| [Cai Yan](heroes.md#cai-yan) | [cai-yan](../tests/cai-yan.test.js) · [note-trail](../tests/note-trail.test.js) · [song-frame](../tests/song-frame.test.js) | [cai-yan](../tests/cai-yan.cjs) · [note-trail](../tests/note-trail.cjs) · [song-frame](../tests/song-frame.cjs) |
| [Consort Yu](heroes.md#consort-yu) | [consort-yu](../tests/consort-yu.test.js) · [oak-motion](../tests/oak-motion.test.js) · [vault-shot](../tests/vault-shot.test.js) · [yu-winds](../tests/yu-winds.test.js) | [consort-yu](../tests/consort-yu.cjs) · [oak-flash](../tests/oak-flash.cjs) · [oak-motion](../tests/oak-motion.cjs) · [yu-recovery](../tests/yu-recovery.cjs) |
| [Daji](heroes.md#daji) | [daji-motion](../tests/daji-motion.test.js) | [daji-motion](../tests/daji-motion.cjs) · [daji](../tests/daji.cjs) |
| [Devara](heroes.md#devara) | [devara-attacks](../tests/devara-attacks.test.js) · [devara-motion](../tests/devara-motion.test.js) · [garuda-devara](../tests/garuda-devara.test.js) · [judgment](../tests/judgment.test.js) | [devara-actions](../tests/devara-actions.cjs) · [devara-light](../tests/devara-light.cjs) · [devara](../tests/devara.cjs) · [divine](../tests/divine.cjs) · [hero-reflection](../tests/hero-reflection.cjs) · [judgment](../tests/judgment.cjs) · [thunder-rates](../tests/thunder-rates.cjs) |
| [Dian Wei](heroes.md#dian-wei) | [dian-motion](../tests/dian-motion.test.js) · [dian-wei](../tests/dian-wei.test.js) | [dian-cues](../tests/dian-cues.cjs) · [dian-wei](../tests/dian-wei.cjs) |
| [Gao Changgong](heroes.md#gao-changgong) | [gao](../tests/gao.test.js) · [shadow-warning](../tests/shadow-warning.test.js) · [sling](../tests/sling.test.js) · [strike-blades](../tests/strike-blades.test.js) | [double-vision](../tests/double-vision.cjs) · [gao](../tests/gao.cjs) · [shadow-ranks](../tests/shadow-ranks.cjs) · [shadow-warning](../tests/shadow-warning.cjs) · [sling](../tests/sling.cjs) |
| [Garuda](heroes.md#garuda) | [garuda-flight](../tests/garuda-flight.test.js) · [garuda-formation](../tests/garuda-formation.test.js) · [garuda-motion](../tests/garuda-motion.test.js) | [canvas-stage](../tests/canvas-stage.cjs) · [garuda-motion](../tests/garuda-motion.cjs) · [garuda](../tests/garuda.cjs) |
| [Hou Yi](heroes.md#hou-yi) | [bow-impacts](../tests/bow-impacts.test.js) · [hou-yi](../tests/hou-yi.test.js) | [afterglow](../tests/afterglow.cjs) · [bow-impacts](../tests/bow-impacts.cjs) · [bow-preview](../tests/bow-preview.cjs) · [hou-yi](../tests/hou-yi.cjs) |
| [Kaizer](heroes.md#kaizer) | [kaizer-motion](../tests/kaizer-motion.test.js) · [kaizer](../tests/kaizer.test.js) · [warrior](../tests/warrior.test.js) | [hero-materials](../tests/hero-materials.cjs) · [kaizer](../tests/kaizer.cjs) |
| [Lian Po](heroes.md#lian-po) | [battle-spirit](../tests/battle-spirit.test.js) · [lian-po](../tests/lian-po.test.js) · [magma](../tests/magma.test.js) · [tremor](../tests/tremor.test.js) | [battle-spirit](../tests/battle-spirit.cjs) · [burst-ram](../tests/burst-ram.cjs) · [lian-po](../tests/lian-po.cjs) · [magma](../tests/magma.cjs) · [spirit-preview](../tests/spirit-preview.cjs) · [tremor](../tests/tremor.cjs) |
| [Liu Shan](heroes.md#liu-shan) | [liu-shan](../tests/liu-shan.test.js) | [liu-recovery](../tests/liu-recovery.cjs) · [liu-shan](../tests/liu-shan.cjs) · [mech-spin](../tests/mech-spin.cjs) |
| [Lu Bu](heroes.md#lu-bu) | [halberd-arena](../tests/halberd-arena.test.js) · [halberd-attacks](../tests/halberd-attacks.test.js) · [halberd-enchant](../tests/halberd-enchant.test.js) · [halberd-trails](../tests/halberd-trails.test.js) · [lu-bu](../tests/lu-bu.test.js) · [soul-shield](../tests/soul-shield.test.js) | [halberd-attacks](../tests/halberd-attacks.cjs) · [halberd-enchant](../tests/halberd-enchant.cjs) · [lu-bu-flash](../tests/lu-bu-flash.cjs) · [lu-bu-mirror](../tests/lu-bu-mirror.cjs) · [lu-bu](../tests/lu-bu.cjs) |
| [Luban No.7](heroes.md#luban-no7) | [luban](../tests/luban.test.js) | [air-support](../tests/air-support.cjs) · [luban](../tests/luban.cjs) |
| [Sun Bin](heroes.md#sun-bin) | [bar-recording](../tests/bar-recording.test.js) · [sun-bin](../tests/sun-bin.test.js) | [sun-bin](../tests/sun-bin.cjs) |
| [Wang Zhaojun](heroes.md#wang-zhaojun) | [winter-layers](../tests/winter-layers.test.js) · [zhaojun](../tests/zhaojun.test.js) | [winter-motion](../tests/winter-motion.cjs) · [zhaojun](../tests/zhaojun.cjs) |
| [Wukong](heroes.md#wukong) | [jungle-opening](../tests/jungle-opening.test.js) · [vault-particles](../tests/vault-particles.test.js) · [wukong-double](../tests/wukong-double.test.js) · [wukong](../tests/wukong.test.js) | [cudgel](../tests/cudgel.cjs) · [staff-contact](../tests/staff-contact.cjs) · [staff-power](../tests/staff-power.cjs) · [staff-preview](../tests/staff-preview.cjs) · [vault-particles](../tests/vault-particles.cjs) · [wukong-detail](../tests/wukong-detail.cjs) · [wukong-double](../tests/wukong-double.cjs) · [wukong](../tests/wukong.cjs) |
| [Wuyan](heroes.md#wuyan) | [wuyan](../tests/wuyan.test.js) | [hammer-dash](../tests/hammer-dash.cjs) · [hammer-preview](../tests/hammer-preview.cjs) · [wuyan-warning](../tests/wuyan-warning.cjs) · [wuyan](../tests/wuyan.cjs) |
| [Xiao Qiao](heroes.md#xiao-qiao) | [fan-motion](../tests/fan-motion.test.js) · [qiao-wind](../tests/qiao-wind.test.js) | [fan-motion](../tests/fan-motion.cjs) · [xiao-qiao](../tests/xiao-qiao.cjs) |
| [Ying](heroes.md#ying) | [cloudchaser](../tests/cloudchaser.test.js) · [spear-will](../tests/spear-will.test.js) · [starburn](../tests/starburn.test.js) · [ying-motion](../tests/ying-motion.test.js) · [ying](../tests/ying.test.js) | [charge-input](../tests/charge-input.cjs) · [cloudchaser](../tests/cloudchaser.cjs) · [spear-preview](../tests/spear-preview.cjs) · [spear-will](../tests/spear-will.cjs) · [starburn](../tests/starburn.cjs) · [ying-aim](../tests/ying-aim.cjs) · [ying](../tests/ying.cjs) |

## Battle

| Topic | Simulation | Browser |
| --- | --- | --- |
| [Match settings and health warnings](battle.md#match-settings-and-health-warnings) | [charge-path](../tests/charge-path.test.js) · [charge-timer](../tests/charge-timer.test.js) · [health-warning](../tests/health-warning.test.js) · [protection-frames](../tests/protection-frames.test.js) | [elevation](../tests/elevation.cjs) · [health-warning](../tests/health-warning.cjs) · [protection-frames](../tests/protection-frames.cjs) |
| [Mobile messages and health bars](rendering.md#combat-text-stun-and-defeat) | [health](../tests/health.test.js) · [unit-bars](../tests/unit-bars.test.js) | [mobile-bars](../tests/mobile-bars.cjs) · [mobile-messages](../tests/mobile-messages.cjs) · [unit-bars](../tests/unit-bars.cjs) · [bar-targeting](../tests/bar-targeting.cjs) |
| [Effect details](battle.md#effect-details) | [status-list](../tests/status-list.test.js) | [status-ui](../tests/status-ui.cjs) · [effect-pages](../tests/effect-pages.cjs) |
| [Healing Dew](battle.md#healing-dew) | — | [dew-visuals](../tests/dew-visuals.cjs) |
| [Spawn and recall](battle.md#spawn-and-recall) | [fountain](../tests/fountain.test.js) · [healing](../tests/healing.test.js) · [platforms](../tests/platforms.test.js) · [recovery](../tests/recovery.test.js) · [spawn](../tests/spawn.test.js) | [healing](../tests/healing.cjs) · [recovery](../tests/recovery.cjs) · [spawn](../tests/spawn.cjs) |
| [Arcana and attributes](battle.md#arcana-and-attributes) | [arcana](../tests/arcana.test.js) | [arcana](../tests/arcana.cjs) · [attributes](../tests/attributes.cjs) · [travel](../tests/travel.cjs) |
| [Lane rewards](battle.md#lane-rewards) | [farming](../tests/farming.test.js) · [last-hit](../tests/last-hit.test.js) · [minions](../tests/minions.test.js) · [opening-income](../tests/opening-income.test.js) | [last-hit](../tests/last-hit.cjs) |

## Equipment

| Topic | Simulation | Browser |
| --- | --- | --- |
| [Buying and planning](equipment.md#buying-and-planning) | [gear-report](../tests/gear-report.test.js) · [hud](../tests/hud.test.js) · [key-equipment](../tests/key-equipment.test.js) · [shop-layout](../tests/shop-layout.test.js) | [gear-report](../tests/gear-report.cjs) · [key-equipment](../tests/key-equipment.cjs) · [quick-options](../tests/quick-options.cjs) · [shop-layout](../tests/shop-layout.cjs) · [shop-presets](../tests/shop-presets.cjs) |
| [Automatic purchases](equipment.md#automatic-purchases) | [auto-buy](../tests/auto-buy.test.js) | [auto-buy](../tests/auto-buy.cjs) · [quick-input](../tests/quick-input.cjs) · [purchase-confirmation](../tests/purchase-confirmation.cjs) |
| [Item effects and exchanges](equipment.md#item-effects-and-exchanges) | [active-items](../tests/active-items.test.js) · [boots](../tests/boots.test.js) · [defense-items](../tests/defense-items.test.js) · [magic-items](../tests/magic-items.test.js) · [weapons](../tests/weapons.test.js) | [active-items](../tests/active-items.cjs) · [boots](../tests/boots.cjs) · [defense-items](../tests/defense-items.cjs) · [magic-items](../tests/magic-items.cjs) · [weapons](../tests/weapons.cjs) |
| [Roaming and support](equipment.md#roaming-and-support) | [item-effects](../tests/item-effects.test.js) · [moonguard](../tests/moonguard.test.js) · [roaming](../tests/roaming.test.js) | [defensive-actives](../tests/defensive-actives.cjs) · [item-effects](../tests/item-effects.cjs) · [lane-coins](../tests/lane-coins.cjs) · [minimap](../tests/minimap.cjs) · [moonguard](../tests/moonguard.cjs) · [roam-aura](../tests/roam-aura.cjs) · [roaming](../tests/roaming.cjs) |
| [Magic and defense](equipment.md#magic-and-defense) | — | [frost-items](../tests/frost-items.cjs) |
| [Execute timing](equipment.md#execute-timing) | — | [execute](../tests/execute.cjs) |
| [Jungle equipment and Smite](equipment.md#jungle-equipment-and-smite) | [jungle](../tests/jungle.test.js) · [hunting](../tests/hunting.test.js) | [jungle](../tests/jungle.cjs) · [hunting](../tests/hunting.cjs) · [jungle-hud](../tests/jungle-hud.cjs) · [smite-release](../tests/smite-release.cjs) |

## Map

| Topic | Simulation | Browser |
| --- | --- | --- |
| [Jungle camps](map.md#jungle-camps) | [azure](../tests/azure.test.js) · [jungle-guard](../tests/jungle-guard.test.js) | [golem-buffs](../tests/golem-buffs.cjs) · [monster-motion](../tests/monster-motion.cjs) · [monster-loading](../tests/monster-loading.cjs) |
| [Golems and growth](map.md#golems-and-growth) | [camp-guide](../tests/camp-guide.test.js) · [camp-strike](../tests/camp-strike.test.js) · [crimson](../tests/crimson.test.js) · [monster-motion](../tests/monster-motion.test.js) | [camp-guide](../tests/camp-guide.cjs) · [crimson-travel](../tests/crimson-travel.cjs) |
| [Tower behavior](map.md#tower-behavior) | [structure-light](../tests/structure-light.test.js) | [base-defense](../tests/base-defense.cjs) · [structure-light](../tests/structure-light.cjs) · [structures](../tests/structures.cjs) · [tower-armor](../tests/tower-armor.cjs) |
| [Tower attacks and warnings](map.md#tower-attacks-and-warnings) | [tower-shots](../tests/tower-shots.test.js) | [tower-hit](../tests/tower-hit.cjs) · [tower-protection](../tests/tower-protection.cjs) · [tower-shots](../tests/tower-shots.cjs) |
| [River objectives and portal](map.md#river-objectives-and-portal) | [falcon](../tests/falcon.test.js) · [field-recording](../tests/field-recording.test.js) · [portal](../tests/portal.test.js) · [teleport](../tests/teleport.test.js) | [portal](../tests/portal.cjs) · [river-steal](../tests/river-steal.cjs) |
| [Overlord, Tyrant and Tempest Dragon](map.md#overlord-tyrant-and-tempest-dragon) | [river-attacks](../tests/river-attacks.test.js) · [shadow](../tests/shadow.test.js) | [river-attacks](../tests/river-attacks.cjs) · [shadow](../tests/shadow.cjs) |

## Team play

| Topic | Simulation | Browser |
| --- | --- | --- |
| [Sharing vision](teamplay.md#sharing-vision) | [brush-grid](../tests/brush-grid.test.js) · [hero-visibility](../tests/hero-visibility.test.js) · [ranged](../tests/ranged.test.js) · [vision](../tests/vision.test.js) | [hero-visibility](../tests/hero-visibility.cjs) · [map-alerts](../tests/map-alerts.cjs) · [ranged](../tests/ranged.cjs) · [vision-range](../tests/vision-range.cjs) · [vision](../tests/vision.cjs) |
| [Vision Spirit](teamplay.md#vision-spirit) | [vision-spirit](../tests/vision-spirit.test.js) | [vision-spirit](../tests/vision-spirit.cjs) |
| [Signals and chat](teamplay.md#signals-and-chat) | [battle-chat](../tests/battle-chat.test.js) · [map-motion](../tests/map-motion.test.js) · [river-team](../tests/river-team.test.js) · [signals](../tests/signals.test.js) · [skill-report](../tests/skill-report.test.js) | [direct-signals](../tests/direct-signals.cjs) · [map-motion](../tests/map-motion.cjs) · [river-team](../tests/river-team.cjs) · [signals](../tests/signals.cjs) · [skill-report](../tests/skill-report.cjs) |
| [Enemy portraits and targeting](teamplay.md#enemy-portraits-and-targeting) | [enemy-edge](../tests/enemy-edge.test.js) | [chase-moving](../tests/chase-moving.cjs) · [enemy-edge](../tests/enemy-edge.cjs) |
| [Bot decisions](teamplay.md#bot-decisions) | [bot-lane](../tests/bot-lane.test.js) · [bot-marksman](../tests/bot-marksman.test.js) · [escort-carry](../tests/escort-carry.test.js) · [lane-impact](../tests/lane-impact.test.js) | [bot-marksman](../tests/bot-marksman.cjs) |
| [Farm routes and combat](teamplay.md#farm-routes-and-combat) | [base-defense](../tests/base-defense.test.js) · [bot-combat](../tests/bot-combat.test.js) · [bot-projectiles](../tests/bot-projectiles.test.js) · [ground-route](../tests/ground-route.test.js) · [spring-trip](../tests/spring-trip.test.js) | [bot-projectiles](../tests/bot-projectiles.cjs) · [bot-spacing](../tests/bot-spacing.cjs) |

## Reports

| Topic | Simulation | Browser |
| --- | --- | --- |
| [Scoreboard and statistics](reports.md#scoreboard-and-statistics) | [announcements](../tests/announcements.test.js) · [awards](../tests/awards.test.js) · [highlights](../tests/highlights.test.js) | [announcements](../tests/announcements.cjs) · [awards](../tests/awards.cjs) · [highlights](../tests/highlights.cjs) · [report-keys](../tests/report-keys.cjs) |
| [Team fights, recaps and records](reports.md#team-fights-recaps-and-records) | [history](../tests/history.test.js) · [player-record](../tests/player-record.test.js) · [progress-report](../tests/progress-report.test.js) | [fight-report](../tests/fight-report.cjs) · [history](../tests/history.cjs) · [player-record](../tests/player-record.cjs) · [progress-report](../tests/progress-report.cjs) |
| [History and replay controls](reports.md#history-and-replay-controls) | [portal-recording](../tests/portal-recording.test.js) | [bar-replay](../tests/bar-replay.cjs) · [portal-replay](../tests/portal-replay.cjs) |
| [Recorded actions and match data](reports.md#recorded-actions-and-match-data) | [map-flights](../tests/map-flights.test.js) · [map-recording](../tests/map-recording.test.js) · [replay-audio](../tests/replay-audio.test.js) · [signal-recording](../tests/signal-recording.test.js) · [skill-recording](../tests/skill-recording.test.js) · [spell-recording](../tests/spell-recording.test.js) | [map-flights](../tests/map-flights.cjs) · [map-replay](../tests/map-replay.cjs) · [replay-audio](../tests/replay-audio.cjs) · [replay-lineups](../tests/replay-lineups.cjs) · [shadow-replay](../tests/shadow-replay.cjs) · [signal-replay](../tests/signal-replay.cjs) · [skill-replay](../tests/skill-replay.cjs) · [spell-replay](../tests/spell-replay.cjs) |
| [Match ending and MVP](reports.md#match-ending-and-mvp) | [ally-vote](../tests/ally-vote.test.js) · [surrender](../tests/surrender.test.js) | [ally-vote](../tests/ally-vote.cjs) · [vote-hud](../tests/vote-hud.cjs) · [mvp-flow](../tests/mvp-flow.cjs) · [mvp](../tests/mvp.cjs) · [report-motion](../tests/report-motion.cjs) · [surrender](../tests/surrender.cjs) |
| [Display and announcements](reports.md#display-and-announcements) | [ace](../tests/ace.test.js) · [crystal-push](../tests/crystal-push.test.js) | [ace](../tests/ace.cjs) · [notify-motion](../tests/notify-motion.cjs) · [safe-area](../tests/safe-area.cjs) |
| [Reports, bounties and assists](reports.md#reports-bounties-and-assists) | [key-control](../tests/key-control.test.js) · [match-ranks](../tests/match-ranks.test.js) · [report-skills](../tests/report-skills.test.js) · [results](../tests/results.test.js) · [rewards](../tests/rewards.test.js) · [teamfight](../tests/teamfight.test.js) | [key-control](../tests/key-control.cjs) · [match-ranks](../tests/match-ranks.cjs) · [report-skills](../tests/report-skills.cjs) · [results](../tests/results.cjs) · [teamfight](../tests/teamfight.cjs) |

## Rendering

| Topic | Simulation | Browser |
| --- | --- | --- |
| [Battlefield graphics](rendering.md#battlefield-graphics) | — | [canopy](../tests/canopy.cjs) · [canvas-outline](../tests/canvas-outline.cjs) · [canvas-terrain](../tests/canvas-terrain.cjs) · [fountain](../tests/fountain.cjs) · [graphics](../tests/graphics.cjs) · [grass](../tests/grass.cjs) · [river-surface](../tests/river-surface.cjs) · [unit-light](../tests/unit-light.cjs) |
| [Canvas fallback](rendering.md#canvas-fallback) | — | [battle-shadow](../tests/battle-shadow.cjs) · [canvas-cadence](../tests/canvas-cadence.cjs) · [canvas-weapons](../tests/canvas-weapons.cjs) · [canvas-common](../tests/canvas-common.cjs) · [canvas-depth](../tests/canvas-depth.cjs) · [canvas-spells](../tests/canvas-spells.cjs) |
| [Geometry and terrain](rendering.md#geometry-and-terrain) | [terrain-culling](../tests/terrain-culling.test.js) · [terrain-data](../tests/terrain-data.test.js) · [terrain](../tests/terrain.test.js) | [terrain-culling](../tests/terrain-culling.cjs) · [terrain](../tests/terrain.cjs) |
| [Animation and combat timing](rendering.md#animation-and-combat-timing) | [pose-handoff](../tests/pose-handoff.test.js) · [pose-sampling](../tests/pose-sampling.test.js) | [pose-handoff](../tests/pose-handoff.cjs) |
| [Walking and skills](rendering.md#walking-and-skills) | [attack-motion](../tests/attack-motion.test.js) · [flight-motion](../tests/flight-motion.test.js) · [melee](../tests/melee.test.js) · [ranged-cast](../tests/ranged-cast.test.js) | [attack-motion](../tests/attack-motion.cjs) · [attack-variants](../tests/attack-variants.cjs) · [ranged-cast](../tests/ranged-cast.cjs) · [stride](../tests/stride.cjs) |
| [Combat text, stun and defeat](rendering.md#combat-text-stun-and-defeat) | [combat-text](../tests/combat-text.test.js) · [skill-art](../tests/skill-art.test.js) | [combat-text](../tests/combat-text.cjs) · [skill-art](../tests/skill-art.cjs) |
| [Minions and crowd control](rendering.md#minions-and-crowd-control) | [archer](../tests/archer.test.js) · [hold-wave](../tests/hold-wave.test.js) · [lane-routes](../tests/lane-routes.test.js) | [hold-wave](../tests/hold-wave.cjs) · [lane-motion](../tests/lane-motion.cjs) · [lane-routes](../tests/lane-routes.cjs) |
| [Attack origins and projectile speeds](rendering.md#attack-origins-and-projectile-speeds) | [attack-limits](../tests/attack-limits.test.js) · [attack-speed](../tests/attack-speed.test.js) · [melee-arc](../tests/melee-arc.test.js) | [melee](../tests/melee.cjs) |
