# Game images

The images in [public/images](../public/images) come from the game. Do not edit them by hand. They belong to Square Enix and are not covered by the MIT License.

| Folder | What it holds |
| --- | --- |
| `maps/` | The field paintings, with thumbnails |
| `icons/` | The chapter map's icons, listed in `manifest.json`, with the world map's icons (`world-`), speech bubbles (`bubble-`) and stickers (`sticker-`) |
| `icons-colour/` | The sidebar's pictures. The game has no coloured icons for events, so these are its blue ones coloured from its art |
| `title/` | The world map and logo on the start page. DISSIDIA is from the client, and the two lines under it are from the official art |
| `ui/` | The window frame and the blue and red buttons |
| `characters/` | The heads on cutscenes that have a character icon, by `image_id` in [src/data/characters.json](../src/data/characters.json) |

## The map list

[src/lib/field-maps.json](../src/lib/field-maps.json) lists every painting: 375 fields and 439 maps, which share 276 pictures.

- A field has its id, name, `group`, `act` (story only) and `maps`, one for each level.
- `width` and `height` are the size the game draws a map, in stage pixels. The pictures are square, so they have to be stretched to that size. The thumbnails already have the right proportions.
- `grid` is where hex (1, 1) is, and the steps between hexes, in the same pixels.
- `overlays` are extra images for fields 7, 9, 10, 282 and 1424. The game can lay one over the map once a hex is cleared. When each one appeared is not known, because the server decided it.

## How a painting lines up with the hexes

The editor places a painting as the client does:

- The client's stage is 1136 by 640. A painting is that size times the field's `scale_x` and `scale_y`.
- Hexes are drawn at 0.86 of their design size.
- Hex (1, 1) is always centred 309.04 pixels right of the painting's top-left corner and 269.04 below it (libDelta `0x4ae158` and `0x4bb5ac`).
- Even columns sit half a row lower than odd ones.

This was checked in the running client on fields 1, 2, 11, 13 and 230. The second map of a field with several has not been checked there.
