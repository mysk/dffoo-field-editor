# Contributing

Thanks for helping. You can send in a map, report a problem, or work on the editor.

## Send in a map

You need a GitHub account, but no code or Git.

1. Check the [open issues](https://github.com/mysk/field-editor/issues) to see whether someone is already working on the chapter.
2. Open the [editor](https://mysk.github.io/field-editor/), choose the map, and click a hex to say what is on it.
3. Work through the problems listed at the top of the page.
4. Press **Save** and copy the link, or download the JSON file.
5. Open a [map issue](https://github.com/mysk/field-editor/issues/new?template=map.yml), paste the link or attach the file, and say where the information came from.

You can work in whichever order suits you:

- **In play order.** Place the first cutscene or battle, which is the start, then each thing after it. Something new is taken to be revealed by what you placed beside it, and a run of path by what it leads from.
- **Layout first.** Press **Lay Path** and click or drag over every hex the map uses. Then turn hexes into cutscenes and battles, select the hexes each one reveals, and set **Revealed By** for all of them at once.

To select several hexes, hold Ctrl and click them, or press **Select Hexes** and click or drag. Double-click a hex to select everything revealed with it.

**Save often.** The editor does not keep your work when the page closes. An unfinished map can be saved and loaded again later.

### Do not guess

A map should show what was in the game. Work from a video, a screenshot or a guide, and link to it. If you cannot find something, such as a battle's enemies, leave it and say so in the issue. Do not make something up to clear the problem list: an unfinished map is still useful, and someone else may know the rest.

### What to work on

Any chapter helps. The story chapters (Acts 1 to 4) are the best place to start, then the Lost Chapters.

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
