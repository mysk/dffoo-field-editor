# Field files

A field is a chapter or event, and one JSON file holds one field, named after its number in four digits: `field-0001.json`. The editor writes these files, so you only need this page to read or change one by hand. [examples/field-0001.json](../examples/field-0001.json) is a complete Chapter 1.

The schema is [src/lib/field/schema.ts](../src/lib/field/schema.ts), published as [field.schema.json](https://mysk.github.io/field-editor/field.schema.json). The problem list in the editor comes from [src/lib/field/check.ts](../src/lib/field/check.ts).

```json
{
  "field": 1,
  "sites": [
    {"quest_id": 301, "kind": "cutscene", "hex": [1, 13], "revealed_by": null, "before_talk": 4}
  ]
}
```

Things are stored by id. Their names come from [src/data](../src/data), which was extracted from the global client. The editor lists each name once and saves the lowest id that has it; a file that names another id of the same name keeps it until something else is chosen. Whoever reads the file decides which of a name's rows to use: see [importing.md](importing.md).

## Sites

Each entry in `sites` is something on the map.

| `kind` | What it is | Its own values |
| --- | --- | --- |
| `cutscene` | A cutscene, named by its talk title | `before_talk`, `clear_bonus` |
| `battle` | A battle | `name`, `stage_id`, `strong_enemy`, `side_quest`, `waves`, `goal_score`, `score_reward`, `missions`, `clear_bonus`, `items`, `gil`, `enhancement`, `exp`, `hard` |
| `treasure` | A chest | `name`, `treasure` |
| `path` | Empty hexes to walk along | `hexes`, `first_quest_id` |
| `gate` | A gate that opens once other sites are cleared | `opens_when` |
| `stairs` | Stairs to another hex | `direction`, `to` |

These are shared:

- `hex` is the column and row. A path has `hexes` instead.
- `level` is which of the field's maps the site is on. The first map is 0 and is left out.
- `quest_id` is unique in the file. The editor gives out the next free one. A path has `first_quest_id`, and its hexes count up from there. `field * 100 + 99` is kept for clearing the field and cannot be used.
- `revealed_by` is the quest id of the site that makes this one appear. The start has `null`. There is one start, on a cutscene or a battle. See [What reveals a hex](#what-reveals-a-hex).
- `goal` marks the site that clears the field. There is one goal, on a cutscene or a battle.
- `grants_summon` and `torsion` are for cutscenes and battles. A Torsion, the game's swirling vortex, is drawn one hex above its site.
- `sources` is a list of links that show where the information came from, and `notes` is free text. The editor keeps both but cannot edit them yet.

`world`, `defaults` and a battle's `quest_battle_id` are for game servers. The editor keeps them but does not show them, and a map does not need them.

## What reveals a hex

Clearing a cutscene or a battle makes more of the map appear: usually a run of path and whatever stands at the end of it. Every hex names what reveals it in `revealed_by`, and all the hexes that name the same thing appear together. Here clearing battle 2 shows three hexes of path and the cutscene after them (their other values are left out):

```json
{"quest_id": 2, "kind": "battle", "hex": [1, 2], "revealed_by": 1},
{"kind": "path", "hexes": [[1, 3], [1, 4], [1, 5]], "first_quest_id": 3, "revealed_by": 2},
{"quest_id": 6, "kind": "cutscene", "hex": [1, 6], "revealed_by": 2}
```

- A path reveals nothing. It is only somewhere to walk, so `revealed_by` never names a path. The editor used to name the path hex next door for a new site; such a file still opens, and each of those sites is moved to what reveals that path, which plays the same.
- A `path` entry is only a way to write several path hexes at once. Its hexes share a map, a `revealed_by` and their notes, and their quest ids count up from `first_quest_id`. Where the entries begin and end means nothing: the editor joins and cuts them as it needs to, and no hex's quest id changes when it does.
- `revealed_by` can be left out while a map is being made. It means nothing has been chosen yet, and the editor lists those hexes as a problem. A map is not finished until every hex has one. Leaving it out is new: files that never do open as before, and a file that does will not open in an older editor.

In the editor, what is on a hex and what reveals it are separate. Changing a path hex into a battle leaves its Revealed By as it was. Hexes move from one reveal to another only when their Revealed By is set, one at a time or several together.

## Rewards and missions

A reward is `{"gems": 20}`, `{"gil": 1000}`, or an item as `{"item_type": 11, "item_id": 2, "num": 1}`. A list can have several items, but gems, gil and an ally only once each. A cutscene can also give an ally, `{"ally": 1}`, by character id, and the map shows that character's head on the hex. The game shows a cutscene's rewards in the order they are listed.

Older files have `chara_icon` and `joins` on a cutscene in place of an ally. The editor still opens them and turns the two into one, after the other rewards.

A battle has three missions, each with its own reward. A mission is one of:

| Mission | In the game |
| --- | --- |
| `{"no_kos": true}` | Clear without any KO's |
| `{"within_turns": 12}` | Clear within 12 turns |
| `{"breaks": 3}` | Inflict 3 or more Breaks |
| `{"no_breaks_taken": true}` | Clear without taking any Breaks |
| `{"use_summon": true}` | Use a summon |
| `{"in_party": 11, "label": "…"}` | Have that character in your party |
| `{"use_ability": 101, "label": "…"}` | Use that ability |

`no_breaks_taken` and `use_summon` are new. Files without them open as before, and a file that uses them does not open in an older editor.

 `"reward": null` is no reward, and so is `"score_reward": null`. A mission that leaves `reward` out, as older files do, gives 20 gems. `clear_bonus` is given the first time a site is cleared. Left out, it gives nothing. Before version 0.0.12 a battle without one gave 20 gems, so add them to older maps that relied on it.

## Results

After a battle the game shows a Results screen with four boxes: Items, Gil, Enhancement and EXP. A battle can set each, and gives them on every clear:

```json
{"items": [{"item_type": 11, "item_id": 2, "num": 1}], "gil": 28, "enhancement": 0, "exp": 4}
```

`items` holds items only. Left out, a battle gives no items and no Enhancement, 28 gil and 4 EXP, which is what the game's first battle shows. The game shows Enhancement as locked until Chapter 1 is cleared. Which value the client reads Enhancement from has not been worked out; its code names a `board_points` beside a battle's `break_bonus`, which may be it.

`items` and `enhancement` are new. Files without them open as before, and a file that uses them does not open in an older editor.

## Normal and Hard

Both difficulties share the map. A battle's `hard` holds only what differs, and the rest follows Normal:

```json
{
  "waves": [[{"enemy": 1, "level": 1}]],
  "goal_score": 900,
  "hard": {
    "waves": [[{"enemy": 1, "level": 50}]],
    "goal_score": 20000
  }
}
```

It can set `waves`, `goal_score`, `score_reward`, `missions`, `clear_bonus`, `break_bonus`, `items`, `exp`, `gil` and `enhancement`. An empty `clear_bonus` or `items` means Hard has none.

## Stairs

`to` is the column, row and level the stairs lead to. They go one way, so the way back is a second set. `direction` only changes the picture.

```json
{"quest_id": 10002, "kind": "stairs", "hex": [10, 7], "revealed_by": 10001, "direction": "down", "to": [8, 4, 1]}
```

Stairs have not been tried in the game client. They follow how it reads them: `level` is field_quest `hex_z` (libDelta `0x4b2f74`), and `to` is its `warp_point` (`0x4b17f4`), used when the stairs are tapped (`0x492ea8`). They are API quest type 8.
