# heyrav design system

A design system for any product: tokens, components and patterns as plain CSS. Documented with live examples at **[system.heyrav.in](https://system.heyrav.in)**.

## Use it

```html
<link href="https://fonts.googleapis.com/css2?family=Onest:wght@400..600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="https://system.heyrav.in/v1.0.0/heyrav.css">
<script src="https://system.heyrav.in/v1.0.0/js/heyrav.js" defer></script>
```

Or from npm:

```sh
npm install heyrav
```

```js
import 'heyrav/heyrav.css';
import 'heyrav/heyrav.js';   // optional: tabs, dialogs, toasts and other behaviour
```

Make it your product's own with a theme, one JSON file ([guide](https://system.heyrav.in/theming/)):

```sh
npx heyrav theme my-theme.json -o my-theme.css
```

`/v1.0.0/` never changes, and `/v1/` moves to the newest 1.x. The [changelog](https://github.com/techno-leader/heyrav-system/blob/main/CHANGELOG.md) says what each version changed. The files at the root (`/heyrav.css`) change with every edit and are for the docs and heyrav.in.

## Worlds

One system, many worlds: the same markup can become an 8-bit platformer (Pixel), a paper garden (Paper Pixel), a polar night (Aurora) or a sunken ruin (Sunken), each with a light and a dark side. No attribute is Studio, the system as it ships.

```html
<html data-world="aurora">
<link rel="stylesheet" href="https://system.heyrav.in/worlds.css">
<script src="https://system.heyrav.in/js/worlds-data.js" defer></script>
<script src="https://system.heyrav.in/js/worlds.js" defer></script>
<button data-world-set="pixel">Pixel</button>
```

A world is `tokens/worlds/<id>.json` (token overrides: `base`, `light`, `dark`; its `icons` set and `voice`) plus an optional `css/worlds/<id>.css` for flourishes and an optional `js/worlds/<id>.js` module for its scene, hidden interactions and component behaviour (loaded only when the world is visited). Components read the **world contract** (the `world` group in `tokens/tokens.json`); its defaults are Studio, so pages that never set a world are unchanged. See [system.heyrav.in/worlds](https://system.heyrav.in/worlds/).

## Layout

| Path | What |
|---|---|
| `tokens/tokens.json` | Source of truth, W3C DTCG format. Dark values in `$extensions.heyrav.dark`. |
| `tokens/worlds/*.json`, `css/worlds/*.css` | Worlds: token overrides and flourishes. Built into `worlds.css` and `js/worlds-data.js`. |
| `js/worlds.js` | The world switch: fonts, icon sets and modules on demand, voice, the reveal, the module life cycle. |
| `js/worlds/*.js` | World modules: scenes (the Pixel landscape, the Paper Pixel plants, cat and box, the Aurora sky shader, the Sunken sea, sea life and dive sections), hidden interactions, `celebrate()` and `nudge()` answers. |
| `js/worlds-src/<id>/` | A world module in parts, joined by the build into `js/worlds/<id>.js`. Pixel's sprite library (`pixel/1-sprites.js`) is the same file as `tools/pixel-sprites.js`, which the Sprite Bench edits. Paper Pixel keeps its engine (`1-engine.js`) and asset library (`2-assets.js`) identical to `tools/paper-pixel.js` and `tools/paper-assets.js` in the tools repo, where the bench edits them. |
| `js/icons/*.js` | Icon sets a world can swap in by name: pixelarticons and Phosphor Light (both MIT). |
| `css/components.css` | Hand-written components (shipped ones ported verbatim from heyrav.in). |
| `components/<slug>.json` | One per component: the classes it owns, when not to use it (`when`, `why`, `instead`, and `see` for the page to send the reader to) and its `limits` (`maxLabelWords`, `options`, `maxPerView`). Each component page renders its "When not to use" section from it, and the build turns it into `components.json`, `DESIGN.md` and `llms.txt` for agents. A case marked `"draft": true` waits for approval and is left out everywhere. |
| `css/docs.css`, `js/docs.js` | Documentation chrome only (`d-` prefix). |
| `js/heyrav.js` | Behaviour for interactive components. No dependencies. |
| `scripts/check.mjs` | The system's own check; `build.mjs` runs it last and fails on any error. |
| `scripts/site-check.mjs` | Checks a site built on the system (heyrav.in) against it: raw colours, spacing, durations, easings, z-index and font sizes where a token exists, unknown tokens, page-only colour tokens, drifted fallback copies, and page CSS that restyles a class a component owns. Rules come from `tokens/tokens.json` and `components/*.json`. Run it from the site's root: `node ../heyrav-system/scripts/site-check.mjs`. The site keeps today's findings in `ds-baseline.json` and fails only on new ones; `--hook` checks one edited file for a Claude Code hook, `--ci` never writes the baseline. |
| `scripts/theme.mjs` | Makes a product theme; `bin/heyrav.mjs` runs it as `npx heyrav theme`. A theme may set only the tokens marked `"theme"` in `tokens/tokens.json` (the contract), and fails on a colour with no dark pair or a text pair under 4.5:1. |
| `scripts/release.mjs` | Freezes a version: see Release. |
| `v1.0.0/`, `v1/`, `releases.json` | Released files and their sha256. Never edit them: the check fails if one changes. |
| `themes/*.json` | Sample product themes. The build compiles each to `themes/<id>.css`, plus `themes/preview.css` scoped for the docs. |
| `src/*.html` | Page sources: `<page>` blocks with `<example>`, `<swatches>`, `<tokentable>` and `<ph icon/>` tags. |
| `src/icons/` | Phosphor Regular SVGs, fetched from phosphor-icons/core. |

## Build

```sh
node build.mjs
```

No dependencies. Regenerates `css/tokens.css`, `heyrav.css`, `worlds.css`, `js/worlds-data.js`, every page folder, the search index, `sitemap.xml`, `404.html`, and `components.json`, `DESIGN.md` and `llms.txt`, which agents read. Generated page folders carry a `.generated` marker and are rebuilt from scratch, so never use a page slug that matches a source folder.

## Release

1. Raise `version` in `package.json` and add a `## x.y.z - YYYY-MM-DD` section to `CHANGELOG.md`.
2. `npm run release` builds, writes `/v<x.y.z>/` and `/v<major>/`, and records their hashes in `releases.json`.
3. Commit, then `npm publish`. It refuses if the files differ from the released ones, so npm and the CDN always match.
4. Merge, then `git tag v<x.y.z>` and push the tag.

## Edit mode (owner only)

Open any page with `#edit` at the end of the address (for example `https://system.heyrav.in/#edit`) and paste a fine-grained GitHub token that can write to this repository (Contents and Pull requests: read and write). The token is checked with GitHub once and remembered in that browser (`localStorage` "hr-edit-token") until it expires or you press Forget token in the review panel. On that device the site stops loading the Clarity analytics script. After that, the device shows an "Edit page" button on every page.

The editor is one widget at the bottom of the page: a pencil when collapsed, a row of tools when open, and a larger panel grown from the same bar to review changes, sign in and raise a pull request. Keys: T, R, A, N pick a tool; Esc closes.

- **Text**: click any text, including labels inside the live demos, and type. Enter finishes, Esc cancels.
- **Remove**: click a block to strike it out; click again to bring it back.
- **Add**: click a block to add a paragraph after it.
- **Note**: drag a box and write a note for Claude.

Everything autosaves on the device (`localStorage` "hr-edits"). **Raise a PR** writes the edits into `src/*.html` on a `copy-edits/…` branch, saves the full list in `edits/`, and opens a pull request that lists anything it could not place. **Copy for Claude** copies the same list as a message. Locally, `node scripts/apply-edits.mjs <file>` applies an exported list to `src/`. Run `node build.mjs` before merging. Visitors never load the editor: the page only fetches `js/edit.js` on a device that has unlocked it or when the address has `#edit`.

## Licence

The code, tokens and documentation are MIT: see [LICENSE](https://github.com/techno-leader/heyrav-system/blob/main/LICENSE). Use them in any product, commercial or not, and keep the notice.

Not covered by that licence, and not for reuse:

- the heyrav brand: `assets/brand/` (the mark, the lockup, the icons made from them)
- the audio in `assets/audio/` and the images in `assets/img/`, `assets/sfx/` and the world folders

Third-party parts keep their own licences: Phosphor icons and pixelarticons (MIT), and the fonts the system names (Onest is SIL OFL; check any font you swap in).
