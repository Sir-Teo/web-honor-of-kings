# Lane command • Practice milestone

## Decision

Give one player a way to read three simultaneous fights and lead a push. The moment to optimize is a choice between escorting the next wave and saving the other side of the map. A player can now see both options, send two allies and see whether the call worked.

At the start of this work (`e035b03`), the game already supported ten heroes from three playable kits, 18 towers, two crystals, six wave routes, camps, a 117-item catalog, cooldowns, deaths, returns and results. In a seed 42 run with the stock moving/attacking test player, each of the three selections reached an actual crystal destruction. The main gap was coordination.

* **Reading the map.** The 3D minimap excluded minions and used very similar circles for buildings and heroes. The HUD showed a wave countdown and total tower counts. Neither showed whether a specific tower had cover.
* **Moving together.** The hero AI followed a separate set of short polylines. In particular, red heroes traversed the points in reverse with an index that stopped short of the blue crystal. Bots chased the nearest target in stretched display coordinates, including towers without minions.
* **Deciding to siege.** The structure system already counts eligible minions on a staggered five-frame scan. Its damage reductions make a covered attack materially different. That information was visible in diagnostics and absent from the tactical view.
* **Reproducing decisions.** The lab could replay many isolated combat scenarios. Its full battlefield accepted no player commands beyond the scripted driver.

A new kit would add matchup variety but would encounter those same constraints. A new boss would add another destination before allies could coordinate. Online team play needs a separate authority, synchronization and reconnection design. Lane command exercises existing movement, combat and objectives with the current three heroes and no account or network requirement.

## Design comparison

These observations come from public game guides, patch notes and product descriptions. They describe design patterns, not head-to-head benchmarks or claims that a historical feature is still live.

| Reference | Relevant design | Choice for this project |
| --- | --- | --- |
| [Honor of Kings](https://www.honorofkings.com/global-en/) | Roles, lane towers and a crystal give separate fights a common endpoint. | Keep the existing crystal victory condition. Allow any hero to call a lane. |
| [Wild Rift](https://wildrift.leagueoflegends.com/en-us/game-overview/) | The guide links lane choice, jungle pressure, turret removal and a base push. | Start the board on the hero's assigned lane. Show the next reachable objective. |
| [Mobile Legends](https://apps.apple.com/ph/app/mobile-legends-bang-bang/id1160056295) | Three lanes and 18 towers in a mobile experience promoted around ten-minute matches. | Make an order possible in two taps on the current lane. Measure long matches separately. |
| [Arena of Valor](https://apps.apple.com/us/app/arena-of-valor/id1150318642) | Team strategy in matches advertised as playable in 15 minutes or less. | Keep play live during calls. Treat 15 minutes as a useful pacing comparison, not a forced timer. |
| [League of Legends guide](https://www.leagueoflegends.com/en-us/how-to-play/) and [12.22 communication changes](https://www.leagueoflegends.com/en-us/news/game-updates/patch-12-22-notes/) | Minions lead tower approaches. Push and Hold pings and the objective vote make intent explicit. | Turn a call into an observable bot assignment, and show the exact minion condition that affects the attack. |
| [Dota 2](https://store.steampowered.com/app/570/Dota_2/) | Bot practice and hero demos offer different ways to learn. | Keep full matches and isolated drills. Add reproducible orders to the lab. |
| [Pokémon UNITE](https://unite.pokemon.com/en-us/overview/) | Converting earned energy into points requires reaching a goal and protecting one's own zones. | Pair offensive and defensive decisions on the same screen. |
| [SMITE 2](https://store.steampowered.com/app/2437170/SMITE_2/) | Conquest connects team coordination to a final Titan objective. | Automatically move the focus to the crystal after the last tower falls. |
| [Brawl Stars](https://apps.apple.com/us/app/brawl-stars/id1229016807) | Heist gives teams a clear choice between defending their safe and attacking the other one. | Show both objectives' health and call buttons side by side with the same map. |
| [Defly.io](https://defly.io/) | The browser game makes territory and tower losses visible in the play HUD. | Keep the order and lane pressure visible after dismissing the board. |
| [LittleWarGame](https://www.littlewargame.com/) | Browser strategy with no installation or registration step. | Preserve the direct hero selection to local match flow. |

## Play

Tap the minimap or press **M**. Select **Top**, **Mid** or **Bottom** on the chart or with the lane buttons. **Push** sends two allies toward the next red tower. **Defend** holds the front blue tower and falls back as towers fall. The target becomes the crystal when that lane is open. Reopen the board and choose **Release** to restore normal assignments. **Esc** or **M** closes the board without changing the order.

Opening the map clears held movement, attack and aim. The match continues. The order stays active across deaths, can be issued while waiting to respawn and ends with the match. The first choice is the two closest living allied bots to the objective, filling from respawning allies if necessary. Ties use actor ID. The pair stays assigned until the next call. Orders grant no stats, movement jumps, free items or structure damage.

The colored diamonds show structures, large circles show heroes and small dots show minions. Green marks the player. Gold rings identify assigned teammates. A wave in range means the structure's existing counter is positive. It can lag entry or death by a scan. It does not guarantee that a tower will ignore a hero.

## Simulation evidence

Use `npm run sim -- --seconds 1800 --seed 42` for ordinary play. For the ordered case open **Full battlefield** in the simulation lab, select seed 42 and press **Push mid** at frame zero. Advance, save a replay and use `npm run sim -- --replay <file>` to verify the saved fingerprint. The scripted player cycles movement, holds basic attack and attempts skills. Times below are simulated minutes and seconds, rounded to the nearest second, with the winning team. The cap was extended when required to observe crystal destruction.

| Selection | Before | New AI, no order | New AI, Push mid at start |
| --- | --- | --- | --- |
| Arthur | Red 14:27 | Blue 19:21 | Blue 15:39 |
| Angela | Blue 19:44 | Blue 23:39 | Blue 24:34 |
| Hou Yi | Red 16:38 | Red 9:39 | Red 12:49 |

All nine runs ended by crystal destruction. Orders changed the course of play and did not guarantee a faster victory. One seed and a scripted player cannot establish balance or typical human match length. The longest new game exceeded 24 minutes. More seeds and human sessions should precede changes to tower HP, rewards or wave timing.

## Boundaries and next work

These are original browser practice rules. Both teams follow their wave paths, prioritize a covered exposed structure, withdraw from uncovered defenses and retreat at low health until recovered. The bot still moves directly between targets, including during rotations and retreat. It does not run the player's collision solver. All units are visible. There is no fog of war, network transmission or enemy commander. No existing asset or source capture changed. Old full-world fingerprints can differ because autonomous movement changed.

Next, measure bot time lost on rotations, tower dives, item spending and time from the first exposed crystal to match end. Prioritize terrain-aware rotations and equipment decisions before adding a neutral objective that draws both teams off their lanes.

## Verification record

* `npm run check` passed. `npm run test:game -- lane-command simulation-replay` passed all 21 focused checks, including wave admission and withdrawal, structure transitions, pause, release and final-frame replay differences.
* `npm test` passed 3,947 of 3,950 tests. The same three failures reproduced in a separate checkout of `e035b03`. Two historical self-effect generators require an absent table and a Mac-specific Python interpreter. A jungle proof generator uses an absolute Mac path for a repository file. These tests and their source inputs were left unchanged.
* `npm run test:browser -- --match` passed 45 controlled match cases, including opening the board with held input and issuing and releasing orders. `npm run test:browser` passed six touch cases.
* `npm run build:pages` and `node scripts/verify-pages-build.mjs` passed, including all 237 packed meshes. Vite reported a large match-runtime chunk. The full artifact includes many optional assets and is not a measure of first-match download.
* A separate headless Chromium run of the production build used the 3D battlefield and simulated touch and keyboard input. It covered a bottom push, movement, a skill cast, visible waves, a switch to top defense by tapping the chart, release, Escape and return to hero selection. The board fit 568×320, 667×375, 844×390 and 1366×768. No physical phone performance test was conducted.
