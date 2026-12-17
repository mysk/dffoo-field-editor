# Field Editor

[![CI](https://github.com/mysk/field-editor/actions/workflows/ci.yml/badge.svg)](https://github.com/mysk/field-editor/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Rebuild the chapter maps of DISSIDIA FINAL FANTASY OPERA OMNIA in your browser.

**[Open the editor](https://mysk.github.io/field-editor/)**. There is nothing to install.

[![Chapter 1 open in Field Editor](docs/screenshot.webp)][chapter-1]

## What it does

- Opens any of the game's 375 chapters and events on its own painting and hex grid.
- Places cutscenes, battles, treasure, paths, gates and stairs, with the game's own names and icons.
- Sets a battle's enemies, missions and rewards for Normal and Hard.
- Lists what is missing or does not join up.
- Saves a map, finished or not, as a link or a JSON file.

See a finished map: **[open Chapter 1 in the editor][chapter-1]**.

## Contributing

You can help without writing any code: pick a chapter you remember or have a video of, build its map, and send it in. [CONTRIBUTING.md](CONTRIBUTING.md) explains how, and how to work on the editor itself.

## Run it locally

You need [Node.js](https://nodejs.org/) 22 or later.

```bash
git clone https://github.com/mysk/field-editor.git
cd field-editor
npm install
npm run dev
```

Then open http://localhost:3000.

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the editor and reloads as you edit |
| `npm test` | Runs the tests |
| `npm run build` | Checks the types and writes the static site to `out/` |

It is a static [Next.js](https://nextjs.org/) site with no server. The buttons, dialogs and other controls in `src/ui` are built on [Base UI](https://base-ui.com/). Names of characters, enemies and items are in `src/data`.

## Documentation

- [Field files](docs/field-files.md): what a saved map contains
- [Game images](docs/game-images.md): what is in `public/images`, and how a painting lines up with the hexes
- [Battle stages](docs/stages.md): which stage ids have been identified

## License

The code is under the [MIT License](LICENSE).

The licence does not cover the game's images, names and text, in `public/images`, `src/data` and elsewhere. They belong to Square Enix and the other rights holders. This is an unofficial fan project by Mysk, not affiliated with or endorsed by Square Enix.

<!-- The link holds the whole of examples/field-0001.json. `npm test` fails if the two differ. -->
[chapter-1]: https://mysk.github.io/field-editor/#f=v1.3Zpbb9s4FoD_ygGxwLQA44rUxZd56mXSHWAGnW06m4c0MGiJiTiWSa9I1ckE-e8LUr7IEqX0knaDfbJk00c8PN-58FB36B86zfmKoRnKjVnr2YsXq1u9HF0Lk1eLkVAvrgQvshOeCaPK-mZU_2X0l1YSYeS-QzOC0UaV9uoOrVnJVvMbNCOEhHh7e4tmSRRjlBaqyg4_1re7HyVbcfcbpbu7WzQbkwAjo6o0t7_tr28b1xs0i4L9XY5mob1LlczmboJzkbnRqZJGSC7N3PBaVi4yPq9nUX91j1HGr1hVGG2VWZScLecLJSuNZlEcYMRv1mgWYXQtCjSjE4z-U3Ft5gtmTMHnIpurqyvNDZrFVpYWhms0u7jbDrMTCQOC0VLIDM1QWhmdcskRRrl9_gXBJLzEqOSfOCt4Nl_copmsigKjBb9SJZ8bVizdBNKCs3I3tYs7dM1X2j31EiOp3GPRqVKGXXNQV2ByDqoU10KyAgMNaHJC6AkJZ_D-l_OX799g-FUKI1gBr61geGUFY3jLV3ATB6Ckk5DmbG14CSu2BnZlr9y3Wy1G6B4faRofNK0XCNV2RTNETgj8UTJRCg7nQmYa_jAjIM2FoO2FcCu3YZ_ckl7cIS756tbRV_BPvEAzcn-J_d_jRxjdI-MSo2vFirlOVcnRbGrZc9fzkm9Y6ZyiNg61SKyE1kJJqwKSar5UGuE7tBEmF3JuqtL-QmL7MAefrufZY27qzK1VVaZuUdCb09N372AjlmJvKwLOImDYouDwbM204VmDgOeoQcxZWoq10TB5QSYvpjM4V78BK5Tk2Fpawr_FJwFMZvCer-AvJaQlw5oEwhF8sCwUgksDmeIaTC50h4mA9tNPMSEdo1uIjuB3ltiKWDOT13-voaCYBJf4Itx_kEt8Edm7SxutSm3mh7mQKekQRtsI0wGEqQdhutcm8mlj1R9G-MehSsJHZ5V-Fx6BRLimjMxcxFlKlS4XLF2CqYwqBStG8GF7BWQKQsOS3_IMjIJWgIYwoDWUPQhFLvJcxDYSe6GJO4R2oAkHoAk90IR7aBJPAnAQdqGJvzcewaPhUWk-ZwtRCGOfOcaoYAv7UHQqSo5-eHwDEh54YnBaMIlhw9nS8mJD3E8a7MwaUE0TePaL5Cth4xpbPH8AsXAQsXEvW-OO6cM2W9EAW5GHrWjP1sSXUy2r2pRKXs-3TJiy4t4gFe1hoR1YJo_ASthlJYoOrJzlQgp5DWe5qzoHqcF3SBi-mpvbtZ0cru_sAlKMZLXaZtXHJ4sGB7J-LZWEt4JJg-Ej-lNzOFbhIxpZzLQBpwes2a124S0r2QaMSJfcdPNn2J8_J978GbXyJ8UozVnJ5iJVsjarzeR6Z3mjSmuq3e1eQfZ37lK-HmR70ptsJ51c2GE7HmA7hvOcl9wt0BvOMjgrOF-3ysYJnnZTriOcXfP6IT60J97gOOkJsA-P7pHxBQE2-lynoV2nsRXTzmleihWyC7KT3vAKQhpuQbZuEd7_-GjccJn3PINXzGhXY1riftLwUqwagTgOHwi98SCeUwvIBQnw1AcptQZpuU_chjQZgDTph_RQGBLiodSy_6iURkPkxY9BXnBU-T11ygix4DjQqNvNwNmSF9wo6WCzX7wqWcobJeXv9SoAtf8sOSuKW_i4XQWgAbDU2EX6iH4GqUBXaQ5WaeA3QhuNQSsQxv5X2z0R03D4q1vDesvkNNuoMtOw2j-QafiI6q2453kYmARVZHYDzm_Mz0BGYTwikDNtZ7IdtxO3m4g2NsG059BJMNFAe4L6yE1aCWZ8nGCmrfyys4vTzmZDu08EteZSw5WqSnBdE2AGlEz50bbS7UF1rjZ1njxzA3f2gmfx5Pmg85Ow9v7t9pBs94ckxBP7Ee0-3CCKx_4QQTsJJmovYTywhP5tYTtJk86eYtwbdt5VRi9FafSu0fM7Z5naHD3S00yJv30nGnlHD0Ye8giRJ6wLPDlfs9ImvOkh330QV-zpJry9u7Ms0_BKqaU12YeS1WXhDbUpzVpQbJtxdWHo5tV2chdurDqNOFPwKwOq6laNZKDrYt3As-cct4mMW3Vjj1uHQQKrSttwI4oCFhwq6dTgGWys_5KTaa2XxqC2HcTavfVSrGvP1tVqpSQshMxchNi7-Hjn4g3lkqEt0bg_I4fNJRh7ffKBjOz3Fr9XfO1W-7O9otU1fGJO0A5n016b_asS6RJ-kamqpBXuKvyTRms49hX51li2m--esWPyAfM9mqHsYUActAx1t7PUdjKt8TQO7u89RuwdeIh3jfr-tT28eLSAF38PW1N6OAYwJWe6KhvBJ_FVFFN8GGln16cT3et0uTuJqUfRQzz6U6ZKXoly5eKPSHM4DHQ77TrirAsmJKQ517ZWt8G00jwDGzvaAYcGB3ivmeHNwt4fRlxxM7fRD80uQkLb3hCM-8PztCvTTeA4OCftmBj0-pcvHs7g1J4MNfbRHkXGT6h1_RhlBG2VEaTZbGJ_50-tjmhDM-mHZuyxn0XiGJpWoT45yujDdXTirY1J50AladXGlIQ9vhPiuDtlj-9gq3hIgs5yTAdKnABHXuHH6zFpO1H_-eU5-8Td5sUWb4VueGv3QXZm_1eO0zrzedpuQoKhhmm38E3a5400aBW-pOMnzWRH-5PdBHe3Ye71hmauq3N-EASdnDbkkQRHfo9MHvLIMBk64py47fcbVi7hVJV25Vvn9FEXeOfjXwP8ZyJM-xEmn1-ENUidNkFNDqQ-UJ31SQiPJDxUkDf_Ov6xXtIHU2xtaj9i-5H0odVp6CftpkXSfxDqr_JpszD05AM6XOU_eE76TYRZx7QbgG8l7FsBi76aLxts_ldheOitp8QXh2k7PQftPeRkIHBNvYHriC9PMCYYXZdMGj2vOxBusX3How8w99Wxrpny468Mgp994Jocd_B9SDTzeXBEEvlOB6nnrkMPBbcH2K9zlaqF2nfo635YbSIQZgTvNrJuIXN4ywoOLzO2EobDwhZnGqp1q5XUbXcnA1zGHkYsdcdckto0D5yfNtrdHN66Jve2DQbuLUUgTsu6D_5PVmZ7pSW_Mbu1HO5vR_6edZh03lmpe9Z9coI-Oe1qggbTITkUx345nfccksH5UH8KCpNuChqUQ_rmM_0iObHtp_vkjLvHh0NVW9jzHkg47uyjBuVEvXI6ZxWDcmJM_Os8Dr9Urx450RfJGdujEq-cLs_h4KFvn5xOdRyE95f3_wU
