# Importing field files

This page is for whoever writes the code that reads field files into a server. It lists what the editor leaves for the importer to settle. [field-files.md](field-files.md) describes the file itself.

## An id in a file may stand for several rows

The game often has several rows with one name: 58 enemies are called "Heretic Manikin", and 239 abilities "BRV Attack+". Someone building a map cannot tell those rows apart, and a bare id would not help them, so the editor does not ask.

- Each list in the editor shows a name once.
- Choosing a name saves the **lowest id** that has it.
- A file that already names another id of the same name keeps that id until something else is chosen. The editor shows it under the shared name.
- A row with no name is listed by its id, as "Unnamed (6)". Enemies 6 and 33 are the only ones.

So an id in a field file means "a row with this name", and for most lists nothing says the lowest id is the one the map needs. **The importer has to decide which row to use.** The rule is in [src/lib/options.ts](../src/lib/options.ts).

### Where these ids are in a file

| List | Key in the file | On |
|---|---|---|
| Cutscenes | `before_talk` | a cutscene |
| Summons | `grants_summon` | a cutscene or battle |
| Enemies | `enemy`, in each wave of `waves` and of `hard.waves` | a battle |
| Characters | `in_party` in a mission, `ally` in a reward | a battle's missions, a cutscene's rewards |
| Abilities | `use_ability` in a mission | a battle's missions |
| Items | `item_type` and `item_id` in a reward | any reward list |

### How much each list is affected

Counted from [src/data](../src/data) as extracted from the global client.

| List | Rows | Names | Names shared by several rows | Rows the editor cannot choose | Most shared |
|---|---|---|---|---|---|
| Summons | 55 | 13 | 13 | 42 | Ifrit, Shiva and Ramuh, 5 each |
| Abilities | 9,978 | 2,897 | 1,559 | 7,081 | BRV Attack+ (239), HP Attack+ (195), HP Attack++ (153) |
| Cutscenes | 2,289 | 1,815 | 338 | 474 | Radiant Artifacts (114), World of Illusions Ultimate (10), Mission Dungeon (6) |
| Enemies | 967 | 761 | 105 | 206 | Heretic Manikin (58), Planesgorger (10), Seymour (6) |
| Items | 256 | 251 | 1 | 5 | Panel Mission Reward (6) |
| Characters | 170 | 169 | 1 | 1 | Jack (2) |

### What is known for each list

- **Summons: the lowest id is right.** The client's summon table marks only the first row of each summon `creatable`, which is the one a player can hold. The others are not. For "Grants summon" the importer can use the id as it is.
- **Enemies: not known.** Rows that share a name are different enemies, and the editor's data has only their id and name. A battle that needs a particular one will have the wrong enemy unless the importer can work it out, for example from the battle's level, its chapter, or the client's own battle tables in [game-battles.md](game-battles.md).
- **Cutscenes: not known.** The 114 "Radiant Artifacts" rows are different scenes. The field a file belongs to, or the order of its cutscenes, may narrow it down.
- **Abilities: not known.** A mission such as "use BRV Attack+" reads the same to a player whichever row is meant, but the server has to count the right ability. The mission also carries a `label`, the name as the editor showed it. An ability's owner would tell rows apart; it was looked for in the client's tables and not found.
- **Items and characters: nearly unaffected.** One name each is shared.

### What an importer should do

1. Treat each of these ids as a name. Look the name up in the same list and find every row that has it.
2. Where there is one row, use it.
3. Where there are several, choose by what the importer knows and the editor does not, and report the ones it cannot settle so they can be fixed by hand.
4. Do not assume a file only ever holds the lowest id. Files made before this rule, written by hand, or produced by [scripts/starter-fields.ts](../scripts/starter-fields.ts) from the client's battle tables hold exact ids, and those should be kept.

## Stage names are ours

A battle's `stage_id` is the game's number and can be used as it is. The stage names shown in the editor are descriptions of the pictures and are not from the game. See [stages.md](stages.md).
