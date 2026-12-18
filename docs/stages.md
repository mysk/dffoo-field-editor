# Battle stages

A battle's `stage_id` picks the 3D scene it is fought in. [src/data/stages.json](../src/data/stages.json) lists the ids as `{ id, model }`. The client has no stage names, so the ones that have been checked live in [src/lib/stage-names.json](../src/lib/stage-names.json). The editor merges that file over the list. A stage with no entry shows as "Stage <id>".

## Ids and models

Stage `id` loads the client model `S<id - 1>Model`, zero-padded to three digits: stage 1, the Prairie, is `S000Model`. Models `S000` to `S178` exist except `S099`, so the ids are 1 to 179 without 100. An earlier version of this list numbered each stage by its model, one too low, and so listed a stage 0 that has no model.

`S100` and `S103` (stages 101 and 104) are small models that ship inside the app, not with the downloaded files. What they are for is not known.

## Pictures

[public/images/stages](../public/images/stages) has a picture of each stage, named by id. See [game-images.md](game-images.md#stage-pictures) for how they were made. Stages 18, 72 and 109 have none.

## Names

The client has no names for its stages. A search of its tables found a stage number in only two places: the field table gives a stage to the four Dimensions' End fields (69, 74 and 110), and one battle table has a single row, for stage 165. Those tables came from the server while the game ran.

The battle tables that ship inside the app do give a stage to every battle, for chapters 1 to 4 and a few early events. See [game-battles.md](game-battles.md).

So the names in [src/lib/stage-names.json](../src/lib/stage-names.json) are ours:

- Most are a short description of the stage's picture, such as "Beach" or "Lava Field", written with capitals like the game's own names. A "(2)" marks a stage that looks the same as an earlier one.
- The World of Illusions stages are named after the one cutscene set on each.
- `confirmed` is `true` only for a stage checked in the game: 1 Prairie, 2 Forest and 3 Cavern so far. The editor shows every name the same way; the file is where to see which are checked.
- Stages 18, 72 and 109 have no picture and so no name.

Change a name when you know a better one, and set `confirmed: true` once the stage has been checked in the game. `notes` is for anything still uncertain.

## Where a stage is seen

Cutscenes are played on the same stages, and their scripts say which. [src/data/stage-talks.json](../src/data/stage-talks.json) lists, for each stage, the talk ids of the cutscenes set on it: 143 stages have at least one. It was read from the client's 2,224 cutscene scripts (`talk_event_<id>.bin.dz`), where a row with opcode 2 changes the stage to the one its first operand names. One script, `talk_event_067`, could not be read.

The picker shows the first cutscene's title under each stage, lists them all from the count in the picture's corner, and searches all of them, so typing a cutscene's title finds the stage it is set on. A battle next to that cutscene on the map is likely, though not certain, to use the same stage.
