# Honor of Kings · Browser edition

[**Play in your browser**](https://teozeng.dev/web-honor-of-kings/) · [Game guides](docs/README.md) · [Troubleshooting](docs/README.md#troubleshooting)

Choose from 21 heroes and play **5v5** with nine bots, or use **Practice** to try a one-on-one matchup. Matches run locally. Your browser saves your settings, loadouts and match history for each site address.

## First match

Choose **Start Battle**, pick a hero and follow your minions down a lane. Break the towers in order to reach the enemy crystal. Destroy it to win.

| Action | Touch | Default keyboard and mouse |
| --- | --- | --- |
| Move | Drag the left joystick | WASD or right-click the ground |
| Plan a route | Tap + → Route | M → Route |
| Attack | Hold Attack | Hold Space or the left mouse button |
| Aim a skill | Drag a skill, then release | Hold Q, E or R, aim and release |
| Cancel aim | Release over Cancel | Right-click |
| Upgrade a skill | Tap its + | 1, 2 or 3 |
| Scout | Drag the minimap or swipe the field | Middle-drag or Alt + drag |

Open **How to play** in the lobby for your saved bindings. See [mobile controls](docs/controls.md#multitouch-and-rotation), [key bindings](docs/controls.md#keyboard-and-mouse), [hero abilities](docs/heroes.md), [equipment](docs/equipment.md) or [map objectives](docs/map.md).

To watch a matchup, open **Start Battle**, set up the teams and choose **Watch 5v5** or press **W**. Ten bots play your draft. [Follow any hero, watch fights automatically or inspect one frame at a time.](docs/setup.md#watch-5v5)

## Run locally

With **Node.js 22 or newer**, run this from the repository root. The game includes its assets and needs no package installation to play.

```sh
node server.js
```

Open [the local game](http://127.0.0.1:4180/). To play on a phone on the same trusted network, open the computer’s LAN address with port `4180`. The game server listens on all IPv4 interfaces. Set `PORT` to change the port.

## Development

| Task | Command |
| --- | --- |
| Start a local preview with live reload | `node tools/dev.mjs` |
| Run the fast test suite | `node tools/test.mjs` |
| Watch the camera tests | `node tools/test.mjs --watch camera` |
| Run every Node test in isolation | `node tools/test.mjs --isolated` |
| Build the GitHub Pages site in `dist/` | `node tools/build.mjs` |

The preview runs on this computer only. Open the [lobby](http://127.0.0.1:4181/) or jump straight into [Angela vs Arthur](http://127.0.0.1:4181/?hero=Angela&opponent=Arthur). Its default port gives it separate settings and history.

| Directory | Contents |
| --- | --- |
| [web/](web/) | Game simulation, controls, rendering and prepared assets |
| [tests/](tests/) | Node tests, browser scenarios and shared test helpers |
| [tools/](tools/) | Development server, test runner, benchmarks and asset exporters |
| [docs/](docs/README.md) | Player guides and development references |

[Tests by feature](docs/checks.md) · [Browser setup and performance](docs/testing.md) · [Rendering](docs/rendering.md) · [Asset sources and verification](docs/assets.md)
