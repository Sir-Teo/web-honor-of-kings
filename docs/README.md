# Game guides

[Play online](https://teozeng.dev/web-honor-of-kings/) · [Run locally](../README.md#run-locally) · [Troubleshooting](#troubleshooting) · [Development](#development)

## Play

| I want to… | Open |
| --- | --- |
| Try a hero or prepare a team | [Practice](setup.md#practice-and-the-lobby) · [Gallery](setup.md#hero-gallery) · [Loadouts](setup.md#loadouts) · [Draft](setup.md#draft) |
| Set up my controls | [Default controls](controls.md#default-controls) · [Touch layout](controls.md#touch-layout-and-joystick) · [Targeting](controls.md#aiming-and-targeting) · [Camera](controls.md#camera) |
| Learn a hero | [All 21 heroes](heroes.md) · [Attack previews](heroes.md#attack-previews-and-controls) · [Skill upgrades](controls.md#skill-upgrades) |
| Build a stronger team | [Battle and progression](battle.md) · [Arcana](battle.md#arcana-and-attributes) · [Equipment](equipment.md) · [Auto-buy](equipment.md#automatic-purchases) |
| Plan the next fight | [Map objectives](map.md) · [Vision and team play](teamplay.md) · [Signals and chat](teamplay.md#signals-and-chat) |
| Review a match | [Scoreboard](reports.md) · [Recaps](reports.md#team-fights-recaps-and-records) · [History and replays](reports.md#history-and-replay-controls) |

## Troubleshooting

- **Playing on a phone** — Open the [online game](https://teozeng.dev/web-honor-of-kings/) directly, or follow the [local network instructions](../README.md#run-locally). If a phone cannot reach the preview on port `4181`, use the game server on port `4180`.
- **Missing settings or history** — Return to the same browser, address and port. Localhost, a LAN address and the preview each have separate storage.
- **Touch controls** — Adjust the [joystick and button layout](controls.md#touch-layout-and-joystick), [targeting](controls.md#aiming-and-targeting) or [camera](controls.md#camera). If you [rotate your phone](controls.md#multitouch-and-rotation) during a drag, lift your fingers and touch again.
- **Slow play** — Enable hardware acceleration for WebGL and try **Settings → Graphics → Low** to disable dynamic shadows. [Canvas](rendering.md#canvas-fallback) is available when WebGL is unavailable.
- **Interrupted loading** — Choose **Retry** to keep the lineup. Confirm again if you changed the hero, spell or opponent while loading.
- **Paused after switching apps** — Wait for **Restoring…** to finish, then select **Resume**. See [graphics recovery](rendering.md#graphics-recovery-and-retry).

## Development

- [Preview a matchup](testing.md#development-preview) or [watch a test](testing.md#simulation) while editing.
- [Find tests by feature](checks.md), [check the browser UI](testing.md#browser-checks), [measure loading](testing.md#match-loading) or [profile a live match](testing.md#live-performance).
- [Rendering](rendering.md) covers the scene, animation timing and effects. [Asset preparation](assets.md) covers extraction and verification.

The supplied international **12.1.1.10** APK provides the artwork and many timing and layout values. Combat, AI and rendering run locally without the live service. The guides identify estimates and cite other versions where the package leaves gaps.
