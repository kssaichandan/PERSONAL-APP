# Personal App — Screens (Low · Medium · High)

A Figma plugin that redraws **every screen of the app** as native, editable Figma
frames: Onboarding, Notes, Habits, Calendar, Calculator, Life Journey and
Settings — 36 boards in total, including the empty states, bottom sheets and
dialogs, in light and dark.

Every board can be drawn at **low, medium and high fidelity**, laid out so each
screen's three versions stack in one column: the same layout, progressively
more finished.

Nothing is an image. Every board is real frames, Auto Layout, vectors and text
you can select, restyle and pull into a component library.

---

> **Two lo-fi-looking plugins live in this repo, so check you open the right one.**
> This plugin, *Personal App — Screens (Low · Medium · High)*, is the one that
> asks which screens and which fidelity, and draws Low, Medium and High side by
> side. *Lo-Fi Wireframer* (`../mobile-lofi-figma-plugin/`) is a separate,
> low-fidelity-only sketching tool.

## Install it

Figma desktop app only — plugin development is not available in the browser.

1. **Get the files.** Clone the repo, or download it as a ZIP from GitHub and
   unzip it. You need the `tools/figma-plugin/` folder; the rest of the repo is
   the app itself.
2. Open the **Figma desktop app** and open (or create) any file.
3. Menu → **Plugins → Development → Import plugin from manifest…**
4. Choose **`tools/figma-plugin/manifest.json`** from the folder you just
   downloaded.
5. The plugin now appears under **Plugins → Development → Personal App — Screens (Low · Medium ·
   High)**. Run it from there.

> Pick `manifest.json`, not `code.js`. If Figma says the manifest is invalid,
> you have most likely selected a different file or an incomplete download.

## Use it

The panel walks you through four short steps. You can go **Back** at any point,
and click any finished step at the top to jump to it.

| Step | It asks | Options |
| --- | --- | --- |
| **1 · Screens** | Which screens should I create? | Tick whole features, or press **Choose** on a feature to pick single screens. Shortcuts: **All 36**, **Main 6** (one screen per bottom-nav tab), **None**. |
| **2 · Fidelity** | Which fidelity should I create? | **Low**, **Medium**, **High**, in any combination. Shortcuts: **All three**, **Low only**, **Medium only**, **High only**. |
| **3 · Layout** | How should I lay them out? | With more than one level: **Side by side** (each screen's levels next to each other on one panel) or **Stacked** (one row per level, so each screen's levels form a column). With High: the seed colour and Light / Dark / Both theme. Skipped entirely when there is nothing to ask, e.g. *Low only*. |
| **4 · Create** | A summary of your choices and the exact number of boards | **Create N boards** draws them. |

The seed colour is the same one the app feeds to `ColorScheme.fromSeed`; the ten
presets are the app's own picker swatches. Low and Medium are always drawn
light: a greyscale dark-mode wireframe adds nothing.

Boards are laid out in bands, one band per feature, and the viewport zooms to
the new boards. Figma prints every board's name just above it, so nothing else
is placed there: in **Stacked** the feature and level names sit in a margin to
the left of each row, and in **Side by side** the screen name heads each panel
with the level name under each board. Run it again with different choices and the new set is
placed to the right of what is already on the page, never on top of it.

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
| **Settings** | The scrolling screen with all six sections, drawn as three phone-sized boards (top, middle, bottom), plus the Clear-data, Final-confirmation and About dialogs |

Every board is exactly 412 × 915 dp — a Pixel-class Android viewport, matching
the app's logical pixel space 1:1, so measurements you take in Figma are the
numbers you would write in Dart. Screens that scroll (Habits analytics, Life
journey, Settings) are drawn as the phone shows them, content beyond the
screen scrolled out of view; Settings is long enough to be split into three
boards so none of it is lost.

Text keeps the app's limits too: where a card gives text a fixed number of
lines, the extra is cut off with "…", as `maxLines` does in the app, instead
of running over the row below.

---

## Low, medium and high fidelity

| Level | What you see | What is left out |
| --- | --- | --- |
| **Low** | Layout, hierarchy and navigation. Titles, labels, numbers and button text stay readable. | Colour (a five-step grey ramp), shadows, gradients, rounded corners above 4 dp, icons (grey dots), body copy (grey lines). |
| **Medium** | Everything in Low, plus the real copy, real icons, type scale and spacing. | Colour, gradients and shadows. |
| **High** | The screen as the app renders it, with the Material 3 scheme from your seed. | Nothing. |

**How it works.** Medium and Low are not drawn by separate code. Each screen is
built once at High fidelity, then `src/80-fidelity.js` converts the finished
board in place. So the three levels cannot drift apart: every frame, every
gap and every text box sits at the same position in all three.

- **Medium greys keep contrast.** Each colour becomes the grey with the same
  WCAG relative luminance. Contrast ratios are defined from luminance alone, so
  every text-on-background pair keeps exactly the contrast it has in colour.
- **Low greeks body copy only.** Regular-weight text of 24+ characters, and
  bold text of 48+, becomes grey lines with the same footprint. Shorter text
  and anything larger than 16 pt stays, because a wireframe whose navigation
  cannot be read cannot be reviewed.
- **High is untouched.** Ticking only High runs exactly the code path the
  plugin had before fidelity levels existed, and produces identical output.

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
node test/fidelity.js   # Low / Medium checks (also part of npm test)
node test/selection.js  # screen picking and layouts (also part of npm test)
```

`test/figma-stub.js` is a small stand-in for the Figma scene API that validates
what the real one validates — colour ranges, enum values, fonts loaded before
use, minimum node sizes — so a broken builder fails in the terminal rather than
in front of you. `test/run.js` exercises all 36 screens across eight
seed/theme combinations including the `#000000` and `#FFFFFF` edge cases.

`test/fidelity.js` checks the Low and Medium boards against High: every node
inside a board has the same size and position at all three levels; Medium
keeps every word and icon; Low uses only the grey ramp, has no effects, greeks
exactly the body copy, and its grey lines fit their boxes for wrapped text of
every size; and High inside a mixed run is identical to a High-only run.

`test/selection.js` checks the screen picker and layouts: the panel receives
all 36 screens; each one draws exactly its own 412 × 915 board; unknown or
empty selections are refused; side by side puts each screen's levels on one
row, in order, inset inside their panel; no label touches a board, another
label, or the band above a board where Figma prints the frame's name (sized for
10% zoom); repeated runs on one page land clear of each other; and a run that
fails part-way leaves the page as it found it.

`test/overflow.js` uses `test/layout-mock.js`, a stand-in that wraps text
across lines and, like Figma, never grows a text box whose height was set. It
fails if any text needs more lines than its box holds, or any fixed frame's
content spills out, in every board at every level and theme. It reproduces the
Notes / Grid overlap seen in real Figma on the earlier version, and passes now.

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
| `src/80-fidelity.js` | Converts a finished High board to Medium or Low |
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
