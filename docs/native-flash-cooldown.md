# Flash80115 cooldown and slot boundary

The packaged Flash row supplies120000ms. `flash-cooldown.json` executes that exact1088-byte row through original native `GetCD` with neutral nonbasic inputs, producing120000 at ranks1,2 and6 for explicit prepared slots5,6,7 and9. This is a configured baseline rather than a live remaining-cooldown observation.

The root's `SkillCDTriggerTick` targets self0. Its omitted template fields retain constructor defaults: `useSlotType=false`, ratio0, repeated-forbidfalse, chargingfalse, override0 and specifiedCfg0. The original dispatch uses the current `SkillUseContext+c8` slot and that slot's cached cooldown. Self0 does not select skill slot0. Sixteen request fixtures validate explicit slot selection, generation rejection and the fact that readiness alone does not block the default event request.

Four original CD-start arithmetic fixtures include full120000, ratio/elapsed and override cases. Twelve original nonbasic countdown fixtures show effective integer Actor delta subtraction, equality reaching ready, and already-ready slots remaining unchanged. Notifications and final cast acceptance remain separate.

Native `GetCD` gives one owner-property contribution only to indices1–4; other owner/property/buff contributions remain possible for nonbasic slots. This does not establish global Flash haste immunity or justify applying the browser's percentage rule indiscriminately.

The existing HUD proof binds default UI6 to native6 but explicitly leaves selectedFlash80115-to-slot6 initialization unresolved. Hero142/169 recommendFlash; hero166 recommends80108. Map20011's Recovery5/Recall7 configuration does not choose the player's summoner skill. A browser practice selection can supply its slot explicitly; it should retain that admission rather than claim an observed native Flash slot.

Run `/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_flash_cooldown.py`, then `node --test tests/native-flash-cooldown.test.mjs`. No live native operations or Game changes are performed.
