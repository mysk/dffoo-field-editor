# DFFOO Map Editor

A personal fan project by Mysk: a browser editor for rebuilding the chapter maps of Dissidia Final Fantasy Opera Omnia. It stands alone and belongs to no other project.

- **Take it from the game.** Positions, sizes, icons and behaviour come from the client's files and code. Where something is worked out from the client, note the address or file it came from. Where it is not known, say so; do not guess.
- **Use the game's art.** Paintings and icons are the client's own, written to `public/images` by the scripts. Do not redraw them or edit them by hand.
- **Keep saved maps loading.** People hold field files and share links. Change the schema only in ways that still open them, or say clearly that it does not.
- **One dark theme.** Colours, type and corners are set in `src/app/theme.css`. Prefer the game's icons (`public/images/icons`) to generic ones.
- **Check before finishing.** Run `npm test` and `npm run build`, and look at the page for anything visual. Report what was not checked.

Field files are described in [docs/contributing-content.md](docs/contributing-content.md).
