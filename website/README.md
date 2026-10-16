# Personal App — Web version

The phone app's features as a desktop website: **Notes, Habits, Calendar,
Calculator, Life tracker and Settings**. It is plain HTML, CSS and JavaScript,
with no build step, no libraries, no accounts and no network requests. Your
data stays in your browser on your device.

## Open it

**Option 1: double-click `index.html`.** It runs straight from the folder and
works with no internet connection.

**Option 2: host the folder (to install it as an app).** Put the `website`
folder on any static host and open it over `https://`. After the first visit,
a service worker saves every file, so the site keeps working offline.
Browsers that support it will also offer **Install app** (it's also in
Settings → Offline & Install). Some hosting options:

- Netlify Drop: drag the `website` folder onto <https://app.netlify.com/drop>.
- GitHub Pages: Pages serves a branch only from the repository root or
  `/docs`, so `website/` needs a small Pages deploy workflow (or a copy into
  `/docs`).
- To try it locally: `python3 -m http.server 8000` inside this folder, then
  open <http://localhost:8000>.

## Same data as the phone app

**Settings → Export All Data** downloads `personal_app_backup_YYYY-MM-DD.json`
in the phone app's backup format: the same tables, columns and value formats.

- A backup exported from the **phone** imports into the website (Settings → Import Data).
- A backup exported from the **website** imports into the phone app.
- The website adds one extra key, `preferences` (theme, accent colour,
  calculator mode). The phone app ignores it.

Import replaces the current data, just like on the phone.

## What's included

| Section | Features |
| --- | --- |
| Notes | Grid / list view, search (title + text), filters (Favorites, Reminders, Priority, Archived), sort (updated / created / title), show archived, pin, favourite, colour, priority, reminder, duplicate, share / copy, archive, trash with Undo, multi-select, trash (restore, delete forever, empty). Rich-text editor: bold, italic, underline, strikethrough, numbered / bullet / check lists, quote, clear format, undo / redo, word count, auto-save. |
| Habits | Today checklist with progress ring and messages, Yes/No, Count + Target and Free Count habits, + / − counters, mark all done, a "This week" grid, a details view (week strip, monthly calendar, completed %, current and best streak), 55 icons in 9 categories, colours, daily reminder, drag-to-reorder, multi-select delete, quick suggestions. |
| Calendar | Month, week, day (hourly timeline) and agenda views; search; category filter (General, Work, Personal, Urgent); daily, weekly and monthly repeats with an end date; all-day or timed events; notes; edit and delete with Undo; week starts Monday or Sunday. |
| Calculator | Basic and scientific keypads (sin, cos, tan, log, ln, √, π, e, ^, x², %, parentheses), memory keys (MC / MR / M+ / M−), history (reuse, copy, delete, clear), full keyboard input. Uses the same expression engine and number formatting as the phone. |
| Life | Time lived (years / months / days), life progress meter, expected remaining time, time left today, live totals (days down to seconds), next birthday and next 1,000-day milestone. |
| Settings | Light / dark / system theme, 16 accent colours plus a custom one (Material 3 colours generated the same way as the phone app), notification switches, export / import / clear all data (type DELETE to confirm), life tracker, calculator options, keyboard shortcuts, replay tutorial. |

The desktop layout has a sidebar. Tablets get a navigation rail and phones a
bottom bar.

## Keyboard shortcuts

| Keys | Action |
| --- | --- |
| Alt + 1 … 6 | Switch section |
| / | Search in the current section |
| Esc | Close a dialog, or save and close the note editor |
| Ctrl + S | Save and close the note |
| Ctrl + B / I / U, Ctrl + Shift + X | Bold / italic / underline / strikethrough |
| Ctrl + Shift + 7 / 8 / 9 | Numbered / bullet / check list |
| Ctrl + click | Select several notes or habits |
| Calculator | Digits, `+ - * / ^ ( ) %`, Enter, Backspace, Esc; scientific: `s c t l n r p e q` |

## Good to know

- **Reminders only work while the site is open in a tab** (the tab can be in
  the background). A website has no background service without a server, so
  if the tab is closed at reminder time, nothing pops up. The phone app
  doesn't have this limit.
- **Data is stored per browser.** Clearing the browser's site data deletes it,
  and each browser or computer has its own copy. Export a backup now and then.
- When you open the site as a file, some browsers share storage across all
  local files, and some browsers (or private windows) block it. If storage is
  blocked, the app warns you.
- A few things work slightly better than on the phone:
  - "Mark all done" fills Count + Target habits up to their target.
  - "Copy Result on Tap" is respected.
  - "Happy Birthday" shows on the birthday itself.
  - An empty new note is discarded.

## Files

```
index.html               page shell
manifest.webmanifest     install info (name, icons)
sw.js                    offline cache (http/https only)
css/app.css              all styles
js/icons.js              Material Symbols icons used by the app (Apache 2.0)
js/m3.js                 Material 3 colour scheme from the accent colour
js/util.js               DOM helpers, dates, dialogs, menus, snackbars
js/store.js              local database (same tables as the phone) + backup
js/delta.js              rich text <-> Quill Delta (the phone's note format)
js/theme.js, notify.js   theme and reminders
js/views/*.js            one file per section
js/app.js                navigation and start-up
icons/                   app icons
```

If you change any file, bump `VERSION` in `sw.js` so installed copies pick up
the update.
