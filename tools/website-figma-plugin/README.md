# Personal App — Website Wireframes

A Figma plugin that draws **low-fidelity wireframes for the website version** of
Personal App: the same six areas the mobile app has — Notes, Habits, Calendar,
Calculator, Life and Settings — re-laid for a desktop viewport.

Seven boards: a wireframe key plus one page per section, each with a numbered
annotation column explaining the layout decisions.

> This is the **lo-fi** plugin. Its sibling, [`../figma-plugin/`](../figma-plugin/README.md),
> draws the **mobile app** screens at low, medium and high fidelity, with real
> Material 3 colour at high.

---

## Install it

Figma desktop app only — plugin development is not available in the browser.

1. **Get the files.** Clone the repo, or download it as a ZIP from GitHub and
   unzip it. You need the `tools/website-figma-plugin/` folder.
2. Open the **Figma desktop app** and open (or create) any file.
3. Menu → **Plugins → Development → Import plugin from manifest…**
4. Choose **`tools/website-figma-plugin/manifest.json`**.
5. It now appears under **Plugins → Development → Personal App — Website
   Wireframes**.

> Pick `manifest.json`, not `code.js`.

## Use it

| Control | What it does |
| --- | --- |
| **Viewport** | Desktop 1440×1024, Laptop 1280×900, or Tablet 1024×820. Layout reflows — the calendar grid, note columns and metric tiles all resize against the chosen width. |
| **Screens** | Which of the six to draw. |
| **Numbered annotations** | Adds a notes column beside each board explaining why the layout is what it is. Turn it off for a clean deck. |

Press **Draw wireframes**. Boards stack vertically with the key at the top, and
the viewport zooms to fit.

---

## Why it looks like this

Low fidelity is a deliberate constraint, not an unfinished state. The moment a
wireframe carries brand colour and real copy, reviews drift onto the colour and
the wording. Everything here is greyscale with placeholder bars so the
conversation stays on **structure, hierarchy and flow**.

The vocabulary, also drawn on the key board:

| Element | Means |
| --- | --- |
| Stack of grey bars | Running copy. Length is indicative; wording is undecided. |
| Single bar | One line — a title, a value, a field label. |
| Crossed box | Image, chart or media area. |
| Small square | Icon slot; the glyph is a later decision. |
| Filled button | The primary action. One per region. |
| Outlined button | Everything that is not the primary path. |
| Filled toggle track | Setting is on. |

Real words appear only where the word *is* the decision: navigation labels,
button labels, column headers, view-mode names.

## What changes from mobile to web

The interesting work is the translation, and each board's annotations spell out
its own case. The recurring moves:

- **Six bottom tabs become a persistent left rail.** Horizontal space is cheap
  on desktop and vertical space is not.
- **The floating action button disappears.** It has no web convention; primary
  actions move to the top bar.
- **Bottom sheets become side rails.** The calendar's day detail and the
  calculator's history are permanently visible instead of modal.
- **Detail screens collapse into rows.** A habit's weekly strip is inline per
  row on web, rather than behind a separate mobile detail view.
- **Search is promoted.** A persistent top-bar field, not an icon that expands.
- **Settings gains sub-navigation.** Six sections is too long as one web column.

---

## Working on it

Sources live in `src/` and are concatenated into `code.js` — Figma plugins get
no module loader, so the split is for readability only.

```bash
cd tools/website-figma-plugin
node build.js        # rebuild code.js from src/*.js
npm test             # build, then run every builder against a stubbed Figma API
node test/audit.js   # report any content overflowing its frame
```

**Always run `node build.js` after editing `src/`** — Figma loads `code.js`, and
an un-rebuilt change will not appear.

| File | Role |
| --- | --- |
| `src/00-tokens.js` | Greyscale ramp, viewports, 8px grid, type ramp |
| `src/10-helpers.js` | `Frame` / `Text` / `Rect` / `Circle` / `Line` wrappers |
| `src/20-primitives.js` | The wireframe vocabulary — copy blocks, buttons, toggles, callouts |
| `src/30-chrome.js` | Browser bar, sidebar, top bar, page scaffold |
| `src/40-screens.js` | The six screens and their annotations |
| `src/90-main.js` | Legend, board layout, entry point |

`test/figma-stub.js` stands in for the Figma scene API and validates what the
real one validates — colour ranges, enum values, fonts loaded before use,
minimum node sizes, and that a `LINE` is stroke-only and zero-height.
`test/run.js` covers all three viewports and partial screen selections;
`test/audit.js` walks the output and reports content exceeding its frame. Both
are currently clean.

## Known limits

- **Single state per board.** No hover, focus, loading, empty or error states.
- **Static content.** Row and card counts are fixed; these are layout studies,
  not data-driven comps.
- **Desktop only.** The three presets are all wide. A genuine mobile-web
  breakpoint would be a different set of boards, not a narrower one of these.
- **Not a component library.** Boards are plain frames. If you want the shared
  chrome as a real Figma component, promote it by hand after generating.
