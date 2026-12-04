# 📱 Personal App

> A handcrafted personal productivity suite for Android — rich-text notes, habit
> streaks and heatmaps, a category calendar, a scientific calculator and life
> analytics. Built with Flutter and Material 3, with every screen held to an
> automated layout and accessibility gate.

**All data stays on the device.** There is no account, no server and no network
call: everything lives in a local SQLite database you can export and re-import
as a single JSON file.

---

## ⚡ Download

<div align="center">

[![Download APK](https://img.shields.io/badge/⚡_Direct_Download-Latest_Android_APK-2EA44F?style=for-the-badge&logo=android&logoColor=white)](https://github.com/kssaichandan/PERSONAL-APP/releases/latest/download/app-release.apk)
[![All Releases](https://img.shields.io/badge/📦_GitHub-Releases_Page-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/kssaichandan/PERSONAL-APP/releases)

**[📥 Download the latest APK (`app-release.apk`)](https://github.com/kssaichandan/PERSONAL-APP/releases/latest/download/app-release.apk)**

*Android 8.0+ (API 26). Changelogs on the [Releases page](https://github.com/kssaichandan/PERSONAL-APP/releases).*

</div>

---

## ✨ Features

### 📝 Notes
- **Rich text** via Flutter Quill — headers, lists, bold, italics, code blocks
- **Glassmorphic search** with real-time filtering across title and body
- **Priority badges** — High 🔴, Medium 🟠, Low 🔵 — in both grid and list modes
- **Swipe gestures** — right to pin, left to trash, with haptics
- **Trash** with restore and a guarded empty-trash action
- **Full-width title and a one-row toolbar** in the editor, with a live word
  count and saving that never loses text on back or when the app is closed

### 🔥 Habits
- **Animated progress gauge** with motivational micro-copy that tracks completion
- **Streak tiers** — Spark (1–2 days), Blaze (3–6), Inferno (7–29), Cosmic Fire (30+)
- **Monthly heatmap** on a 7-column squircle grid with tap-to-log
- **Three habit types** — yes/no, count-to-target, and free count
- **Drag to reorder** with scale feedback

### 📅 Calendar
- **Four views** — Month, Week, Day and Agenda, with animated transitions
- **Category colours** — Work 🔵, Personal 🟢, Urgent 🔴
- **Agenda timeline** with connectors, duration badges and node markers
- **Recurrence** — daily, weekly or monthly, with an optional end date
- **Agenda shows what's next** — today onward, with every repeat listed

### 𝄠 Calculator
- **Recursive-descent parser**, zero dependencies — correct operator precedence
- **Answer always visible** — the display reserves a floor that grows with the
  system font scale, so the result never gets squeezed off small screens
- **Equation retained** — after `=`, `7×8` stays above the answer
- **Writes like paper** — `2π` and `3(4+1)` multiply; `CE` clears just the
  number being typed, `C` clears everything
- **Scientific drawer** — trig, log, roots and constants (`π`, `e`)
- **Memory keys** and a tap-to-reuse history sheet

### ⏳ Life Journey
- **Live counters** — years, months, days down to the second
- **Progress meter** that interpolates colour as the percentage climbs
- **Battery-aware** — the per-second ticker stops while the tab is off screen

### 🎨 Theming
- **Dynamic seed colour** — a 2D gradient picker with live hex input, feeding
  `ColorScheme.fromSeed`
- **Light / Dark / System** with interactive preview cards
- **Backup and restore** — export everything to JSON, import it back

---

## 🛠 Tech stack

| | |
| --- | --- |
| **Framework** | Flutter 3.27+ / Dart 3.7+ |
| **Design** | Material 3, `ColorScheme.fromSeed` dynamic colour |
| **State** | `provider` 6.1 |
| **Storage** | SQLite via `sqflite` 2.4 |
| **Editor** | `flutter_quill` 11.0 |
| **Notifications** | `flutter_local_notifications` 18.0 + `timezone` |

### Quality gates

Every one of these runs in CI on each push and pull request:

- **`test/layout_regression_test.dart`** — pumps every screen, editor, dialog
  and sheet across 6 device sizes × 2 text scales × 2 calculator modes, light
  and dark, empty and populated, and fails on any overflow
- **`test/accessibility_test.dart`** — holds every screen to Flutter's
  tap-target-size, labelled-tap-target and WCAG AA contrast guidelines, in both
  themes
- **`test/fab_clearance_test.dart`** — scrolls the Notes and Calendar lists to
  the end and asserts the last row clears the floating action button
- **`test/background_ticking_test.dart`** — asserts the Life tab's per-second
  work stops while it is off screen

---

## ⚙️ Build it yourself

```bash
flutter pub get          # fetch dependencies
flutter analyze          # static analysis
flutter test             # unit, widget, layout and accessibility suites
flutter build apk --release
```

On Windows, `tools/setup-windows.ps1` installs the Flutter SDK and generates the
platform files in one step.

---

## 📁 Repository layout

```
├── lib/                      Application source
│   ├── main.dart               Entry point, providers, navigation shell
│   ├── database.dart           SQLite schema and migrations
│   ├── features/               One file per feature (notes, habits, …)
│   ├── services/               Notification scheduling
│   ├── theme/                  Material 3 theme definitions
│   ├── utils/                  Small shared helpers
│   └── widgets/                Reusable widgets (colour picker)
│
├── test/                     Unit, widget, layout and accessibility suites
├── integration_test/         End-to-end critical flows
├── android/                  Android platform project
├── assets/                   App and adaptive launcher icons
├── website/                  Offline web version (HTML, CSS, JS) — see website/README.md
│
├── docs/                     Everything that is not source — see docs/README.md
│   ├── case-studies/           Long-form write-ups (HTML + PDF)
│   ├── design/                 Wireframes
│   ├── development/            Roadmap, dev notes, audit history, specs
│   └── architecture/           Generated code graph
│
└── tools/                    Developer tooling, not shipped in the app
    ├── figma-plugin/           Every app screen at low, medium and high fidelity
    ├── mobile-lofi-figma-plugin/  Low-fidelity wireframes of the mobile app
    ├── website-figma-plugin/   Every website page at low, medium and high fidelity
    └── setup-windows.ps1       One-shot Windows dev setup
```

Only `lib/`, `test/`, `integration_test/`, `android/`, `assets/`,
`pubspec.yaml` and `analysis_options.yaml` take part in the build. Everything
under `docs/` and `tools/` is supporting material.

---

## 🎨 Figma plugins

Three Figma plugins live under `tools/`, each installed the same way (Figma
desktop → Plugins → Development → Import plugin from manifest).

**[`figma-plugin/`](tools/figma-plugin/README.md) — the app, at low, medium
and high fidelity.** Redraws all 36 mobile screens, including empty states,
bottom sheets and dialogs, as native editable frames. Each screen can be drawn
as a greyscale wireframe (low), a greyscale mock-up with real text and icons
(medium) and the full-colour design in light and dark (high). A step-by-step
panel asks which screens, which levels, and whether to place each screen's
levels side by side or stacked. It regenerates the
Material 3 palette from any seed colour using the same CAM16/HCT pipeline
Flutter uses, so the mockups match what the app actually renders.

**[`mobile-lofi-figma-plugin/`](tools/mobile-lofi-figma-plugin/README.md) — the app,
low fidelity.** Generates greyscale, fully editable wireframes of the six mobile
screens (plus empty states and the scientific calculator) and 16 generic app
templates, at any phone or tablet size, with optional greeked text and design
notes. Screens reflow to the frame size instead of clipping.

**[`website-figma-plugin/`](tools/website-figma-plugin/README.md) — the website,
at low, medium and high fidelity.** Redraws all 37 desktop pages and dialogs
of the real website in [`website/`](website/README.md) (1440 × 900), using the
site's own icons, colours and spacing. It has the same step-by-step panel and
Low / Medium / High progression as the app plugin, with High in light or dark.

---

## 📄 Licence

Intended to be distributed under the MIT Licence. **The `LICENSE` file has not
been added yet** — until it is, no licence is actually granted. See
[SECURITY.md](SECURITY.md) for how to report a vulnerability.
