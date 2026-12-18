# Field Editor

[![CI](https://github.com/mysk/field-editor/actions/workflows/ci.yml/badge.svg)](https://github.com/mysk/field-editor/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Rebuild the chapter maps of DISSIDIA FINAL FANTASY OPERA OMNIA in your browser.

**[Open the editor](https://mysk.github.io/field-editor/)**. There is nothing to install.

[![A battle of Chapter 1 open in Field Editor](docs/screenshot.webp)][chapter-1]

## What it does

- Opens any of the game's 375 chapters and events on its own painting and hex grid.
- Places cutscenes, battles, treasure, paths, gates and stairs, with the game's own names and icons.
- Moves anything placed on the wrong hex to an empty one.
- Sets a battle's enemies, missions and rewards for Normal and Hard.
- Lists what is missing or does not join up.
- Saves a map, finished or not, as a link or a JSON file.

See a finished map: **[open Chapter 1 in the editor][chapter-1]**.

## Contributing

This is a tool I made for my own use, shared in case it helps with your own projects. A map you make is yours to keep and use. [CONTRIBUTING.md](CONTRIBUTING.md) explains how to make one, how to share one back if you would like to, and how to work on the editor itself.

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
- [Importing field files](docs/importing.md): what a server reading them has to settle
- [Game images](docs/game-images.md): what is in `public/images`, and how a painting lines up with the hexes
- [Game battles](docs/game-battles.md): the battles of chapters 1 to 4 as the app's own tables have them
- [Battle stages](docs/stages.md): which stage ids have been identified

## License

The code is under the [MIT License](LICENSE).

The licence does not cover the game's images, names and text, in `public/images`, `src/data` and elsewhere. They belong to Square Enix and the other rights holders. This is an unofficial fan project by Mysk, not affiliated with or endorsed by Square Enix.

<!-- The link holds the whole of examples/field-0001.json. `npm test` fails if the two differ. -->
[chapter-1]: https://mysk.github.io/field-editor/#f=v1.zZpbb9s4FoD_ygGxwLQA44rUxZd56i3dAXbQ2aazeUgDg5aYmGOZ9IpUnUyQ_74g5YssUUrSOt0-2ZLpI5LnO1fqDv1Dp3O-ZGiC5sas9OTVq-WtXgyuhZmXs4FQr64Ez7MTngmjiupiUP1l8JdWEmHk7qEJwWitCvvtDq1YwZbTGzQhhIR4c3mLJkkUY5Tmqsz2P1aX2x8lW3L3G6Xbq1s0GZIAI6PKdG5_232_rX1fo0kU7K7maBLaq1TJbOomOBWZG50qaYTk0kwNr2TNRcan1SyqW_cYZfyKlbnRdjGzgrPFdKZkqdEkigOM-M0KTSKMrkWOJnSE0X9Lrs10xozJ-VRkU3V1pblBk9jK0sJwjSYXd5thdiJhQDBaCJmhCUpLo1MuOcJobp9_QTAJLzEq-FfOcp5NZ7doIss8x2jGr1TBp4blCzeBNOes2E7t4g5d86V2T73ESCr3WHSqlGHXHNQVmDkHVYhrIVmOgQY0OSH0hIQT-PT-_PWndxh-k8IIlsNbKxjeWMEYPvAl3MQBKOkkpHO2MryAJVsBu7Lf3N3NKgboHh-sNN6vtNogVOkVTRA5IfBHwUQhOJwLmWn4wwyA1DeCNjfC7Zy2K3LiLXXsq9vfizvEJV_eups5_8pzNCH3l9h_Hx9hdIeMS4yuFcunOlUFR5OxBdF9nxZ8zQpnIZWmqOVjKbQWStolIKmmC6URvkNrYeZCTk1Z2F9IbB_mSNTVPDt0T53utSqL1G0Kend6-vEjrMVC7BRHwKkHDJvlHF6smDY8q-HwEtXwOUsLsTIaRq_I6NV4AufqX8ByJTm2apfwH_FVAJMZfOJL-EsJaTGxKoFwAJ8tGLng0kCmuAYzF7oFSEC7TYFiQloEWKIOLMFpYiNixcy8-nsFBcUkuMQX4e6DXOKLyF5dWtdVaDPdz4WMSQs32uSZ9vBMPTzT3Woi32rs8p_A84_jloRHB5c-C5xAIlwhRybOFy2kShczli7AlEYVguUD-Lz5BmQMQsOC3_IMjIKG64YwoBWhHTxFziddxNZHewmKW7i2CAp7CAo9BIU7ghJPaHBEPkBQ3MFK_P-kotR8ymYiF8Y-c4hRzmb2oehUFBz9cB8HJNxjxOA0ZxLDmrOFxcS6uV802JnVWBon8OK95EthfRubvXyArLCXrGEnUsOWxsMmUlEPUpEHqWiH1MgXZC2i2hRKXk83TJii5A87qmhHDm2RMzoCOGEbnCjag3M2F1LIazibu5y0FyF8h4Thy6m5XdnJ4erKLo1iJMvlJsweHzMa7DH7rVASPggmDYYv6E_N4XAJX9DAMqcNuHXAit1q5-Kygq3BiHTBTTught0BdeQNqFEjoNKe1BLfIZbnTtl2f4wqrNa2gOzWyv6eu3RA9zI_6gzEo1acbDEf9zAfw_mcF9zt1TvOMjjLOV818ssRHrfDcVinPPRRPvI6zVGHi_WP7nWxQbelRI-1FNq2FJs3bS3ltVgiu_St9JopEFKzBbKxhfD-x_vjmp184hm8YUa7TNOy9YuG12JZc8Vx-IDzjXtBHFsULkiAxz4cqVVIw2biJo5JD45JN4779JAQD4-W8qPyGPWRFx-DvOAg5fvZKSPEguNAo66mgbMFz7lR0sFmb7wpWMprueTv1S4Atf8suHWH8GWzC0ADYKmxm_QF_QpSgS7TOdhFA78R2mgMWoEw9r_aVkZMw_6vbg-rwsmtbK2KTMNy90Cm4QuqqnPP8zAwCSrPbE3Ob8yvQAZhPCAwZ9rOZDNuK247EW1sVGnOoRVVop6OBfWRmzSiyvAxUWVc7124hdpoaAtHUCsuNVypsgDXUwFmQMmUH9SZrijVc7Wu4uSZG7hVHbyIRy97_QAJK0ewqRfJpmAkIR7Zj2j74QZRPPR7C9qKKlFzN-Oe3fTXic0gTfqi9GXTOw07vdPH0uiFKIzetoh-5yxT64PpeNow8ZHL1sg7utdbkSN4q7DKBOV0xQobJMf7GPlZXLGfLUg21Ep6eieWXU-xOGxiFD8q2Wvky8Pa8qNtwkzrthsGCSxLbd2LyHOYcSilew7PYG2NlJyMq6xWY1CbJmJlw3ohVpX56nK5VBJmQmbODezseLi149pmJH1F0LA7Aof1LRt6De-BCOwn3U_0s2d-jV7hzw1wPO7U2b9LkS7gvUxVKa1wl7uf1LrDsS99t8qyDX33jHbZ6lXf0RRlzwPioKGou62mNpNpjKdxcH_vUWLnwL2vquXzb-35xTc4qyPrk9J9t98UnOmyqDmkxJcljPF-pN2srnnT3bwvtwcu1Si69zl_ylTJK1EsnY8R6Rz2A13JXHmVVc6EhHTOtc2_bSJWap6B9Q9Np0KDPaDXzPB6su53FS5LmVoPhyYXIaFN4oNht8set2W6CRw67OQJcT8JOu3L5w8ncGoPh2oVsmeRw2_0h12R_-EKuaOqeY58gDbyAVJvL7G_5z95QhCMuukaepRp-Tik61FZ-qgCrTuJTryJMWkdrySNxJiSsMPeQhy3Z--xN2z3ICRBa2fGPalSgCOv8MOtGT3F8LqPPc_ZV-6qms8FE7muWX97EnbWe2Oj329s_o5__Nxm1TgH-rmNiAR9DdR2Tp00DyRp8KicmjSpoZR2h88Rbldh7r2IevSsMoUgCFpRss9eCY789po8ZK9h0nccOnKV-TtWLOBUFVYJjQP-qI288wCPpfwbzq9oN83k8albDdpxndlkD-0DOV2XhPBAwkNpfP2vwx9rMF0wxVan9iO2H0kXWq0Gf9I8J026z0n9tQGtp5qeaEH7awOvdz0aYdYwbdnwvYR9L2CRn69HsRk8Z-0Qkr53ohKf36XNCN3nd1ul56jHc429nusAMI83JhhdF0waPa0aF263-89RvzGkP-I1kN6YfoxT_OSw0e9zOvXYHhyQRJ7pkPXcNfIh5_ak--1cpWqmdo386hC1UhEIM4CPa1m1lzl8YDmH1xlbCsNhZvMzDeWq0YFqd8WTHmZjDyOWukNmSf97fFZtW2w6DltrbXIOH1xzfNNZA_fuIxC3A1X__J-syHYbIvmN2e5zf1888ve6w6T1vkvV6-6SE3TJaaYaNBj3yaE49stpvSyR9M6H-uNTmLTjU68c0jWf8ZPkxLbX7pMzbJ9A9qV0YcfLJOGwVYL1yok65bTOOHrlxJj493kYPnVdHXKiJ8kZ2iMWr5w2z2HvuXGXnFbqHIT3l_f_Aw
