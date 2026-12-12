# River Watch

An optional ruleset for solo play or private 5v5 matches on the existing battlefield. Choose **River Watch** at hero selection, or open `/?river`. **Practice** stays available with its previous AI, visibility and lane commands.

## What changes

| System | How to play |
| --- | --- |
| Team movement | Order two allies to push or defend from the minimap. Unassigned teammates can rotate to the active river site. Orders apply only to bots. Guests retain control of their heroes. |
| Bot equipment | Check **Tab** to see each hero's gear. Computer-controlled heroes spend their own gold through the same shop as the player. Builds prioritize boots, then class-specific equipment. A frontline hero can buy spell defense earlier against an equipped caster. Guests get automatic gear and skill upgrades. |
| River capture | The north ford opens at 0:30. Stand in the ring without an opponent for five seconds to claim it. Both teams present freezes progress. The other team can reverse progress. Empty ground slowly resets. |
| Reward | Every hero on the winning team receives 100 gold, including those waiting to respawn. The team gains an extended sight circle for 35 seconds. After a 20-second break, the next site opens. The sites cycle through the north ford, south ford and crossing. An unclaimed site closes after 50 seconds. |
| Vision | Allies, allied minions and buildings share sight. The map shades unseen ground. Distant enemies disappear from the battlefield and minimap. Structures, zone status and match statistics remain public. |
| Ambush | The two violet mist pockets hide a hero from distant observers. Getting close, controlling a nearby ford or dealing damage gives away the position. A damage reveal lasts 2.2 seconds. Blind area attacks can still land. |
| Win condition | Destroy the opposing crystal. Captures supply resources and information. They have no direct win condition. |

## Oriel and mirrored lineups

Choose **Oriel** in River Watch or open `/?river&hero=oriel`. Oriel is an original support hero with a floating astrolabe model. Each side starts with two fighters, a mage, a marksman and one support. Picking a hero moves that role to the first seat on each team. Counterparts share the same starting stats and lane. On alternating actor ticks, the red member of each pair acts first. This keeps the order of tower scans and other targeting queries intact.

| Ability | Use | Mana | Cooldown |
| --- | --- | ---: | ---: |
| Far sight | Your allies see about 30% farther around you than around an ordinary hero. Mist still conceals enemies. | Passive | Always |
| Gleam · Q | Aim at a point to deal area magic damage to enemy heroes and minions. | 35 | 5s |
| Haven · E | Heal yourself and nearby allies, up to each hero's maximum health. | 65 | 12s |
| Daybreak · R | Place a six-second beacon that reveals enemies through mist. It deals damage on cast and again at two and four seconds while the caster lives. | 95 | 34s |

Oriel uses the existing mage's movement, stat growth, equipment path and ordinary attack as a starting point. Spells, model, skill art and HUD identity are specific to Oriel. The kit belongs to this browser ruleset. The original three-hero Practice mode remains separate.

## Private multiplayer

1. Start River Watch using `npm run dev` or the local Vite preview. For other devices on a trusted LAN, use `npm run dev:mobile`. On the host device open the printed network address so that invite links also point to that address.
2. Pause and choose **Host 5v5**. Tap the **Blue** link to copy an invitation for up to four teammates or the **Red** link for up to five opponents. Send the correct link privately to each side. Anyone with the link and access to the server can claim an open seat.
3. Guests open the links in separate browsers or on separate devices. The room assigns each guest an available hero. Unclaimed seats keep their bots. Resume on the host when ready. Progress and combat pause when the host pauses or switches tabs.
4. Tap the tactical map to move, or choose **3D view** to follow your hero and tap the battlefield. WASD also moves. Use **Hold** or Space to stop. Basic attacks are automatic. Drag a skill toward the target, or use **Q**, **E**, **R** with mouse aim. Tapping a skill aims at a nearby visible hero or your movement destination. The host keeps the original controls, shop and lane commands.
5. **Leave** returns your seat to a bot. Rejoin with the team link while there is space. The same hero is not reserved. **Close room**, restart or quit to retire both links.

The host browser owns the match. The relay assigns seats, rejects stale input sequences, checks message sizes and rates, and detects silent disconnects. Each side gets its own filtered snapshots up to eight times per second. The 3D guest interpolates movement locally. Switching cameras never starts another simulation. Stats and learned skills come from the host.

Use this with people you trust. The host can inspect both teams. There is no dedicated authoritative server, matchmaking or host migration. Guest controls use automatic equipment, upgrading and basic attacks, with a simplified presentation of projectiles, jungle camps and effects. Slow networks may delay actions. A static Pages deployment supports solo play only. The local Vite dev and preview servers include the relay. A private Cloud preview requires environment access even with an invitation.

## Development and checks

- `npm run test:game -- river lane-command` covers the mesh route, purchases, fog, rewards, orders, replay and room lifecycle.
- `node scripts/river-balance.mjs 42 73` gives all ten heroes their normal bot logic, purchasing and rotations, then reports winners, lineups, captures, towers, kills and item counts as JSON lines.
- `npm run sim -- --river --seconds 1800 --seed 42` runs all four River Watch selections with the scripted single-player driver. Its output includes the winner and capture totals. Use seed 73 for a second sample.
- Open `/tools/interaction/simulation-lab.html?scenario=river&hero=oriel` on the dev server to step a battle, issue lane commands, rewind and save the recipe. The lab reproduces solo inputs. Remote sessions are not recorded. Replay files store a recipe and depend on the game revision. Use the original revision for older River Watch matches.
- `npm run build:pages` followed by `node scripts/verify-pages-build.mjs` checks the static build. Use `npm run preview -- --mode pages --outDir dist-pages` to run that build with the relay.
- After the Pages build, run `node scripts/test-river-coop.mjs` in an environment with Chrome or Chromium and WebGL. It launches its own local preview and two isolated browsers. It verifies the pause, initial visibility, remote movement, a skill cooldown, Hold and bot takeover on disconnect.

## Scope

The browser rules reuse the existing mesh, navigation search, collision resolver, items and combat simulation. A cached route follows corners, replanning on target changes and sustained wall contact. An invalid goal such as a tower center is approached through nearby walkable points. Short steps still run collision resolution. This does not guarantee an escape from every corner. Sight uses distances and mist areas, without wall occlusion. Combat effects can expose an attack trajectory. The mode makes no claim of matching any upstream game or captured runtime.

## Balance experiment

In the earlier scripted trial only Blue had a player who skipped shopping and objectives. Red won five of six runs. At revision `f78545a`, giving all ten seats bot decisions produced four Blue wins in six games. Changing who controls a seat changes the interpretation of these results.

The next two trials held the new four-hero roster, seed, lanes, equipment policy, map, capture rules and simulation interval fixed. Each player selection determined the first mirrored pair. The simulation used 66 ms steps and a 30-minute limit. Both teams followed bot logic. The comparison varied only which counterpart acts first.

| Seed | First pair | Blue acts first | Alternating initiative | Final captures, Blue–Red |
| --- | --- | --- | --- | --- |
| 42 | Arthur | Red 11:48 | Red 7:14 | 1–5 |
| 42 | Angela | Red 6:47 | Blue 9:27 | 6–2 |
| 42 | Hou Yi | Blue 5:38 | Red 11:02 | 4–5 |
| 42 | Oriel | Blue 10:21 | Red 13:28 | 6–5 |
| 73 | Arthur | Blue 8:27 | Blue 7:52 | 6–1 |
| 73 | Angela | Blue 12:12 | Red 13:25 | 7–5 |
| 73 | Hou Yi | Blue 15:07 | Blue 8:07 | 5–2 |
| 73 | Oriel | Blue 14:26 | Blue 13:46 | 9–3 |

Every run ended in crystal destruction. Blue won six of eight fixed-order games and four of eight games with alternating initiative. Alternation removes a consistent scheduling preference. Two seeds cannot establish the human win rate or map balance. Red won the seed 73 Angela match despite losing the capture count. Vision and team gold still leave room for a lane push to decide a game.

## Verification and limits

- All 35 focused gameplay, replay and notification checks passed, along with type checking and the four smoke cases. The integration suite passed 3,959 of 3,962 tests. The same three historical generator failures occurred on the original checkout. Those generators rely on the original developer's external table, Python environment and local jungle metrics path. The final initiative and Oriel replay changes received focused checks after that integration run.
- One local test filled all ten seats using three separate Chromium browsers and seven additional WebSocket clients. A Blue guest used the map and a Red guest used the 3D view. Both received their own team's visibility and moved and cast independently. The test checked pause, leaving a seat, bot takeover and room closure. Relay tests separately covered over-capacity rejection, reassignment, sequence checks and expiry of both invites.
- A production build with 5,424 files and 237 packed meshes passed verification. Its two-browser check covered Oriel selection, remote movement, a skill cooldown, Hold, map and 3D switching, pause, resume and AI takeover. Vite still warns about the size of the match runtime.
- In the simulation lab, Oriel issued Push top, ran a minute and changed the order to Defend mid. Stepping back restored Push top and replay comparison matched.
- All 45 existing match cases and all six touch checks passed. These were local headless desktop tests, including touch emulation. Ten simultaneous 3D clients, physical phone thermal performance and high-latency connections remain unmeasured.
