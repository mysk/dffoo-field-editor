# Contributing

Field Editor is a tool I made for my own use, shared in case it is useful to you. Use it for your own projects.

If you would like to share a map, report a problem or work on the editor, this page says how.

## Use it for your own project

- A map you make is yours. **Save** gives you a link to share and a JSON file to keep.
- [Field files](docs/field-files.md) describes what the file holds, so you can read it into whatever you are building. [Importing field files](docs/importing.md) covers what a server reading one has to settle.
- The code is under the [MIT License](LICENSE). Fork it, change it, or take parts of it. The game's images, names and text are not covered by that licence; the [README](README.md#license) says more.
- [examples](examples) has a finished Chapter 1, and [fields](fields) has chapters 1 to 5 with their battles filled in and not yet placed.

## Make a map

1. Open the [editor](https://mysk.github.io/field-editor/), choose the map, and click a hex to say what is on it.
2. Work through the problems listed at the top of the page.
3. Press **Save** and copy the link, or download the JSON file.

You can work in whichever order suits you:

- **In play order.** Place the first cutscene or battle, which is the start, then each thing after it. Something new is taken to be revealed by what you placed beside it, and a run of path by what it leads from.
- **Layout first.** Press **Lay Path** and click or drag over every hex the map uses. Then turn hexes into cutscenes and battles, select the hexes each one reveals, and set **Revealed By** for all of them at once.

To select several hexes, hold Ctrl and click them, or press **Select Hexes** and click or drag. Double-click a hex to select everything revealed with it.

**Save often.** The editor does not keep your work when the page closes. An unfinished map can be saved and loaded again later.

## Share a map

This is optional. If you have made a map and would like it kept with the project for others to use, open a [map issue](https://github.com/mysk/field-editor/issues/new?template=map.yml), paste the link or attach the file, and say where the information came from. You need a GitHub account, but no code or Git. An unfinished map is welcome.

### Do not guess

A shared map should show what was in the game. Work from a video, a screenshot or a guide, and link to it. If you cannot find something, such as a battle's enemies, leave it and say so in the issue. Do not make something up to clear the problem list: an unfinished map is still useful, and someone else may know the rest.

## Report a problem or suggest something

Open an [issue](https://github.com/mysk/field-editor/issues/new/choose). For a bug, a link to the map makes it much easier to find.

## Work on the editor

The [README](README.md#run-it-locally) has the setup. For anything large, open an issue first so we can agree on it before you spend time on it.

1. Fork the repo and make a branch.
2. Make the change, with a test if it affects saved maps or the problem list.
3. Run `npm test` and `npm run build`.
4. Open a pull request. Add a screenshot if something looks different.

Pull requests are squashed into one commit named after the pull request, so write its title as a [conventional commit](https://www.conventionalcommits.org/), such as `fix: keep the map centred when zooming`. The site updates itself after a merge.

### Guidelines

- **Follow the game.** Use its art, wording and behaviour. Say in the pull request how you know, and if you are not sure, say that too.
- **Keep old maps opening.** People have saved files and links.
- **Keep it simple.** There is one dark theme, set in `src/app/theme.css`.
- **Do not edit the game's images by hand.** [Game images](docs/game-images.md) lists what each folder holds.

### Where things are

| Path | What it holds |
| --- | --- |
| `src/components/` | The page: the map, side panel and dialogs |
| `src/ui/` | Buttons, dialogs, lists and other controls |
| `src/data/` | The game's names and ids, taken from the English client |
| `src/lib/field/` | The file format, the problem checks and the hex grid |
| `src/lib/` | Editing, links and images |
| `test/` | The tests |
| `examples/` | A finished Chapter 1 |
| `fields/` | Chapters 1 to 5 with their battles filled in and not yet placed |

## License

Code you contribute is released under the [MIT License](LICENSE).
