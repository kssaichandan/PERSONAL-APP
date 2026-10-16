# Personal App — Website (Low · Medium · High)

A Figma plugin that redraws **every page of the Personal App website**
([`website/`](../../website/README.md)) as native, editable Figma frames:
Onboarding, Notes, Habits, Calendar, Calculator, Life Journey and Settings.
That is 37 desktop boards in total, including empty states, side panels,
menus and dialogs.

Every board can be drawn at **low, medium and high fidelity**. The levels
share exactly the same layout, because Medium and Low are derived from the
finished High board instead of being drawn separately. High is drawn in
light, dark or both.

The boards copy the real site: the same icons (the glyph data is read from
`website/js/icons.js` at build time), the same Material 3 colours (generated
from the accent colour exactly as the site does), and the same sizes, radii
and spacing as `website/css/app.css`. Nothing is an image; every board is
frames, Auto Layout, vectors and text you can edit.

> Sibling plugins: [`../figma-plugin/`](../figma-plugin/README.md) draws the
> **mobile app** at low, medium and high fidelity with the same panel and
> engine. [`../mobile-lofi-figma-plugin/`](../mobile-lofi-figma-plugin/README.md)
> is a low-fidelity-only sketching tool for the mobile app.

---

## Install it

You need the Figma **desktop app**; plugin development isn't available in the browser.

1. **Get the files.** Clone the repo, or download it from GitHub as a ZIP and
   unzip it. You need the `tools/website-figma-plugin/` folder.
2. Open the **Figma desktop app** and open (or create) any file.
3. Menu → **Plugins → Development → Import plugin from manifest…**
4. Choose **`tools/website-figma-plugin/manifest.json`**.
5. The plugin appears under **Plugins → Development → Personal App — Website
   (Low · Medium · High)**.

> Choose `manifest.json`, not `code.js`. If you imported the earlier
> low-fidelity version of this plugin, re-import the manifest from the new
> download. If Figma then lists two entries, remove the old one under
> Plugins → Development → Manage plugins in development.

## Use it

The panel walks you through four short steps. You can go **Back** at any
point, or click a finished step at the top to jump to it.

| Step | It asks | Options |
| --- | --- | --- |
| **1 · Screens** | Which screens should I create? | Tick whole sections, or press **Choose** on a section to pick single boards. Shortcuts: **All 37**, **Main 6** (one page per sidebar section), **None**. |
| **2 · Fidelity** | Which fidelity should I create? | **Low**, **Medium**, **High**, in any combination. |
| **3 · Layout** | How should I lay them out? | **Side by side** (each screen's levels next to each other) or **Stacked** (one row per level). With High: the accent colour and the theme (Light / Dark / Both). |
| **4 · Create** | A summary with the exact number of boards | **Create N boards** draws them. |

Low and Medium are always drawn in light greyscale, because a greyscale dark
wireframe shows nothing a light one doesn't. Running the plugin again places
the new set to the right of what's already on the page, never on top of it.

### The three levels

| Level | Looks like |
| --- | --- |
| **Low** | A five-step grey ramp, square-ish corners, icons as placeholder dots, and body copy as grey lines. Titles, labels, numbers and button text stay readable. |
| **Medium** | Greyscale and flat, with the real text, icons, type sizes and spacing. Every colour becomes the grey with the same luminance, so contrast is preserved. |
| **High** | The finished website in full colour, in light or dark. |

---

## What you get

Every board is **1440 × 900**: the desktop layout with the sidebar.

| Section | Boards |
| --- | --- |
| **Onboarding** | All 6 tour pages, shown as the dialog over the first-run page |
| **Notes** | Grid, List, Empty, Editor panel (rich-text toolbar, checklist, reminder bar), Trash panel, Selection, Card menu, Colour dialog, Priority dialog |
| **Habits** | Today (progress ring, checklist, "This week" grid), Details (week strip, monthly calendar, streaks), Empty (quick suggestions), New habit dialog, Reminder dialog, Selection |
| **Calendar** | Month (with the day panel), Week, Day (hourly timeline), Agenda, Agenda empty, Event editor |
| **Calculator** | Basic and Scientific keypads, each with the history panel |
| **Life** | Journey (time lived, progress meter, remaining time, milestones, live metrics), Setup, Expectancy dialog |
| **Settings** | The page in two boards (top and scrolled bottom), plus the Import, Clear-data and Final-confirmation dialogs |

The sample data is the set the website was tested with (four notes, four
habits, five events in October 2026), so the boards line up with screenshots
of the real site.

## Not included

- **Tablet and phone layouts.** The website switches to a navigation rail
  below 1100 px and a bottom bar below 700 px. These boards cover the desktop
  layout only.
- **Hover and focus states**, except where a board is specifically about one
  (the open card menu, the focused field in a dialog).
- **Real font.** The site uses each visitor's system font. Figma draws it in
  Inter (falling back to Roboto), so text widths can differ by a few pixels
  from what a particular browser shows.

---

## Working on it

Sources live in `src/`. `build.js` concatenates them into `code.js`, together
with the icon data from `website/js/icons.js`. Figma plugins get no module
loader, so the split is only for readability.

```bash
cd tools/website-figma-plugin
node build.js          # rebuild code.js
npm test               # build, then every check below
node test/audit.js     # report content wider than its frame
node test/render.js out Notes high light   # draw boards to SVG for a visual check
```

**Run `node build.js` after editing `src/` or the website's icons.** Figma
loads `code.js`, so a change that hasn't been rebuilt won't appear.

| File | Role |
| --- | --- |
| `src/00-m3.js` | Material 3 scheme from an accent colour (CAM16 / HCT, same as the site) |
| `src/10-tokens.js` | Board size, sidebar width, gutter, radii, category and priority colours |
| `src/20-helpers.js` | `Frame` / `Text` / `Rect` / `Circle` wrappers, colour mixing |
| `src/30-icons.js` | Draws the site's Material Symbols glyphs |
| `src/40-web.js` | Sidebar, page header, buttons, chips, cards, dialogs, panels, menus |
| `src/50-56-*.js` | One file per section |
| `src/80-fidelity.js` | Derives Medium and Low from a finished High board (shared with `../figma-plugin`) |
| `src/90-main.js` | Screen registry, canvas layout, entry point |

The tests run the plugin headlessly against stand-ins for the Figma API:

- `test/run.js` draws every board for several accent colours and themes.
- `test/fidelity.js` checks that Low and Medium keep High's layout to the
  pixel, use only greys, and greek only body text.
- `test/selection.js` checks the panel's choices, the canvas layout, and that
  labels never collide with boards.
- `test/overflow.js` uses `test/layout-mock.js`, which wraps text, to check
  that nothing spills out of its box.
- `test/render.js` draws boards to SVG from that same layout model, which is
  how the boards were compared side by side with screenshots of the real
  website. It's an approximation of Figma, not Figma itself.
