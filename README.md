# Field Editor

[![CI](https://github.com/mysk/field-editor/actions/workflows/ci.yml/badge.svg)](https://github.com/mysk/field-editor/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Rebuild the chapter maps of DISSIDIA FINAL FANTASY OPERA OMNIA in your browser.

**[Open the editor](https://mysk.github.io/field-editor/)**. There is nothing to install.

![Chapter 1 open in Field Editor](docs/screenshot.webp)

## What it does

- Opens any of the game's 375 chapters and events on its own painting and hex grid.
- Places cutscenes, battles, treasure, paths, gates and stairs, with the game's own names and icons.
- Sets a battle's enemies, missions and rewards for Normal and Hard.
- Lists what is missing or does not join up.
- Saves a map, finished or not, as a link or a JSON file.

To see a finished map, download [Chapter 1](examples/field-001.json) and open it with **Load**.

## Contributing

You can help without writing any code: pick a chapter you remember or have a video of, build its map, and send it in. [CONTRIBUTING.md](CONTRIBUTING.md) explains how, and how to work on the editor itself.

## Run it locally

You need [Node.js](https://nodejs.org/) 22 or later.

```bash
git clone https://github.com/mysk/field-editor.git
cd field-editor
npm install
npm run dev
```

Then open http://localhost:3000.

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the editor and reloads as you edit |
| `npm test` | Runs the tests |
| `npm run build` | Checks the types and writes the static site to `out/` |

It is a static [Next.js](https://nextjs.org/) site with no server. Names come from [`@dff-oo/resources`](https://github.com/dff-oo/resources) and the controls from [`@dff-oo/omnia-ui`](https://github.com/dff-oo/omnia-ui).

## Documentation

- [Field files](docs/field-files.md): what a saved map contains
- [Game images](docs/game-images.md): what is in `public/images`, and how a painting lines up with the hexes
- [Battle stages](docs/stages.md): which stage ids have been identified

## License

The code is under the [MIT License](LICENSE).

The licence does not cover the game's images, names and text, in `public/images` and elsewhere. They belong to Square Enix and the other rights holders. This is an unofficial fan project by Mysk, not affiliated with or endorsed by Square Enix.
