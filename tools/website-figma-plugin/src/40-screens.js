// =============================================================================
// The six screens
// -----------------------------------------------------------------------------
// Each mirrors an area of the Flutter app, re-laid for a desktop viewport:
// what was a scrolling single column becomes a primary region plus a secondary
// rail, since the width is there to use.
// =============================================================================

// ---------- 1. Notes ---------------------------------------------------------

function NoteCard(w, o) {
  o = o || {};
  return Panel({
    name: 'Note card', w: w, layout: 'V', gap: 12, padding: 14,
    children: [
      Frame({
        name: 'Card head', w: w - 28, layout: 'H', gap: 8, align: 'CENTER',
        children: [
          o.badge ? Frame({
            name: 'Badge', h: 18, radius: 4, layout: 'H', px: 7, align: 'CENTER', justify: 'CENTER',
            fill: GREY_200,
            children: [Text(o.badge, { size: 10, weight: 600, color: GREY_700, line: 13 })],
          }) : null,
          Spacer(),
          IconBox(14),
        ].filter(Boolean),
      }),
      Bar(Math.round((w - 28) * (o.titleRatio || 0.72)), 12, { fill: GREY_300 }),
      CopyLines(w - 28, o.lines || 3),
      Frame({
        name: 'Card meta', w: w - 28, layout: 'H', align: 'CENTER',
        children: [Bar(56, 8, { fill: GREY_200 }), Spacer(), Bar(38, 8, { fill: GREY_200 })],
      }),
    ],
  });
}

function screenNotes() {
  var cw = contentWidth() - 56;
  var cols = 3, gap = 16;
  var cardW = Math.floor((cw - gap * (cols - 1)) / cols);

  var cards = [];
  var shapes = [
    { badge: 'Pinned', lines: 3 }, { lines: 2 }, { badge: 'High', lines: 4 },
    { lines: 3 }, { badge: 'Pinned', lines: 2 }, { lines: 3 },
  ];
  shapes.forEach(function (s) { cards.push(NoteCard(cardW, s)); });

  var rows = [];
  for (var i = 0; i < cards.length; i += cols) {
    rows.push(Frame({
      name: 'Card row', w: cw, layout: 'H', gap: gap, align: 'MIN',
      children: cards.slice(i, i + cols),
    }));
  }

  return Page({
    name: '1. Notes', path: '/notes', active: 'notes', title: 'Notes',
    top: { subtitle: '24 notes · 2 pinned', trailing: [Button('New note', { primary: true, icon: true })] },
    children: [
      // Filter rail — the mobile chip row, unchanged in function.
      Frame({
        name: 'Toolbar', w: cw, layout: 'H', gap: 8, align: 'CENTER',
        children: [
          Chip('All', { active: true }), Chip('Favourites'), Chip('Reminders'),
          Chip('Priority'), Chip('Archived'),
          Spacer(),
          Segments(['Grid', 'List'], 0),
          Button('Sort', { icon: true }),
        ],
      }),
    ].concat(rows),
    notes: [
      'Persistent left rail replaces the six-tab bottom bar; the active section is the only filled item.',
      'Global search lives in the top bar on web, not behind an icon as on mobile.',
      'Filter chips keep their mobile behaviour — single-select, "All" as the default.',
      'Three-column masonry. Card height varies with body length, so the grid is not fixed-row.',
      'Primary action promoted to the top bar; the mobile floating button has no web equivalent.',
    ],
  });
}

// ---------- 2. Habits --------------------------------------------------------

function HabitRow(w) {
  var weekCells = [];
  for (var d = 0; d < 7; d++) {
    weekCells.push(Rect({
      name: 'day', w: 22, h: 22, radius: 4,
      fill: d < 5 ? GREY_300 : GREY_100, stroke: GREY_300,
    }));
  }
  return Frame({
    name: 'Habit row', w: w, h: 56, layout: 'H', gap: 14, px: 14, align: 'CENTER',
    fill: WHITE, stroke: GREY_300, radius: R.card,
    children: [
      IconBox(28),
      Frame({
        name: 'Labels', layout: 'V', gap: 6,
        children: [Bar(120, 11, { fill: GREY_300 }), Bar(76, 8, { fill: GREY_200 })],
      }),
      Spacer(),
      Frame({ name: 'Week strip', layout: 'H', gap: 5, children: weekCells }),
      Gap(8, true),
      Bar(34, 11, { fill: GREY_300 }),
      Rect({ name: 'check', w: 26, h: 26, radius: 13, fill: GREY_200, stroke: GREY_300 }),
    ],
  });
}

function screenHabits() {
  var cw = contentWidth() - 56;
  var railW = 300;
  var mainW = cw - railW - 20;

  // Month heatmap — 7 columns, the shape the mobile app already uses.
  var cells = [];
  for (var i = 0; i < 35; i++) {
    cells.push(Rect({
      name: 'cell', w: 28, h: 28, radius: 5,
      fill: (i % 3 === 0 || i % 7 === 2) ? GREY_300 : GREY_100, stroke: GREY_300,
    }));
  }
  var heatRows = [];
  for (var r = 0; r < 5; r++) {
    heatRows.push(Frame({
      name: 'Heat row', layout: 'H', gap: 6, children: cells.slice(r * 7, r * 7 + 7),
    }));
  }

  var rows = [HabitRow(mainW), HabitRow(mainW), HabitRow(mainW), HabitRow(mainW), HabitRow(mainW)];

  return Page({
    name: '2. Habits', path: '/habits', active: 'habits', title: 'Habits',
    top: { subtitle: '4 of 6 done today', trailing: [Button('New habit', { primary: true, icon: true })] },
    children: [
      Frame({
        name: 'Body', w: cw, layout: 'H', gap: 20, align: 'MIN',
        children: [
          Frame({
            name: 'Main', w: mainW, layout: 'V', gap: 16,
            children: [
              // Summary strip — the mobile progress gauge, widened.
              Panel({
                name: 'Summary', w: mainW, layout: 'H', gap: 20, padding: 20, align: 'CENTER',
                children: [
                  Circle({ size: 64, fill: GREY_100, stroke: GREY_300, strokeWeight: 6 }),
                  Frame({
                    name: 'Copy', layout: 'V', gap: 8,
                    children: [Bar(180, 14, { fill: GREY_300 }), Bar(240, 9, { fill: GREY_200 })],
                  }),
                  Spacer(),
                  Segments(['Today', 'Analytics'], 0),
                ],
              }),
              Frame({
                name: 'List head', w: mainW, layout: 'H', align: 'CENTER',
                children: [
                  Text("Today's habits", { style: 'section' }),
                  Spacer(),
                  Text('Mon  Tue  Wed  Thu  Fri  Sat  Sun', { style: 'small', color: GREY_400 }),
                  Gap(70, true),
                ],
              }),
            ].concat(rows),
          }),
          Frame({
            name: 'Rail', w: railW, layout: 'V', gap: 16,
            children: [
              Panel({
                name: 'Heatmap', w: railW, layout: 'V', gap: 12, padding: 16, align: 'CENTER',
                children: [
                  PanelHead('September', railW - 32, [IconBox(14), IconBox(14)]),
                  Frame({ name: 'Heat', layout: 'V', gap: 6, children: heatRows }),
                ],
              }),
              Panel({
                name: 'Streaks', w: railW, layout: 'V', gap: 14, padding: 16,
                children: [
                  PanelHead('Streaks', railW - 32),
                  Frame({
                    name: 'Stats', w: railW - 32, layout: 'H', justify: 'SPACE_BETWEEN',
                    children: [0, 1, 2].map(function () {
                      return Frame({
                        name: 'Stat', layout: 'V', gap: 7, align: 'CENTER',
                        children: [Bar(38, 20, { fill: GREY_300 }), Bar(52, 8, { fill: GREY_200 })],
                      });
                    }),
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
    notes: [
      'Summary card spans the main column; the mobile ring keeps its meaning at a larger size.',
      'Each habit is one row, not a card — width allows name, streak and the week in a single scan.',
      'Seven-day strip is inline per row. On mobile this lives on a separate detail screen.',
      'Month heatmap moves to a secondary rail rather than a tab, so it is visible while logging.',
      'Today / Analytics remains a segmented control, matching the mobile toggle.',
    ],
  });
}

// ---------- 3. Calendar ------------------------------------------------------

function screenCalendar() {
  var cw = contentWidth() - 56;
  var railW = 300;
  var gridW = cw - railW - 20;
  var cellW = Math.floor(gridW / 7);
  var cellH = 92;

  var dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  var header = Frame({
    name: 'Day names', w: gridW, layout: 'H',
    children: dayNames.map(function (d) {
      return Frame({
        name: 'DN', w: cellW, h: 30, layout: 'H', justify: 'CENTER', align: 'CENTER',
        children: [Text(d, { style: 'small', weight: 600, color: GREY_400 })],
      });
    }),
  });

  var eventPattern = { 3: 1, 5: 2, 9: 1, 12: 3, 15: 1, 18: 2, 19: 3, 22: 1, 24: 2, 28: 1 };
  var weeks = [];
  for (var w = 0; w < 5; w++) {
    var row = [];
    for (var d = 0; d < 7; d++) {
      var index = w * 7 + d;
      var dayNum = index - 1;              // month opens mid-week
      var inMonth = dayNum >= 1 && dayNum <= 30;
      var isToday = dayNum === 19;
      var bars = [];
      var n = eventPattern[dayNum] || 0;
      for (var e = 0; e < Math.min(n, 3); e++) {
        bars.push(Rect({ name: 'event', w: cellW - 18, h: 9, radius: 3, fill: GREY_300 }));
      }
      row.push(Frame({
        name: 'Cell', w: cellW, h: cellH, layout: 'V', gap: 4, px: 8, pt: 7,
        fill: inMonth ? WHITE : GREY_50, stroke: GREY_300,
        children: [
          isToday
            ? Frame({ name: 'Today', w: 22, h: 22, radius: 11, layout: 'H',
                      justify: 'CENTER', align: 'CENTER', fill: INK,
                      children: [Text(String(dayNum), { size: 11, weight: 700, color: WHITE, line: 14 })] })
            : Text(inMonth ? String(dayNum) : '', {
                style: 'small', weight: 500, color: inMonth ? GREY_700 : GREY_300 }),
        ].concat(bars),
      }));
    }
    weeks.push(Frame({ name: 'Week', w: gridW, layout: 'H', children: row }));
  }

  var agendaItems = [0, 1, 2, 3].map(function () {
    return Frame({
      name: 'Agenda item', w: railW - 32, layout: 'H', gap: 10, align: 'MIN',
      children: [
        Bar(38, 9, { fill: GREY_300 }),
        Rect({ name: 'spine', w: 3, h: 34, radius: 2, fill: GREY_300 }),
        Frame({
          name: 'Detail', layout: 'V', gap: 6,
          children: [Bar(120, 10, { fill: GREY_300 }), Bar(86, 8, { fill: GREY_200 })],
        }),
      ],
    });
  });

  return Page({
    name: '3. Calendar', path: '/calendar', active: 'calendar', title: 'Calendar',
    top: { subtitle: 'September 2026', trailing: [Button('New event', { primary: true, icon: true })] },
    children: [
      Frame({
        name: 'Toolbar', w: cw, layout: 'H', gap: 12, align: 'CENTER',
        children: [
          Segments(['Month', 'Week', 'Day', 'Agenda'], 0),
          Gap(8, true),
          IconBox(28), Text('September 2026', { style: 'section' }), IconBox(28),
          Button('Today'),
          Spacer(),
          Chip('Work', { active: true }), Chip('Personal'), Chip('Urgent'),
        ],
      }),
      Frame({
        name: 'Body', w: cw, layout: 'H', gap: 20, align: 'MIN',
        children: [
          Frame({
            name: 'Grid', w: gridW, layout: 'V', radius: R.card, clip: true,
            stroke: GREY_300, children: [header].concat(weeks),
          }),
          Panel({
            name: 'Day detail', w: railW, layout: 'V', gap: 14, padding: 16,
            children: [
              PanelHead('Sat 19 Sep', railW - 32, [IconBox(14)]),
              Text('4 events', { style: 'small', color: GREY_400 }),
              Frame({ name: 'Divider', w: railW - 32, h: 1, fill: GREY_200 }),
            ].concat(agendaItems),
          }),
        ],
      }),
    ],
    notes: [
      'Four view modes stay a segmented control; month is the web default because the grid fits.',
      'Month navigation is explicit on web — arrows plus a Today reset, rather than mobile swipe.',
      'Category filters are chips, multi-select, sitting beside the view controls.',
      'Each cell shows up to three event bars; overflow would read "+2 more" at higher fidelity.',
      'Selecting a day fills the right rail instead of opening the mobile bottom sheet.',
    ],
  });
}

// ---------- 4. Calculator ----------------------------------------------------

function screenCalculator() {
  var cw = contentWidth() - 56;
  var padW = 420;
  var railW = 300;

  var keys = [
    ['C', 'CE', '←', '÷'],
    ['7', '8', '9', '×'],
    ['4', '5', '6', '−'],
    ['1', '2', '3', '+'],
    ['±', '0', '.', '='],
  ];
  var keyW = Math.floor((padW - 32 - 30) / 4);
  var keyRows = keys.map(function (row) {
    return Frame({
      name: 'Key row', layout: 'H', gap: 10,
      children: row.map(function (k) {
        var strong = k === '=';
        return Frame({
          name: 'Key/' + k, w: keyW, h: 52, radius: R.control, layout: 'H',
          justify: 'CENTER', align: 'CENTER',
          fill: strong ? INK : WHITE, stroke: strong ? undefined : GREY_300,
          children: [Text(k, { size: 16, weight: 600, color: strong ? WHITE : GREY_700 })],
        });
      }),
    });
  });

  var historyRows = [0, 1, 2, 3, 4, 5].map(function () {
    return Frame({
      name: 'History row', w: railW - 32, layout: 'V', gap: 6, py: 8,
      strokeBottom: GREY_200,
      children: [
        Frame({ name: 'Expr', w: railW - 32, layout: 'H',
                children: [Spacer(), Bar(108, 8, { fill: GREY_200 })] }),
        Frame({ name: 'Result', w: railW - 32, layout: 'H',
                children: [Spacer(), Bar(64, 12, { fill: GREY_300 })] }),
      ],
    });
  });

  return Page({
    name: '4. Calculator', path: '/calculator', active: 'calculator', title: 'Calculator',
    top: { search: false, trailing: [Segments(['Basic', 'Scientific'], 0), Button('Clear history')] },
    children: [
      Frame({
        name: 'Body', w: cw, layout: 'H', gap: 20, justify: 'CENTER', align: 'MIN',
        children: [
          Frame({
            name: 'Pad column', w: padW, layout: 'V', gap: 16,
            children: [
              // Display: expression above, result below, right-aligned — the
              // arrangement the mobile app settled on.
              Panel({
                name: 'Display', w: padW, layout: 'V', gap: 12, padding: 16, align: 'MAX',
                children: [
                  Frame({ name: 'Flags', w: padW - 32, layout: 'H', gap: 6, align: 'CENTER',
                          children: [
                            Frame({ name: 'Mem', h: 18, radius: 4, px: 7, layout: 'H', align: 'CENTER',
                                    fill: GREY_200,
                                    children: [Text('M', { size: 10, weight: 700, color: GREY_700, line: 13 })] }),
                            Spacer(),
                          ] }),
                  Bar(180, 10, { fill: GREY_200 }),
                  Bar(240, 30, { fill: GREY_300 }),
                ],
              }),
              Panel({
                name: 'Keypad', w: padW, layout: 'V', gap: 10, padding: 16,
                children: keyRows,
              }),
            ],
          }),
          Panel({
            name: 'History', w: railW, layout: 'V', gap: 4, padding: 16,
            children: [
              PanelHead('History', railW - 32, [IconBox(14)]),
              Gap(6),
            ].concat(historyRows),
          }),
        ],
      }),
    ],
    notes: [
      'Pad is centred and fixed-width — a calculator gains nothing from filling a 1440px viewport.',
      'Basic / Scientific moves to the top bar; scientific adds a fifth column rather than a drawer.',
      'Display keeps the mobile rule: expression retained above, result below, both right-aligned.',
      'Equals is the only filled key, carrying the same emphasis the app gives it.',
      'History is always visible on web instead of a bottom sheet; rows stay click-to-reuse.',
    ],
  });
}

// ---------- 5. Life ----------------------------------------------------------

function screenLife() {
  var cw = contentWidth() - 56;
  var tileW = Math.floor((cw - 16 * 3) / 4);

  var tiles = [0, 1, 2, 3, 4, 5, 6, 7].map(function () {
    return Panel({
      name: 'Metric tile', w: tileW, layout: 'V', gap: 10, padding: 16,
      children: [
        Frame({
          name: 'Tile head', w: tileW - 32, layout: 'H', align: 'CENTER',
          children: [Bar(64, 8, { fill: GREY_200 }), Spacer(), IconBox(14)],
        }),
        Bar(Math.round(tileW * 0.52), 22, { fill: GREY_300 }),
      ],
    });
  });

  var tileRows = [];
  for (var i = 0; i < tiles.length; i += 4) {
    tileRows.push(Frame({ name: 'Tile row', w: cw, layout: 'H', gap: 16, children: tiles.slice(i, i + 4) }));
  }

  return Page({
    name: '5. Life', path: '/life', active: 'life', title: 'Life Journey',
    top: { search: false, trailing: [Button('Adjust expectancy', { icon: true }), Button('Reset')] },
    children: [
      Panel({
        name: 'Elapsed', w: cw, layout: 'V', gap: 18, padding: 24, align: 'CENTER',
        children: [
          Frame({
            name: 'Head', layout: 'H', gap: 10, align: 'CENTER',
            children: [
              Text('TIME ELAPSED SINCE BIRTH', { style: 'small', weight: 600, tracking: 1, color: GREY_400 }),
              Frame({ name: 'Live', h: 20, radius: R.pill, px: 8, layout: 'H', gap: 5, align: 'CENTER',
                      stroke: GREY_300,
                      children: [Circle({ size: 6, fill: GREY_500 }),
                                 Text('LIVE', { size: 10, weight: 700, color: GREY_500, line: 13 })] }),
            ],
          }),
          // Three big number slots — the hero figure of the page.
          Frame({
            name: 'Big numbers', layout: 'H', gap: 28, align: 'CENTER',
            children: [0, 1, 2].map(function () {
              return Frame({
                name: 'Unit', layout: 'V', gap: 8, align: 'CENTER',
                children: [Bar(96, 40, { fill: GREY_300 }), Bar(48, 9, { fill: GREY_200 })],
              });
            }),
          }),
          Bar(180, 8, { fill: GREY_200 }),
        ],
      }),
      Frame({
        name: 'Meters', w: cw, layout: 'H', gap: 16, align: 'MIN',
        children: [
          Panel({
            name: 'Progress', w: Math.floor((cw - 16) * 0.62), layout: 'V', gap: 14, padding: 20,
            children: [
              Frame({
                name: 'Head', w: Math.floor((cw - 16) * 0.62) - 40, layout: 'H', align: 'CENTER',
                children: [Text('Life progress', { style: 'section' }), Spacer(), Bar(56, 18, { fill: GREY_300 })],
              }),
              // Track with a filled portion — proportion is the whole point.
              Frame({
                name: 'Track', w: Math.floor((cw - 16) * 0.62) - 40, h: 14, radius: R.pill,
                layout: 'H', fill: GREY_100, stroke: GREY_300, clip: true,
                children: [Rect({ name: 'Fill', w: Math.round((Math.floor((cw - 16) * 0.62) - 40) * 0.38), h: 14, radius: R.pill, fill: GREY_500 })],
              }),
              Bar(220, 8, { fill: GREY_200 }),
            ],
          }),
          Panel({
            name: 'Remaining', w: Math.floor((cw - 16) * 0.38), layout: 'V', gap: 12, padding: 20, align: 'CENTER',
            children: [
              Text('TIME REMAINING', { style: 'small', weight: 600, tracking: 1, color: GREY_400 }),
              Bar(190, 30, { fill: GREY_300 }),
              Bar(120, 8, { fill: GREY_200 }),
            ],
          }),
        ],
      }),
      Text('Life in numbers', { style: 'section' }),
    ].concat(tileRows),
    notes: [
      'The elapsed figure is the hero — full content width, largest type on the page.',
      'Live ticker keeps the mobile badge so it is clear the number updates in place.',
      'Progress and remaining sit side by side; a 62/38 split keeps the bar long enough to read.',
      'Metric tiles go four across instead of two; the extra columns are what web width buys.',
      'Date of birth and expectancy are top-bar actions, not settings buried a screen away.',
    ],
  });
}

// ---------- 6. Settings ------------------------------------------------------

function SettingRow(w, o) {
  o = o || {};
  return Frame({
    name: 'Setting row', w: w, layout: 'H', gap: 16, align: 'CENTER', py: 12,
    strokeBottom: o.last ? undefined : GREY_200,
    children: [
      Frame({
        name: 'Labels', layout: 'V', gap: 6,
        children: [Bar(o.labelW || 140, 11, { fill: GREY_300 }), Bar(o.subW || 210, 8, { fill: GREY_200 })],
      }),
      Spacer(),
      o.control || Toggle(o.on !== false),
    ],
  });
}

function screenSettings() {
  var cw = contentWidth() - 56;
  var navW = 200;
  var mainW = cw - navW - 24;

  var sections = ['Appearance', 'Notifications', 'Data', 'Life tracker', 'Calculator', 'About'];
  var subNav = Frame({
    name: 'Settings nav', w: navW, layout: 'V', gap: 2,
    children: sections.map(function (s, i) {
      var on = i === 0;
      return Frame({
        name: 'SubNav/' + s, w: navW, h: 36, radius: R.control, layout: 'H', px: 12, align: 'CENTER',
        fill: on ? GREY_200 : undefined,
        children: [Text(s, { style: 'body', weight: on ? 600 : 400, color: on ? INK : GREY_700 })],
      });
    }),
  });

  var themeCards = ['Light', 'Dark', 'System'].map(function (label, i) {
    var cardW = Math.floor((mainW - 32 - 24) / 3);
    return Frame({
      name: 'Theme/' + label, w: cardW, layout: 'V', gap: 10, padding: 12, radius: R.card,
      align: 'CENTER', fill: WHITE, stroke: i === 0 ? INK : GREY_300, strokeWeight: i === 0 ? 2 : 1,
      children: [
        // Miniature of the page itself — rail plus content.
        Frame({
          name: 'Preview', w: cardW - 24, h: 68, radius: 5, layout: 'H', clip: true,
          fill: i === 1 ? GREY_700 : GREY_50, stroke: GREY_300,
          children: [
            Rect({ name: 'mini-rail', w: 18, h: 68, fill: i === 1 ? INK : GREY_200 }),
            Frame({
              name: 'mini-body', layout: 'V', gap: 5, px: 7, pt: 8,
              children: [
                Rect({ name: 'b', w: cardW - 56, h: 8, radius: 2, fill: i === 1 ? GREY_500 : GREY_300 }),
                Rect({ name: 'b', w: cardW - 62, h: 6, radius: 2, fill: i === 1 ? GREY_700 : GREY_200 }),
                Rect({ name: 'b', w: cardW - 70, h: 6, radius: 2, fill: i === 1 ? GREY_700 : GREY_200 }),
              ],
            }),
          ],
        }),
        Text(label, { style: 'small', weight: i === 0 ? 600 : 500, color: i === 0 ? INK : GREY_500 }),
      ],
    });
  });

  var swatches = [];
  for (var s = 0; s < 8; s++) {
    swatches.push(Circle({ size: 28, fill: s === 0 ? GREY_500 : GREY_200, stroke: s === 0 ? INK : GREY_300, strokeWeight: s === 0 ? 2 : 1 }));
  }

  return Page({
    name: '6. Settings', path: '/settings', active: 'settings', title: 'Settings',
    top: { search: false, trailing: [Button('Reset all')] },
    children: [
      Frame({
        name: 'Body', w: cw, layout: 'H', gap: 24, align: 'MIN',
        children: [
          subNav,
          Frame({
            name: 'Main', w: mainW, layout: 'V', gap: 16,
            children: [
              Panel({
                name: 'Appearance', w: mainW, layout: 'V', gap: 16, padding: 16,
                children: [
                  PanelHead('Appearance', mainW - 32),
                  Frame({ name: 'Themes', w: mainW - 32, layout: 'H', gap: 12, children: themeCards }),
                  Text('Accent colour', { style: 'small', weight: 600, color: GREY_700 }),
                  Frame({ name: 'Swatches', w: mainW - 32, layout: 'H', gap: 10, children: swatches }),
                  SettingRow(mainW - 32, { on: false, last: true }),
                ],
              }),
              Panel({
                name: 'Notifications', w: mainW, layout: 'V', gap: 4, padding: 16,
                children: [
                  PanelHead('Notifications', mainW - 32),
                  Gap(6),
                  SettingRow(mainW - 32, { on: true }),
                  SettingRow(mainW - 32, { on: true }),
                  SettingRow(mainW - 32, { on: false, last: true }),
                ],
              }),
              Panel({
                name: 'Data', w: mainW, layout: 'V', gap: 4, padding: 16,
                children: [
                  PanelHead('Data', mainW - 32),
                  Gap(6),
                  SettingRow(mainW - 32, { control: Button('Export') }),
                  SettingRow(mainW - 32, { control: Button('Import') }),
                  SettingRow(mainW - 32, { control: Button('Delete everything'), last: true }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
    notes: [
      'Settings splits into its own sub-navigation — six mobile sections are too long as one web column.',
      'Theme cards preview the page itself, rail included, rather than a phone outline.',
      'Accent swatches stay greyscale here on purpose: the palette is a later decision.',
      'Toggle rows keep label above description, with the control right-aligned on the row.',
      'Destructive actions are buttons, not toggles, and sit last in their section.',
    ],
  });
}
