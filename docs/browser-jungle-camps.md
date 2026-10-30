# Ordinary jungle camps in the normal match

The normal match uses20 exact configured monsters across16 ordinary groups from scene `1cd66375ce632345`. The former six generic monsters are removed. All four authored linked companions are included. Models are loaded before simulation starts, so camp births do not first appear as missing models.

The [source profile](native-browser-jungle-camps.md) supplies camp identities, physical positions, elevation, forward vectors, startup/display/interval values and linked members. Heads retain the selected native map observations; child positions use the explicitly recorded authored transform rounding. The browser chooses difficulty1 and fixed initialization order. Ten startup1642 groups remain unexplained; staged objectives and auxiliary spawns remain retained for later integration.

`BrowserJungleCamps` advances from Game's logical millisecond clock. A group reaches its authored startup delay, then each member waits for the maximum of its display delay, authored ForbidSelectTime and nominal2000ms50028 duration. Only then does Game create the actor. This is an availability adapter. It does not execute the native early born Action, Forbid controllers or physical correction on Leave. The separate [live birth observation](native-jungle-born-live-window.md) establishes a current Jaguar's2000ms buff, rather than universal damage immunity.

Configured maximum HP, attack, defenses and raw speed follow the existing source stat-growth consumer. The Slot0 configured range uses native XZ distance and a chosen zero extra-range modifier. Raw walking speed replaces the generic100/120 simulation-unit chase/return motion for these actors. Complete pathfinding, pursuit areas, endurance/return healing, attack acceptance, release/projectiles and repeat cadence remain incomplete; the1300ms attack-repeat fallback is explicitly provisional.

Ordinary authored Idle behavior wakes through attacker/help routes. Positive Game damage now supplies a browser retaliation and same-camp help request. Nearby heroes alone do not wake a source camp. Native attack sequence counters and help/event eligibility still need integration.

Game deaths notify the browser camp member registry once. The camp rearms only when every member completes, then uses its authored interval and availability adapter. Every respawn gets fresh Game and spawn-generation IDs with current growth stats and restored source poses. This replaces the generic35-second per-monster respawn for normal source camps. The native HP-zero state transition, observer delivery, callback modifiers and pool/reinitialization behavior remain separate gaps. Generic fixture-created monsters retain their old fixture behavior.

The [browser checkpoint](native-browser-jungle-camps-validation.json) records a normal57.882-second match with20 actual source-model instances. An isolated view uses the same normal Game scheduler: Arthur's Whirling Strike deals1404 to each of a linked pair, both retaliate, a diagnostic hurt clears both through Game death callbacks, and the source70000ms interval produces fresh actors with maximum HP3289/2193. The clear is diagnostic; it does not claim that Whirling Strike killed the camp. Both final browser logs are empty, all2228 tests pass, and the production build succeeds.

Reproduce the prepared browser view after building:

```sh
node tools/interaction/build-jungle-camps-scene.mjs
npm run preview
```

Open `/dev-fixtures/jungle-camps/`, advance to the first camps, cast Whirling Strike, then use the diagnostic clear and respawn controls. Those controls are verification tooling. The ordinary match remains available at `/`.

The [integration addendum](native-jungle-source-camp-integration.md) authenticates the changed Game source while preserving both historical proofs and the existing monster-HUD renderer binding. Source native AI, rewards, boss phases and comprehensive core fidelity remain unfinished.
