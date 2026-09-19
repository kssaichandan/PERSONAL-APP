# Personal App — Figma Screen Recreator

A Figma plugin that redraws **every screen of the app** as native, editable Figma
frames: Onboarding, Notes, Habits, Calendar, Calculator, Life Journey and
Settings — 34 boards in total, including the empty states, bottom sheets and
dialogs, in light and dark.

Nothing is an image. Every board is real frames, Auto Layout, vectors and text
you can select, restyle and pull into a component library.

---

## Install it

Figma desktop app only — plugin development is not available in the browser.

1. **Get the files.** Clone the repo, or download it as a ZIP from GitHub and
   unzip it. You need the `tools/figma-plugin/` folder; the rest of the repo is
   the app itself.
2. Open the **Figma desktop app** and open (or create) any file.
3. Menu → **Plugins → Development → Import plugin from manifest…**
4. Choose **`tools/figma-plugin/manifest.json`** from the folder you just
   downloaded.
5. The plugin now appears under **Plugins → Development → Personal App — Screen
   Recreator**. Run it from there.

> Pick `manifest.json`, not `code.js`. If Figma says the manifest is invalid,
> you have most likely selected a different file or an incomplete download.

## Use it

The panel has three controls:

| Control | What it does |
| --- | --- |
| **Seed colour** | The same seed the app feeds to `ColorScheme.fromSeed`. Every colour on every board is regenerated from it. Ten presets are the app's own picker swatches; the hex field takes anything. |
| **Theme** | Light, Dark, or Both. *Both* draws the full set twice, stacked. |
| **Screens** | Which feature groups to draw. Handy when you only want to iterate on one area. |

Press **Generate screens**. Boards are laid out in labelled bands, one row per
feature, and the viewport zooms to fit. Run it again — with a different seed or
theme — and it draws a fresh set alongside, so you can compare.

Each run takes a second or two and produces roughly 2,900 nodes per theme.

---

## What you get

| Group | Boards |
| --- | --- |
| **Onboarding** | All 6 walkthrough pages, with the gradient illustration, badge accent, step chip and progress dots |
| **Notes** | List, Grid, Empty, Note editor (with the Quill toolbar), Options sheet, Trash sheet |
| **Habits** | Today's checklist, Analytics with the monthly heatmap and stat blocks, Empty, Add-habit sheet, Colour picker dialog |
| **Calendar** | Month, Week, Day (hour rail with placed event blocks), Agenda timeline, Agenda empty, Event editor sheet, Day detail sheet |
| **Calculator** | Basic keypad, Scientific keypad, History sheet |
| **Life** | Date-of-birth setup, Journey with the live badge and metric grid, Life-expectancy dialog |
| **Settings** | The full scrolling screen with all six sections, plus the Clear-data, Final-confirmation and About dialogs |

Boards are 412 × 915 dp — a Pixel-class Android viewport, matching the app's
logical pixel space 1:1, so measurements you take in Figma are the numbers you
would write in Dart.

---

## How the colours stay true

The plugin does not hard-code a palette. `src/00-m3.js` is an independent
implementation of the CAM16 / HCT pipeline that Flutter runs through
`material_color_utilities`, so a seed produces the same tonal palettes and the
same role mapping that `ColorScheme.fromSeed` produces at runtime.

It is verified against the published Material 3 reference scheme: for the
baseline seed `#6750A4` it reproduces `primary`, `primaryContainer`,
`secondary`, `secondaryContainer`, `tertiary`, `surface`, `onSurface`,
`outline` and `outlineVariant` exactly, and the remainder within one 8-bit
channel step. Round-tripping any sRGB colour through HCT and back returns the
original.

Two deliberate notes:

- The `on*Container` roles resolve to tone 10 (light) / 90 (dark), and `error`
  to `#BA1A1A`. That is what the `material_color_utilities` version Flutter
  bundles produces. The Material 3 **website** currently documents the newer
  2025 mapping, where those roles differ. The plugin follows the app, not the
  website.
- Flutter 3.22+ resolves `fromSeed` to the `tonalSpot` variant, which fixes
  palette chroma at 36 / 16 / 24 / 6 / 8 rather than deriving it from the seed.
  That is why a vivid seed still yields calm neutral surfaces — as it does in
  the app.

Non-scheme colours are lifted verbatim from the source: habit swatches and
calendar category colours from `lib/features/`, radii and the type scale from
`lib/theme/app_theme.dart`.

---

## Working on the plugin

Sources live in `src/` and are concatenated into `code.js` — Figma plugins get
no module loader, so the split is for readability only.

```bash
cd tools/figma-plugin
node build.js        # rebuild code.js from src/*.js
npm test             # build, then run every builder against a stubbed Figma API
npm run audit        # build, then report content overflowing its frame
```

`test/figma-stub.js` is a small stand-in for the Figma scene API that validates
what the real one validates — colour ranges, enum values, fonts loaded before
use, minimum node sizes — so a broken builder fails in the terminal rather than
in front of you. `test/run.js` exercises all 34 screens across eight
seed/theme combinations including the `#000000` and `#FFFFFF` edge cases.

`test/audit.js` walks the result and reports anything whose content exceeds its
frame, in the spirit of the app's own `test/layout_regression_test.dart`. One
finding is expected and intentional: **Notes / List**'s body runs past the
viewport, because that list scrolls.

**Always run `node build.js` after editing `src/`** — Figma loads `code.js`, and
an un-rebuilt change will simply not appear.

| File | Role |
| --- | --- |
| `src/00-m3.js` | CAM16 / HCT colour engine and the tonalSpot scheme |
| `src/10-tokens.js` | Radii, type scale, category and priority colours |
| `src/20-helpers.js` | `Frame` / `Text` / `Rect` / `Circle` / `Ring` wrappers over the scene API |
| `src/30-icons.js` | 64 outlined 24×24 glyphs |
| `src/40-components.js` | App bar, nav bar, FAB, cards, list tiles, switches, chips, sheet and dialog scaffolds |
| `src/5x-*.js` | One file per feature area |
| `src/90-main.js` | UI message handling, band layout, entry point |

---

## Known limits

- **Icons are redrawn, not Google's.** They are authored geometrically to match
  the Material Symbols the app uses at the same optical weight, rather than
  shipping third-party path data. A few complex glyphs are simplified.
- **Fonts.** The plugin prefers Roboto (what Android renders) and falls back to
  Inter. Figma's Roboto has no Semi Bold, so 600-weight text maps to Medium;
  Inter covers the full range if you would rather have exact weights.
- **Content is representative.** Notes, habits and events are plausible sample
  data, not your device's. Change the arrays at the top of each `src/5x-*.js`
  to use your own.
- **Boards are single-state.** Pressed, focused and scrolled-mid-list states are
  not drawn.
