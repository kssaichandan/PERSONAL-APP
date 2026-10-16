# Lo-Fi Wireframer — Figma plugin

Generates **low-fidelity** wireframes inside Figma: greyscale, boxy, un-branded and
fully editable. It's the counterpart to plugins that produce polished high-fidelity
screens. This one produces the rough structure you sketch *before* any colour or
styling decisions.

> Siblings: [`../figma-plugin/`](../figma-plugin/README.md) (shown in Figma as
> **Personal App — Screens (Low · Medium · High)**) draws all 36 of the
> app's mobile screens at **low, medium and high** fidelity, laid out as one
> progression; use it when you need the three levels to match. This plugin is
> the quick sketching tool: any frame size, greeking on demand, and 16 generic
> app templates beyond this app. [`../website-figma-plugin/`](../website-figma-plugin/README.md)
> draws every page of the **website** at low, medium and high fidelity.

![The six app screens as generated](docs/preview-app-screens.png)

## What it makes

| Group | Screens |
|---|---|
| **This app** (mirrors `lib/features/*.dart`) | Notes, Notes — empty, Habits, Calendar, Calculator — basic, Calculator — scientific, Life Journey, Life Journey — no DOB, Settings |
| **Screens** | Sign in, Sign up, Onboarding, Home / dashboard, List + search, Detail, Form, Settings list, Profile, Search + results, Empty state, Card feed, Calendar month, Chat, Checkout, Loading / skeleton |
| **Flows** | Confirm dialog, Bottom sheet |

There's also **Add the component kit**, which adds a board showing every building
block (app bar, nav, inputs, buttons, list items, switches, month grid, keypad,
dialog, sheet…). Each block is turned into a real Figma component where the editor
supports it.

![Generic templates](docs/preview-templates.png)

## Install (takes about a minute)

Figma only runs plugins under development in the **Figma desktop app**. The browser
version can't load them.

1. Download this repo (or just the `tools/mobile-lofi-figma-plugin/` folder) to your computer.
2. Open the **Figma desktop app** and open any design file.
3. Main menu (Figma logo, top-left) → **Plugins** → **Development** →
   **Import plugin from manifest…**
4. Select `tools/mobile-lofi-figma-plugin/manifest.json`.
5. Run it: main menu → **Plugins** → **Development** → **Lo-Fi Wireframer**.

You don't need to build or `npm install` anything. Figma loads `code.js` and
`ui.html` directly.

## Using it

1. **Frame size**: pick a device. *This app — 393 × 873* matches the frame size used
   in the Figma recreation guide. *Custom…* accepts any size from 240 × 320 up.
2. **Screens**: the six main app screens are ticked by default. Use **All 6 app
   screens**, **Select all**, **Clear**, or type in the filter box.
3. **Options**
   - **Greek the body text**: body copy becomes grey bars so reviewers judge
     structure, not wording. Buttons, tabs and titles stay readable.
   - **Status bar / Bottom nav**: switch the device chrome off.
   - **Design notes**: adds numbered notes under each screen explaining the
     layout decisions (useful for a coursework submission).
   - **Corners**: *Sharp* (classic wireframe), or *Match this app's radii*
     (cards 20, buttons/inputs 16, sheets 28, taken from `lib/theme/app_theme.dart`).
4. **Generate wireframes**. Frames are placed to the right of whatever is already
   on the page, so repeated runs never overlap.

## Design rules it follows

- **Greyscale only.** Colour is a high-fidelity decision; showing it early gets the
  wrong things reviewed.
- **Real auto layout everywhere**, with named layers (`App bar`, `Body`, `Habit card`,
  `Key / =` …), so every screen is editable instead of being a flat drawing.
- **Accessible sizes are kept even in lo-fi**: icon buttons are 40dp, checkboxes and
  switches keep a 44dp tap target, and nav items span the full bar.
- **Screens adapt to the device.** Lists fit as many rows as the frame holds, and on
  a small phone optional content is dropped in a set order (e.g. the sign-in screen
  loses its secondary button before anything important) so nothing gets clipped.

## Verifying changes

```bash
cd tools/mobile-lofi-figma-plugin
node test/run.js          # structural checks, ~1 second
node test/run.js --svg    # also writes SVG previews to test/out/
```

`test/figma-mock.js` is a stand-in for the Figma plugin API with a small
auto-layout solver. The runner builds **every template at six sizes (320 × 640 up
to 834 × 1112) and under five option sets**, then fails on:

- any thrown error or invalid API use (setting text before its font loads, `FILL`
  without an auto-layout parent, zero-size nodes…)
- any frame whose content overflows it, or any child wider than its parent
- a FAB, dialog or sheet positioned outside the screen
- overlapping frames when several screens are generated at once

It also checks itself: the runner confirms the mock rejects each of those mistakes,
so a pass can't come from a mock that accepts everything.

**Limits:** this is an approximation of Figma, not Figma. Text widths are estimated
from average glyph widths, so a pass means the structure is sound, not that every
pixel matches. Check a real run in Figma before relying on exact spacing.

## Files

| File | Purpose |
|---|---|
| `manifest.json` | Plugin definition. No network access is requested. |
| `code.js` | Everything that builds nodes: tokens, icons, atoms, templates, placement. |
| `ui.html` | The panel. Follows Figma's light/dark theme. |
| `test/` | Headless mock + verification runner. |
| `docs/` | Preview images used in this README. |
