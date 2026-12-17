# Contributing fields

Field files are JSON. The editor loads and saves them in the browser; nothing in this repo is written by the editor. [examples/field-001.json](../examples/field-001.json) is a complete Chapter 1 field. **Save** shares a link that loads the field on screen, or downloads the JSON.

## Names

Enemy, character, ability, item, summon and field names, cutscene titles and mission texts come from `@dff-oo/resources`, a package installed from GitHub. Stage names that have been checked live in [src/lib/stage-names.json](../src/lib/stage-names.json) and are merged over the extracted stage list. Mission kinds come from the resources package too.

## Open the editor

Use it at [mysk.github.io/field-editor](https://mysk.github.io/field-editor/); there is nothing to install. To run your own copy:

```bash
git clone https://github.com/mysk/field-editor.git
cd field-editor
npm install
npm run dev
```

Then open the page Next prints (port 3000). The editor never writes to the repo.

The page opens on every map in the game. Choose a chapter or kind of event, or search, then click a painting: its field opens empty, on that map. With a map open, the toolbar has three buttons:

- **New**: the same list, to start another map.
- **Load**: paste a field link (the whole URL, its `#f=…` part, or the `v1.…` code) or choose a field JSON file. An unfinished map opens with its problems listed. A file that is not a field, or has a site with no valid hex, is rejected.
- **Save**: a link that opens this exact field, and a download of the JSON. Browsers that support it ask where to write the file; others download it. An unfinished map can be saved both ways: the dialog lists what is left, and loading it carries on from there. Fix everything before submitting it.

The editor does not remember which file you opened. The field on screen is all there is, and nothing is kept when the page closes, unless you copied a link: opening that link loads the field it holds.

Click a hex, then choose what is on it: cutscene, battle, treasure, path, gate or stairs. A path is a run of empty hexes to walk along. An occupied hex opens its details. The cutscene, enemy, stage, character, ability, item and summon fields are searchable lists of the installed resources. Picking a cutscene sets `before_talk`. Cutscenes and battles have Start and Goal ticks, shown in the game as S and G. Start is the site nothing reveals (`revealed_by: null`), and Goal sets `goal`; clearing it clears the field. A field needs one of each. Only a cutscene has a character icon, and its "joins the party" tickbox adds that same character. A cutscene has no name in the file: the server sends the talk's title from the client, so the game shows the real one. A cutscene or battle can carry a Torsion, the game's swirling vortex: tick "Torsion" in its panel (`torsion` in the file). The game draws it one hex above the site, and from the chapter's start, through the mist; the editor draws it there too, using a frame of the game's own effect (`icons/torsion.png` in `public/images`). The server sends it as field_quest `symbol_label` 1. Chapter 1 has two: over the path hex at 8,10 (carried by cutscene 303) and at 15,1 above the goal (carried by cutscene 306). Each battle mission has its own reward; a mission without one pays 20 gems. Battles and cutscenes have an Initial clear bonus (`clear_bonus`), paid the first time the site is cleared. An empty battle bonus pays 20 gems, and an empty cutscene bonus pays nothing. A battle must have a name, because the client shows whatever name the server sends and has none of its own; an unnamed battle is listed as a problem until it has one. On an empty hex next to the end of a path, "Extend path" adds that hex to it. "Delete" removes what is on the selected hex (a path cut in the middle becomes two). The first site on an empty field has to be a cutscene or a battle, because only those can be the start. Undo and Redo are in the toolbar; Ctrl+Z and Ctrl+Y do the same, except while typing in a field, which keeps its own undo. Hover a hex for what is on it. Arrows show which quest reveals each site, and a path's hexes are numbered in travel order; "Hide reveal arrows" turns the arrows off. A legend in the corner names the colours. "Hide field image" in the toolbar hides the painting to see the hexes plainly. The bar at the bottom is the same check the server's `content:check` runs.

## Chapters with several maps

Some chapters have more than one map: Act 1's Ch. 10 has two. The pictures at the top left switch between them. A site is on the map it was placed on, saved as `level`: 0 is the first map and is left out of the file. The same hex can be used on each map.

Maps are joined by stairs. Place stairs, choose Down or Up (`direction`, which only changes the picture), press "Pick a hex", then click the hex they lead to, on this map or another one. It is saved as `to`, which is x, y and level:

```json
{"quest_id": 10002, "kind": "stairs", "hex": [10, 7], "revealed_by": 10001, "direction": "down", "to": [8, 4, 1]}
```

Stairs go one way; the way back is a second set. The check bar reports stairs with no destination, stairs that lead to an empty hex, and sites on another map that no stairs reach.

These are the client's own fields: `level` is field_quest `hex_z`, which picks the map a quest is kept on (libDelta `0x4b2f74`), and `to` is its `warp_point` (`0x4b17f4`), whose `warp_z` becomes the current map (`0x4884d0`). Stairs are API quest type 8, which the client holds as 9 (it adds one): a tap looks up the quest on the `warp_point` hex and takes the party there (`0x492ea8`). They are drawn with the `FieldMap_Hex` sprite their `chara_icon_id` names, or 24, stairs down, without one (`0xde0164`); 25 is stairs up. API types 9 and 12 also carry a `warp_point` but are drawn as helmet or knight cards, and the editor does not offer them. Neither game server sends warps yet, so stairs have not been tried in the client.

## Normal and Hard

A field has one map for both difficulties: the hexes, reveals, gates, cutscenes and treasure are shared. Only a battle differs. Its panel has the game's own **NORMAL** and **HARD** plates side by side (`icons/difficulty-normal.png` and `icons/difficulty-hard.png` in `public/images`, the large plate of the chapter map's difficulty switch), as two tabs over its waves, goal score, score reward, missions and initial clear bonus; its name, stage, helmet and place on the map sit above the tabs and are the same on both.

The Hard tab starts as a copy of Normal. Changing a value there gives Hard its own, and the note at the top of the tab lists which values those are. Everything else keeps following Normal, so a later edit on the Normal tab still reaches Hard. "Reset to Normal" drops all of Hard's values for that battle. The tab you are on stays chosen as you move between battles.

In the file, Hard's values are a `hard` object on the battle, holding only what differs:

```json
{
  "quest_id": 351,
  "kind": "battle",
  "waves": [[{"enemy":1,"level":1}]],
  "goal_score": 900,
  "hard": {
    "waves": [[{"enemy":1,"level":50}]],
    "goal_score": 20000
  }
}
```

`hard` may set `waves`, `goal_score`, `score_reward`, `missions`, `clear_bonus`, `break_bonus`, `exp` and `gil`. An empty `clear_bonus` there means Hard writes none where Normal does. A battle with no `hard` plays the same on both, so a file written before Hard existed still loads unchanged. The check bar covers Hard's enemies, characters, abilities and items too, and starts those problems with "Hard:".

The download writes the canonical layout, so a diff is only the change you made.

The field's painting is in [public/images/maps](../public/images/maps). It is placed as the client draws it. The painting is one quad of the client's 1136 by 640 stage times the field's `disp_scale_x` and `disp_scale_y` (`scale_x` and `scale_y` in [src/lib/field-maps.json](../src/lib/field-maps.json), from the client's `mst_field_disp`), with the whole texture stretched over it, and the hexes are drawn at 0.86 stage pixels to the design pixel. Chapter 1 has scales 2 and 3, so its square texture is drawn wider than tall. The grid sits in the same place on every painting: the centre of hex (1, 1) is 309.04 stage pixels right of the painting's top-left corner and 269.04 below it. That is the client's own formula (libDelta `0x4ae158` and `0x4bb5ac`), and nothing in it depends on the field. It was checked in ReDroid on the paintings of fields 1, 2, 11, 13 and 230, which have four different shapes. The paintings other than Chapter 1's were loaded over Chapter 1's hexes by swapping the field's display row in the running client. A field with several maps has a size for each in `mst_special_field_map_size`; a second map has not been captured. Even columns are drawn half a row (62 pixels) south of odd ones, as the client draws its hex frames, so neighbouring hexes share their edges. The client writes that shift as 53.32, which is 62 at 0.86. See the [README](../README.md).

## The map export

`npm run field-maps` writes every field painting in the client archive to `public/images/maps`, with `thumbs/`, and lists them in `src/lib/field-maps.json`: 375 fields, 439 maps and 282 distinct pictures.

- Each field has its id, name, `group`, `act` (story only) and `maps`. `width` and `height` are the size the client draws a map, in stage pixels. The textures are square, so stretch them to that size. The thumbnails already have those proportions.
- `grid` gives hex (1, 1)'s centre, the column and row step and the even-column shift, in the same stage pixels.
- A field's file holds an image per level. The client uses the level as the image index (`0xdc3cfc`), and twice the level for Act 4 chapters, which keep a grey copy after each one (`0xdc3d10`). The grey copies are not exported.
- `overlays` are the images that no level in `mst_special_field_map_size` or `mst_field_bgm_change_data` refers to: fields 7, 9, 10, 282 and 1424. The client can lay an image over the map once a hex is cleared (`0xdc3dc4`). The hex says which image, and that came from the server, so when each one appeared is not known.
- Some levels in `mst_field_bgm_change_data` have no image in the file. What they show is not known, and they are not in the manifest.
- The pictures are WebP at quality 90, for the editor only. They are not a game resource.

## What a file contains

One file is one field. Numeric ids are stored without names. The editor and error messages show the names from `@dff-oo/resources`.

Put the video or page that shows a site in `sources`. `notes` can still be written by hand; the editor keeps it but does not edit it, and the server ignores it.

The editor numbers quests itself and does not show the ids. Each new site takes the next free one, and deleting a site does not renumber the others. Ids must be unique and must not use the field clear marker (`field id * 100 + 99`, so 199 on field 1). Chapter 1's are 191-364. Whether other unused ids work in the client without a matching client master is still unverified.

`world` (where the chapter sits on the world map), `defaults` and `quest_battle_id` are for a game server. The editor keeps them if a file has them, and otherwise leaves them out. You do not need to add them.

## Check before a pull request

`npm test` checks the example map and the field paintings. `npm run build` typechecks the editor and writes the static site. The shape of a map (schema, unique quest ids, one start and one goal, no shared hexes, reveal links, a connected path, three missions on every battle) is the bar at the bottom of the editor. It also checks that enemy, ability, item, character, stage and summon ids exist, and that ability and character labels match the installed names.

Do not invent battles to fill a gap.
