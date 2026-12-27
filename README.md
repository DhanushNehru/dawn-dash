# Dawn Dash 🧛

**[Play it in your browser](https://dhanushnehru.github.io/dawn-dash/)**

[![A young vampire runs down a night street, dodges garlic and trams, turns into a bat, and the sun comes up](docs/demo.gif)](https://dhanushnehru.github.io/dawn-dash/)

You are a young vampire and you stayed out too late. The sun is coming up behind you. Run home.

Dawn Dash is a 3D endless runner for the browser. Dodge trams and vampire hunters, jump the fences,
slide under the garlic, and stay out of the sunlight: it falls on more of the street the later it gets.
Everyone gets the same street each day, and your score is how late you made it.

It is also one file, `dist/index.html`, that works offline.

| | Keyboard | Phone |
|---|---|---|
| Change lanes | ← → | swipe left or right |
| Jump | ↑ or space | swipe up |
| Slide, or dive when in the air | ↓ | swipe down |
| Pause, sound | P, M | the buttons |

- **The bar** is how burnt you are. Sunlight, crashes and bumps fill it; shade and blood empty it. Full is ash.
- **The bat** flies over everything for a few seconds, along a trail of blood.
- **The coffin** takes one crash for you.
- **The parasol** keeps the sun off.

## How it is made

The game is written in [Blood](https://blood-lang.org), compiled to a WebAssembly core that imports nothing.

| Folder | What it holds |
|---|---|
| `src/` | Blood: the rules, the street, the running, every shape and pose in the scene, and a robot player |
| `web/` | JavaScript: draws the list of shapes with WebGL 2, makes the sounds, and shows the screens |
| `tools/` | The build |

You need Blood 0.0.23, and Node to pack the page.

```sh
blood test        # the rules, and whole runs by the robot player
tools/build.sh    # web/dawn-dash.wasm and dist/index.html
```

MIT license. The typeface is Grenze Gotisch, under the SIL Open Font License (`web/grenze-gotisch-OFL.txt`).
