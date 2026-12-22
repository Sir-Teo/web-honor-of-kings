# Honor of Kings · Browser edition

[**Play on GitHub Pages →**](https://teozeng.dev/web-honor-of-kings/)

Play 5v5 with nine bots or practice a matchup from a roster of 21 heroes. Matches run locally with touch or keyboard and mouse. Your settings and history stay in your browser.

Choose **Start Battle** for 5v5 or **Practice** for a one-on-one drill. On desktop, move with **WASD**, hold **Space** to attack and aim with **Q / E / R**. Open **How to play** in the lobby for your current bindings.

[Controls](docs/controls.md) · [Heroes](docs/heroes.md) · [Game guides](docs/README.md) · [Troubleshooting](docs/README.md#troubleshooting)

## Play locally

With **Node.js 22+**, run this from the project root. All game assets are included.

```sh
node server.js
```

Open [the local game](http://127.0.0.1:4180/).

## Develop

| Task | Command |
| --- | --- |
| Start the [live preview](http://127.0.0.1:4181/?hero=Angela&opponent=Arthur) | `node tools/dev.mjs` |
| Run the fast test suite | `node tools/test.mjs` |
| Watch one area | `node tools/test.mjs --watch vision` |

[Development and testing](docs/testing.md) · [Rendering](docs/rendering.md) · [APK reference](docs/assets.md)
