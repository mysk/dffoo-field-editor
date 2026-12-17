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
[chapter-1]: https://mysk.github.io/field-editor/#f=v1.zZpbb9s4FoD_ygGxwLQA44rUxZd56i3dAXbQ2aazeUgDg5aYmGOZ9IpUnUyQ_74g5YssUUrSOt0-2ZLpI5LnOzce3aF_6HTOlwxN0NyYlZ68erW81YvBtTDzcjYQ6tWV4Hl2wjNhVFFdDKq_DP7SSiKM3D00IRitVWG_3aEVK9hyeoMmhJAQby5v0SSJYozSXJXZ_sfqcvujZEvufqN0e3WLJkMSYGRUmc7tb7vvt7XvazSJgt3VHE1Ce5UqmU3dBKcic6NTJY2QXJqp4ZWsucj4tJpFdeseo4xfsTI32i5mVnC2mM6ULDWaRHGAEb9ZoUmE0bXI0YSOMPpvybWZzpgxOZ-KbKqurjQ3aBJbWVoYrtHk4m4zzE4kDAhGCyEzNEFpaXTKJUcYze3zLwgm4SVGBf_KWc6z6ewWTWSZ5xjN-JUq-NSwfOEmkOacFdupXdyha77U7qmXGEnlHotOlTLsmoO6AjPnoApxLSTLMdCAJieEnpBwAp_en7_-9A7Db1IYwXJ4awXDGysYwwe-hJs4ACWdhHTOVoYXsGQrYFf2m7u7WcUA3eODlcb7lVYbhCq9ogkiJwT-KJgoBIdzITMNf5gBkPpG0OZGuJ3TdkVOvKWOfXX7e3GHuOTLW3cz5195jibk_hL77-MjjO6QcYnRtWL5VKeq4GgytiC679OCr1nhLKTSFLV8LIXWQkm7BCTVdKE0wndoLcxcyKkpC_sLie3DHIm6mmeH7qnTvVZlkbpNQe9OTz9-hLVYiJ3iCDj1gGGznMOLFdOGZzUcXqIaPmdpIVZGw-gVGb0aT-Bc_QtYriTHVu0S_iO-CmAyg098CX8pIS0mViUQDuCzBSMXXBrIFNdg5kK3AAlotylQTEiLAEvUgSU4TWxErJiZV3-voKCYBJf4Itx9kEt8EdmrS-u6Cm2m-7mQMWnhRps80x6eqYdnultN5FuNXf4TeP5x3JLw6ODSZ4ETSIQr5MjE-aKFVOlixtIFmNKoQrB8AJ8334CMQWhY8FuegVHQcN0QBrQitIOnyPmki9j6aC9BcQvXFkFhD0Ghh6BwR1DiCQ2OyAcIijtYif-fVJSaT9lM5MLYZw4xytnMPhSdioKjH-7jgIR7jBic5kxiWHO2sJhYN_eLBjuzGkvjBF68l3wprG9js5cPkBX2kjXsRGrY0njYRCrqQSryIBXtkBr5gqxFVJtCyevphglTlPxhRxXtyKEtckZHACdsgxNFe3DO5kIKeQ1nc5eT9iKE75AwfDk1tys7OVxd2aVRjGS53ITZ42NGgz1mvxVKwgfBpMHwBf2pORwu4QsaWOa0AbcOWLFb7VxcVrA1GJEuuGkH1LA7oI68ATVqBFSKUTpnBZuKVMlKrZ2pJr5DLM-d8u1-GVVYLW6B2a2d_T136YHutYFRZ2AeteJmywbiHhuI4XzOC-727h1nGZzlnK8a-eYIj9vhOaxTH_qoH3md6KjD5fpH97rcoNtyosdaDm1bjs2jtpbzWiyRXfpWes00CKnZBtnYRnj_4_1zzW4-8QzeMKNd5mnZ-kXDa7GsueY4fMAZx70gji0KFyTAYx-O1CqkYUNxE8ekB8ekG8d9ukiIh0dL-VF5jPrIi49BXnCQAv7slBFiwXGgUVfjwNmC59wo6WCzN94ULOW13PL3aheA2n8W3LpD-LLZBaABsNTYTfqCfgWpQJfpHOyigd8IbTQGrUAY-19tKyWmYf9Xt4dVIeVWtlZFpmG5eyDT8AVV1brneRiYBJVntkbnN-ZXIIMwHhCYM21nshm3FbediDY2yjTn0IoyUc8JBvWRmzSizPAwyowfE2TG9aMNt24bLG1dCWrFpYYrVRbgjlyAGVAy5QdlqKtZ9VytqzB65gZuNQkv4tHLXrdAwsovbMpJsqknSYhH9iPafrhBFA_9zoO2gkzU3Ny4Z3P9ZWQzhhPadz7UdFbDTmf1sTR6IQqjtydIv3OWqfXBdDynNPGRq9rIO7rXeZEjOK-wShTldMUKGzPH-5D5WVyxny1mNtRKeo5WLLueWnLYxChu5IKPSgUb2fWwthvRNr2mdVMOgwSWpbbOR-Q5zDiU0j2HZ7C2NktOxlUOrDGozZFjZdJ6IVaVNetyuVQSZkJmzivszHq4Neva3iR9JdOwOz6H9R0ceu3wgfjsB98P-LPnhY2TxZ-b53jcqbN_lyJdwHuZqlJa4S6zP6mdJce-5N4qyx7_u2e0i1yv-o6mKNs9iIOGou62mtpMpjGexsH9vUeJnQP3rquW7b-13Y5v8F1H1iel-96AKTjTZVHzT4kvhxjj_Ui7WV3zprt5X27bM9Uouvc5f8pUyStRLJ2PEekc9gNdgV15lVXOhIR0zrXNzm2aVmqegfUPTadCgz2g18zweirvdxUuaZlaD4cmFyGhTeKDYbcHH7dlugkc-u_kCWlAEnTal88fTuDUtpJq9bNnkcNv9IddicDD9XNHzfMc6QFtpAekfhjF_p7_5PlBMOqma-hRpuXjkK5GDj96THYwqrjrTrETb9pMWr2ZpJE2UxJ2mF-I4_ZiPOaH7ZaEJGht1LgnkQpw5BV-uFN9W9Oyw-6e6Tn7yl3N87lgItc1Z9CehJ313vbo99uev10QP7eVNZpIP7dNkaDv9LWdcSfNbiYNGhn341Ju0qSIUtodXUe4XbO5lyzqwbVKJIIgaAXRPvslOPLbb_KQ_YZJX2915Or4d6xYwKkqrFIabwtEbRNwHuGx1H9DM4x2000en9nVIB7XGU72ED-Q8nVJCA8kPJTl1_86_LEG1AVTbHVqP2L7kXSh1eoOJM2ma9LddPWXDrSeiXqiB-0vHbze9miEWcO0VcX3Eva9gEV-vh7FZvCcpUVI-l6wSnx-mDYjdvCUA7RRj-caez3XAWAeb0wwui6YNHpanWu43e5vyn5jiH_EOyW9Mf4YrwQkh10Cn9Opx_rggCTyTB3bc9cFgJzbtvnbuUrVTO26AFVHtlIRCDOAj2tZHUZz-MByDq8zthSGw8zmaxrKVeOAqn2knvQwG3sYsdQdMtuXK2zUtsWmo1NbO1Tn8MEdpW8O3sC9SAnE7UB12v5PVmS7DZH8xmz3uf8UPfKfjIdJ6-WZ6mS8S07QJaeZatBg3CeH4tgvp_XmRdI7H-qPT2HSjk-9ckjXfMZPkhPbk3mfnGG7fdmX0oUdb6aEw1ZJ1isn6pTT6oj0yokx8e_zMHzqujrkRE-SM7QNGa-cNs9hb9O5S04rdQ7C-8v7_wE
