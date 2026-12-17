# Field Editor

A browser editor for rebuilding the chapter maps of DISSIDIA FINAL FANTASY OPERA OMNIA. Pick a map from its painting, place the cutscenes, battles, treasure, gates and stairs, then save it as JSON or share it as a link. Nothing from the game needs to be installed.

**Use it at [mysk.github.io/field-editor](https://mysk.github.io/field-editor/).** The code is at [mysk/field-editor](https://github.com/mysk/field-editor).

This is a personal fan project by Mysk. It is not affiliated with Square Enix, who own the game's art and names.

## Run it yourself

```bash
git clone https://github.com/mysk/field-editor.git
cd field-editor
npm install
npm run dev
```

Open the page Next prints (port 3000) and choose a map. **Load** opens a share link or a field JSON file, and **Save** makes either, finished or not. [examples/field-001.json](examples/field-001.json) is Chapter 1 and can be loaded as a starting point. The editor never writes into this repo.

See [docs/contributing-content.md](docs/contributing-content.md) for how a file is put together. Its schema is written to `public/field.schema.json` by `predev` and `prebuild`.

Names come from the `@dff-oo/resources` package and the form controls from `@dff-oo/omnia-ui`. Both install from GitHub with no token.

## Game images

The images extracted from the client are in [public/images](public/images). Do not edit them by hand.

- `maps/`: the field paintings and their thumbnails, listed with their sizes in [src/lib/field-maps.json](src/lib/field-maps.json).
- `icons/`: every icon in the client's `FieldMap_Hex` file, listed in `manifest.json`, plus the gate (the arch with the star over it), the world map's icons (`world-`), the cutscene speech bubbles (`bubble-`), the chat stickers the editor uses (`sticker-`), the NORMAL and HARD plates and the Torsion. `next.config.ts` points Omnia's `GameIcon` at this folder.
- `title/`: the start page's art. `world.webp` is the world map `WorldMap_4_Color`. `logo.png` is the game's logo: DISSIDIA is from the client, and the two lines under it are from the official art.
- `icons-colour/`: the sidebar's pictures. The acts are paintings from the world maps. The events are the world map's blue icons, coloured from the game's art; the client has no coloured ones.
- `ui/`: the window frame from `common_win`, and the blue and red buttons from `common_btn_yesno_72nd`, each joined from its three pieces.
- `characters/<image_id>.png`: the heads on joining cutscenes, by each character's `image_id` in `@dff-oo/resources`.
