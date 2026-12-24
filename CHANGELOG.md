# Changelog

Versions follow [semver](https://semver.org), applied to what a product can depend on: class names, token names, `data-` attributes, `window.heyrav` and the theme contract.

- **Major** (2.0.0): something stable or beta is renamed, removed or takes different markup, or a theme that compiled no longer does.
- **Minor** (1.1.0): new components, tokens or theme keys. Experimental parts may also change here, and the entry says how.
- **Patch** (1.0.1): fixes that need nothing from you.

Released files never change. `system.heyrav.in/v1.0.0/` stays as it is; `system.heyrav.in/v1/` moves to the newest 1.x.

## 1.0.0 - 2026-12-24

The first packaged release. Before it, the only address was `system.heyrav.in/heyrav.css`, which changes with every edit to the system.

### Added

- The npm package `heyrav`, and pinned copies at `/v1.0.0/` and `/v1/`.
- `npx heyrav theme my-theme.json -o my-theme.css`: compiles a product theme without cloning the repository. With `-o`, a theme that fails leaves the last good CSS alone.
- `heyrav.init(element)`: wires tabs, sliders, reveals, count-ups and morph buttons in markup added after the page loads.
- Eight components, all experimental: stack and cluster, page header, form layout, settings row, list rows, alert, empty state, app shell. Tokens `--form-w` and `--side-w`.
- The theme contract: the tokens a product may set, marked `"theme"` in `tokens.json`.

### Changed

- `heyrav.js` can be imported on a server, where it does nothing.
- Redaction 35 loads from a fixed version instead of `@latest`, so a pinned stylesheet always gets the same font.

### Fixed

- The morph button hides when its panel opens, so it grows into the panel instead of jumping.

### Renamed, if you linked the system before 1.0

| Before | Now |
|---|---|
| `.case-nav` | `.pager` |
| `.cmp` | `.table-compare` |
| `.ia-path` | `.crumbs-path` |
| `.case-link`, `.contact-actions` | `.btn` classes and `.btn-group` |

The patterns only heyrav.in uses moved out of `heyrav.css` into `heyrav-site.css`.
