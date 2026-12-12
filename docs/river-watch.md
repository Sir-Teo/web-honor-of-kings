# River Watch

An optional ruleset for solo play or two cooperating players on the existing battlefield. Choose **River Watch** at hero selection, or open `/?river`. **Practice** stays available with its previous AI, visibility and lane commands.

## What changes

| System | How to play |
| --- | --- |
| Team movement | Order two allies to push or defend from the minimap. Unassigned teammates can rotate to the active river site. If a co-op partner is controlling a hero, the orders leave that hero alone. |
| Bot equipment | Check **Tab** to see each hero's gear. Computer-controlled heroes spend their own gold through the same shop as the player. Builds prioritize boots, then class-specific equipment. A frontline hero can buy spell defense earlier against an equipped caster. The guest gets automatic gear and skill upgrades. |
| River capture | The north ford opens at 0:30. Stand in the ring without an opponent for five seconds to claim it. Both teams present freezes progress. The other team can reverse progress. Empty ground slowly resets. |
| Reward | Every hero on the winning team receives 100 gold, including those waiting to respawn. The team gains an extended sight circle for 35 seconds. After a 20-second break, the next site opens. The sites cycle through the north ford, south ford and crossing. An unclaimed site closes after 50 seconds. |
| Vision | Allies, allied minions and buildings share sight. The map shades unseen ground. Distant enemies disappear from the battlefield and minimap. Structures, zone status and match statistics remain public. |
| Ambush | The two violet mist pockets hide a hero from distant observers. Getting close, controlling a nearby ford or dealing damage gives away the position. A damage reveal lasts 2.2 seconds. Blind area attacks can still land. |
| Win condition | Destroy the opposing crystal. Captures supply resources and information. They have no direct win condition. |

## Two-player co-op

1. Start River Watch using `npm run dev` or Vite preview. For a second device on a trusted LAN, use `npm run dev:mobile` and open the printed network address **on the host as well** so that the invite contains a reachable address.
2. Pause, choose **Host co-op**, then tap the link to copy it. Share it directly with the other player. Anyone with that URL and access to the server can claim the open seat.
3. The guest opens the link in a separate browser or device. Resume on the host. The guest controls one of the existing allies from a live tactical chart. Tap to move, use **Hold** to stop, and activate learned abilities with the buttons or **Q**, **E**, **R**. The green marker is the guest's hero. Basic attacks are automatic. Skills aim at a nearby visible enemy hero or towards the movement destination.
4. **Leave** returns the hero to AI control. The guest can reconnect with the same invite while the host keeps the room open. **Close room**, restart or quit to retire the invite.

The host tab runs the match and must stay visible. Pausing the host pauses both players. The guest receives a filtered map view up to eight times per second during play, with its hero's health, skill ranks, cooldowns, score and objective state. The relay forwards ordered inputs and snapshots, drops repeated sequence numbers, limits frame size and frequency and checks for silent disconnects. The host validates destinations, seat ownership, cooldowns, skill availability and match state. Rooms are ephemeral. There is no host migration or public matchmaking. This is trusted co-op, with a tactical guest view and one 3D host view.

The WebSocket relay lives in the Vite dev and preview servers. A static-only deployment supports local River Watch play and lacks the relay. A private Cloud preview requires access to that environment. The invite does not grant access to the preview itself.

## Development and checks

- `npm run test:game -- river lane-command` covers the mesh route, purchases, fog, rewards, orders, replay and room lifecycle.
- `npm run sim -- --river --seconds 1800 --seed 42` runs all three hero selections with the scripted single-player driver. Its output includes the winner and capture totals. Use seed 73 for a second sample.
- Open `/tools/interaction/simulation-lab.html?scenario=river` on the dev server to step a battle, issue lane commands, rewind and save the recipe. The lab reproduces solo inputs. Remote sessions are not recorded.
- `npm run build:pages` followed by `node scripts/verify-pages-build.mjs` checks the static build. Use `npm run preview -- --mode pages --outDir dist-pages` to run that build with the relay.
- After the Pages build, run `node scripts/test-river-coop.mjs` in an environment with Chrome or Chromium and WebGL. It launches its own local preview and two isolated browsers. It verifies the pause, initial visibility, remote movement, a skill cooldown, Hold and bot takeover on disconnect.

## Scope

The browser rules reuse the existing mesh, navigation search, collision resolver, items and combat simulation. A cached route follows corners, replanning on target changes and sustained wall contact. An invalid goal such as a tower center is approached through nearby walkable points. Short steps still run collision resolution. This does not guarantee an escape from every corner. Sight uses distances and mist areas, without wall occlusion. Combat effects can expose an attack trajectory. The mode makes no claim of matching any upstream game or captured runtime.

## Scripted match sample

The standard scripted player uses a repeating movement pattern, basic attacks and periodic casts. It does not buy gear, issue orders or intentionally contest sites. Each run has a 30-minute simulation limit. Times are rounded to the nearest second.

| Seed | Blue player | Crystal destroyed at | Winner | Blue captures | Red captures |
| --- | --- | ---: | --- | ---: | ---: |
| 42 | Arthur | 7:43 | Blue | 6 | 0 |
| 42 | Angela | 10:48 | Red | 3 | 6 |
| 42 | Hou Yi | 9:16 | Red | 4 | 4 |
| 73 | Arthur | 8:21 | Red | 5 | 2 |
| 73 | Angela | 7:22 | Red | 2 | 4 |
| 73 | Hou Yi | 8:18 | Red | 5 | 2 |

All six games ended in crystal destruction. The two seed 73 games in which blue claimed five sites both ended in red wins. The next balance experiment should give the blue player the same shopping and rotation decisions as the other heroes and vary the starting side. Five red wins here warrant attention. They cannot establish a side advantage because only blue has the scripted player.

## Verification record

- All 14 focused lane and River Watch tests passed. Type checking and all four smoke tests passed. Of the 3,958 tests in the full suite, 3,955 passed. The same three generator failures reproduced on unmodified commit `e035b03`. They reference a missing external table, a Python interpreter under the original developer's home directory and a machine-specific jungle metrics path.
- All 45 match cases and six touch cases passed in Chromium. A real WebGL host and separate guest browser exercised room creation, pause, movement, a skill cast, Hold, disconnect, reconnect, scoreboard and room closure. Guest layouts were checked at 568 × 320, 844 × 390 and 1366 × 768. These are desktop browser checks. Physical devices and wide-area networking still need playtesting.
- The Pages build and asset verifier passed for 5,416 files including 237 packed meshes. Vite still warns about the large match runtime bundle.
- In the development lab, a one-minute run included an enemy capture. Rewinding past a change from Push top to Defend mid restored the old order and the replay matched.
