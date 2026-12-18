# Game images

The images in [public/images](../public/images) come from the game. Do not edit them by hand. They belong to Square Enix and are not covered by the MIT License.

| Folder | What it holds |
| --- | --- |
| `maps/` | The field paintings, with thumbnails |
| `icons/` | The chapter map's icons, listed in `manifest.json`, with the world map's icons (`world-`), speech bubbles (`bubble-`) and stickers (`sticker-`) |
| `icons-colour/` | The sidebar's pictures. The game has no coloured icons for events, so these are its blue ones coloured from its art |
| `title/` | The world map and logo on the start page. DISSIDIA is from the client, and the two lines under it are from the official art |
| `ui/` | The window frame and the blue and red buttons |
| `stages/` | A picture of each battle stage, by stage id. These are drawn from the game's models, not copied from it: see [Stage pictures](#stage-pictures) |
| `characters/` | The heads on cutscenes that give an ally, by `image_id` in [src/data/characters.json](../src/data/characters.json) |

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

## Stage pictures

The client has no pictures of its battle stages, only the 3D models. The pictures in `stages/` were drawn from those models (`S<id - 1>Model.bin.dz` and its `.g1t.dz` textures) by the Memoria engine, a WebGL reconstruction of the client's renderer, and saved at 480 by 270.

- The camera is not the battle's. It stands where the Chapter 1 battle camera does but lower, level and wider (eye 850, 180, 1145; target 30, 170, 22; 38° field of view), so the backdrop shows. A battle looks down at the floor.
- A picture is only as right as that renderer. Stages 1, 2 and 3 match what the client shows. The rest have not been compared with it.
- Stages 18, 72 and 109 have no picture: their models use a kind of surface the renderer does not draw.
- Some stages are a flat picture and no floor, such as 44 to 51. They are drawn as they are.
