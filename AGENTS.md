# Field Editor

A personal fan project by Mysk: a browser editor for rebuilding the chapter maps of DISSIDIA FINAL FANTASY OPERA OMNIA. It stands alone and belongs to no other project. The repo is [mysk/field-editor](https://github.com/mysk/field-editor), and main is published to https://mysk.github.io/field-editor/.

- **Names.** The project is Field Editor, never "DFFOO Map Editor". Write the game's name in full and in capitals: DISSIDIA FINAL FANTASY OPERA OMNIA.
- **Take it from the game.** Positions, sizes, icons and behaviour come from the client's files and code. Where something is worked out from the client, note the address or file it came from. Where it is not known, say so; do not guess.
- **Use the game's art.** Paintings and icons in `public/images` are the client's own. Do not redraw them or edit them by hand.
- **Keep saved maps loading.** People hold field files and share links. Change the schema only in ways that still open them, or say clearly that it does not.
- **One dark theme.** Colours, type and corners are set in `src/app/theme.css`. Prefer the game's icons (`public/images/icons`) to generic ones.
- **Check before finishing.** Run `npm test` and `npm run build`, and look at the page for anything visual. Report what was not checked.

[CONTRIBUTING.md](CONTRIBUTING.md) is for contributors, [docs/field-files.md](docs/field-files.md) describes field files, and [docs/game-images.md](docs/game-images.md) the images. Keep them in step with the editor.
