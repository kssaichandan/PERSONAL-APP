// =============================================================================
// Calendar — lib/features/calendar.dart
// =============================================================================

var SAMPLE_EVENTS = [
  { title: 'Design review',        time: '09:30', dur: '45m', cat: 'Work',     notes: 'Bring the sync spec and the migration timeline.' },
  { title: 'Dentist',              time: '11:15', dur: '30m', cat: 'Personal', notes: 'Bramley Road surgery — arrive 10 minutes early.' },
  { title: 'Lunch with Priya',     time: '13:00', dur: '1h',  cat: 'Personal', notes: '' },
  { title: 'Submit tax return',    time: '16:00', dur: '',    cat: 'Urgent',   notes: 'Deadline is today. Everything is in the shared folder.' },
  { title: 'Team retro',           time: '17:30', dur: '1h',  cat: 'Work',     notes: 'Recurring weekly' },
];

function catColor(cat) {
  return categoryColor(cat, IS_DARK) || S.primary;
}
function catIcon(cat) {
  return cat === 'Work' ? 'work' : cat === 'Personal' ? 'person' : cat === 'Urgent' ? 'warning' : 'article';
}

// _ViewSegmentTab — 17dp radius pill, primary when selected.
function CalendarViewTabs(active) {
  var tabs = [
    { label: 'Month', icon: 'calendar' },
    { label: 'Week', icon: 'date_range' },
    { label: 'Day', icon: 'today' },
    { label: 'Agenda', icon: 'view_list' },
  ];
  return Frame({
    name: 'ViewTabs', w: DEVICE.w - 32, h: 42, radius: 17, layout: 'H', padding: 3,
    fill: S.surfaceContainerHighest, fillOpacity: 0.5,
    children: tabs.map(function (t) {
      var on = t.label === active;
      return GROW(Frame({
        name: 'Tab/' + t.label, h: 36, radius: 17, layout: 'H', gap: 4,
        justify: 'CENTER', align: 'CENTER',
        fill: on ? S.primary : undefined,
        effects: on ? [shadow(S.primary, 0.3, 6, 2)] : [],
        children: [
          Icon(t.icon, 15, on ? S.onPrimary : S.onSurfaceVariant),
          Text(t.label, { size: 12, weight: 700, line: 16, color: on ? S.onPrimary : S.onSurfaceVariant }),
        ],
      }));
    }),
  });
}

function MonthHeader(label) {
  return Frame({
    name: 'MonthHeader', w: DEVICE.w, h: 52, layout: 'H', px: 8, align: 'CENTER',
    children: [
      Frame({ name: 'Prev', w: 44, h: 44, layout: 'H', justify: 'CENTER', align: 'CENTER',
              children: [Icon('chevron_left', 22, S.onSurfaceVariant)] }),
      GROW(Frame({ name: 'Label', h: 44, layout: 'H', justify: 'CENTER', align: 'CENTER',
                   children: [Text(label, { style: 'titleLarge', weight: 700, tracking: -0.2, color: S.onSurface })] })),
      Frame({ name: 'Today', h: 34, radius: 17, px: 12, layout: 'H', justify: 'CENTER', align: 'CENTER',
              fill: S.primaryContainer,
              children: [Text('Today', { size: 12, weight: 700, color: S.onPrimaryContainer })] }),
      Frame({ name: 'Next', w: 44, h: 44, layout: 'H', justify: 'CENTER', align: 'CENTER',
              children: [Icon('chevron_right', 22, S.onSurfaceVariant)] }),
    ],
  });
}

function DayNamesHeader() {
  var names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  var cell = DEVICE.w / 7;
  return Frame({
    name: 'DayNames', w: DEVICE.w, h: 28, layout: 'H',
    children: names.map(function (n) {
      return Frame({ name: 'DN', w: cell, h: 28, layout: 'H', justify: 'CENTER', align: 'CENTER',
                     children: [Text(n, { style: 'labelSmall', weight: 700, color: S.onSurfaceVariant })] });
    }),
  });
}

// _MonthGrid — square-ish cells, a filled primary circle on today, a 2dp
// primary outline on the selection, and up to three category dots beneath.
function MonthGrid(opts) {
  var cell = DEVICE.w / 7;
  var rowH = cell;
  var daysInMonth = 30, startWeekday = 2, prevTail = 31;
  var today = 19, selected = 22;
  var eventDays = { 3: ['Work'], 7: ['Personal'], 12: ['Work', 'Urgent'], 15: ['Work'],
                    19: ['Work', 'Personal', 'Urgent'], 22: ['Personal'], 24: ['Work'], 28: ['Urgent'] };

  var cells = [];
  for (var i = startWeekday - 1; i >= 1; i--) {
    cells.push({ day: prevTail - i + 1, out: true });
  }
  for (var d = 1; d <= daysInMonth; d++) cells.push({ day: d, out: false });
  while (cells.length % 7 !== 0) cells.push({ day: cells.length % 7, out: true });

  var rows = [];
  for (var r = 0; r < cells.length / 7; r++) {
    rows.push(Frame({
      name: 'Week ' + (r + 1), w: DEVICE.w, h: rowH, layout: 'H',
      children: cells.slice(r * 7, r * 7 + 7).map(function (c) {
        var isToday = !c.out && c.day === today;
        var isSel = !c.out && c.day === selected;
        var dots = (!c.out && eventDays[c.day]) || [];
        var circle = Frame({
          name: 'DayCircle', w: 32, h: 32, radius: 16, layout: 'H', justify: 'CENTER', align: 'CENTER',
          fill: isToday ? S.primary : (isSel ? S.primaryContainer : undefined),
          effects: isToday ? [shadow(S.primary, 0.38, 6, 0, 1)] : [],
          children: [Text(String(c.day), {
            size: 14, weight: (isToday || isSel) ? 700 : 500, line: 18,
            color: isToday ? S.onPrimary : (c.out ? S.onSurfaceVariant : S.onSurface),
            opacity: c.out ? 0.5 : 1,
          })],
        });
        return Frame({
          name: 'Cell', w: cell, h: rowH, layout: 'V', gap: 2, justify: 'CENTER', align: 'CENTER',
          radius: 16,
          stroke: isSel ? S.primary : undefined, strokeWeight: 2,
          children: [
            circle,
            dots.length ? Frame({
              name: 'Dots', w: 40, h: 5, layout: 'H', gap: 3, justify: 'CENTER', align: 'CENTER',
              children: dots.slice(0, 3).map(function (k) {
                return Frame({ name: 'Dot', w: 5, h: 5, radius: 2.5, fill: catColor(k) });
              }),
            }) : Frame({ name: 'DotsEmpty', w: 40, h: 5 }),
          ],
        });
      }),
    }));
  }
  return Frame({ name: 'MonthGrid', w: DEVICE.w, layout: 'V', children: rows });
}

function AgendaEventCard(ev, width) {
  return Card({
    name: 'Event/' + ev.title, w: width, layout: 'H', gap: 12, padding: 14, align: 'CENTER',
    children: [
      Frame({ name: 'CatAvatar', w: 40, h: 40, radius: 20, layout: 'H', justify: 'CENTER', align: 'CENTER',
              fill: catColor(ev.cat), fillOpacity: 0.15,
              children: [Icon(catIcon(ev.cat), 20, catColor(ev.cat))] }),
      GROW(Frame({
        name: 'Labels', layout: 'V', gap: 3,
        children: [
          Text(ev.title, { style: 'bodyLarge', weight: 600, tracking: 0, color: S.onSurface }),
          Frame({
            name: 'Meta', layout: 'H', gap: 6, align: 'CENTER',
            children: [
              Icon('clock', 13, S.onSurfaceVariant),
              Text(ev.time + (ev.dur ? ' · ' + ev.dur : ''), { style: 'labelSmall', color: S.onSurfaceVariant }),
              Chip(ev.cat, { h: 20, px: 8, radius: 6, fill: catColor(ev.cat), fillOpacity: 0.15,
                             color: catColor(ev.cat), weight: 700 }),
            ],
          }),
        ],
      })),
      Icon('more_vert', 20, S.onSurfaceVariant),
    ],
  });
}

function buildCalendarMonth() {
  var w = DEVICE.w - 32;
  return Screen({
    name: 'Calendar / Month', navIndex: 2,
    appBar: AppBar('Calendar', { actions: ['search', 'tune'] }),
    children: [
      Frame({ name: 'TabsPad', w: DEVICE.w, px: 16, pt: 8, pb: 4, layout: 'V',
              children: [CalendarViewTabs('Month')] }),
      MonthHeader('September 2026'),
      DayNamesHeader(),
      MonthGrid(),
      Frame({ name: 'Divider', w: DEVICE.w, h: 1, fill: S.outlineVariant, fillOpacity: oa() }),
      Frame({
        name: 'SelectedDay', w: DEVICE.w, layout: 'V', gap: 10, px: 16, pt: 12, clip: true,
        children: [
          Frame({
            name: 'DayLabel', w: w, layout: 'H', align: 'CENTER',
            children: [
              Text('Tuesday, 22 September', { style: 'titleSmall', weight: 700, color: S.primary }),
              Spacer(),
              Text('1 event', { style: 'labelSmall', color: S.onSurfaceVariant }),
            ],
          }),
          AgendaEventCard(SAMPLE_EVENTS[1], w),
        ],
      }),
    ],
    fab: Fab('add', 'New Event'),
  });
}

function buildCalendarWeek() {
  var w = DEVICE.w - 32;
  var cell = DEVICE.w / 7;
  var names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  var nums = [16, 17, 18, 19, 20, 21, 22];

  return Screen({
    name: 'Calendar / Week', navIndex: 2,
    appBar: AppBar('Calendar', { actions: ['search', 'tune'] }),
    children: [
      Frame({ name: 'TabsPad', w: DEVICE.w, px: 16, pt: 8, pb: 4, layout: 'V',
              children: [CalendarViewTabs('Week')] }),
      MonthHeader('16 – 22 September'),
      Frame({
        name: 'WeekStrip', w: DEVICE.w, h: 76, layout: 'H', pb: 8,
        children: names.map(function (n, i) {
          var isToday = nums[i] === 19;
          return Frame({
            name: 'WD', w: cell, layout: 'V', gap: 4, justify: 'CENTER', align: 'CENTER',
            children: [
              Text(n, { style: 'labelSmall', weight: 700, color: S.onSurfaceVariant }),
              Frame({
                name: 'Num', w: 36, h: 36, radius: 18, layout: 'H', justify: 'CENTER', align: 'CENTER',
                fill: isToday ? S.primary : undefined,
                children: [Text(String(nums[i]), {
                  size: 15, weight: isToday ? 700 : 500, color: isToday ? S.onPrimary : S.onSurface })],
              }),
            ],
          });
        }),
      }),
      Frame({ name: 'Divider', w: DEVICE.w, h: 1, fill: S.outlineVariant, fillOpacity: oa() }),
      Frame({
        name: 'WeekEvents', w: DEVICE.w, layout: 'V', gap: 10, px: 16, pt: 12, clip: true,
        children: [
          Text('Friday, 19 September', { style: 'titleSmall', weight: 700, color: S.primary }),
        ].concat(SAMPLE_EVENTS.slice(0, 4).map(function (e) { return AgendaEventCard(e, w); })),
      }),
    ],
    fab: Fab('add', 'New Event'),
  });
}

// _DayViewContent — an hour rail with events blocked against it.
function buildCalendarDay() {
  var hours = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17];
  var rowH = 56;
  var railW = 56;
  var trackW = DEVICE.w - railW - 16;

  var rail = Frame({
    name: 'HourRail', w: DEVICE.w, layout: 'V', gap: 0,
    children: hours.map(function (h) {
      return Frame({
        name: 'Hour/' + h, w: DEVICE.w, h: rowH, layout: 'H', gap: 0,
        children: [
          Frame({ name: 'HourLabel', w: railW, h: rowH, layout: 'H', justify: 'CENTER', pt: 2,
                  children: [Text((h < 10 ? '0' : '') + h + ':00',
                                  { style: 'labelSmall', color: S.onSurfaceVariant })] }),
          Frame({ name: 'Track', w: trackW, h: rowH, strokeTop: S.outlineVariant, strokeOpacity: oa() }),
        ],
      });
    }),
  });

  // Events are absolutely placed over the rail, as the app draws them.
  var placed = [
    { ev: SAMPLE_EVENTS[0], top: 1.5 * rowH, h: 42 },
    { ev: SAMPLE_EVENTS[1], top: 3.25 * rowH, h: 30 },
    { ev: SAMPLE_EVENTS[2], top: 5 * rowH, h: 56 },
    { ev: SAMPLE_EVENTS[3], top: 8 * rowH, h: 42 },
  ];
  placed.forEach(function (p) {
    // A short event still has to hold its two lines of text, so the block has a
    // floor the way the app's own day view does.
    var blockH = Math.max(p.h, 42);
    var block = Frame({
      name: 'Block/' + p.ev.title, w: trackW - 12, h: blockH, radius: 12, layout: 'V', gap: 1,
      pl: 12, pr: 10, py: 6, fill: catColor(p.ev.cat), fillOpacity: 0.16,
      children: [
        Text(p.ev.title, { size: 12, weight: 700, line: 15, color: catColor(p.ev.cat),
                           w: trackW - 34, maxLines: 1 }),
        Text(p.ev.time + (p.ev.dur ? ' · ' + p.ev.dur : ''),
             { size: 10, weight: 500, line: 13, color: S.onSurfaceVariant,
               w: trackW - 34, maxLines: 1 }),
      ],
    });
    // A 3dp category spine down the leading edge, floated over the layout so it
    // does not take a slot in the block's vertical stack.
    var spine = Rect({ name: 'Spine', w: 3, h: blockH, radius: 2, fill: catColor(p.ev.cat) });
    block.appendChild(spine);
    spine.layoutPositioning = 'ABSOLUTE';
    spine.x = 0; spine.y = 0;
    rail.appendChild(block);
    block.layoutPositioning = 'ABSOLUTE';
    block.x = railW + 6;
    block.y = p.top;
  });

  return Screen({
    name: 'Calendar / Day', navIndex: 2,
    appBar: AppBar('Calendar', { actions: ['search', 'tune'] }),
    children: [
      Frame({ name: 'TabsPad', w: DEVICE.w, px: 16, pt: 8, pb: 4, layout: 'V',
              children: [CalendarViewTabs('Day')] }),
      MonthHeader('Friday, 19 September'),
      Frame({ name: 'Divider', w: DEVICE.w, h: 1, fill: S.outlineVariant, fillOpacity: oa() }),
      rail,
    ],
    fab: Fab('add', 'New Event'),
  });
}

// _AgendaTimelineList — a node-and-connector rail down the leading edge.
function buildCalendarAgenda() {
  var w = DEVICE.w - 32;
  var groups = [
    { label: 'Today · Friday, 19 September', events: SAMPLE_EVENTS.slice(0, 3) },
    { label: 'Tomorrow · Saturday, 20 September', events: SAMPLE_EVENTS.slice(3, 5) },
  ];

  var sections = [];
  groups.forEach(function (g) {
    sections.push(Text(g.label, { style: 'titleSmall', weight: 700, color: S.primary, w: w }));
    g.events.forEach(function (ev, i) {
      var isLast = i === g.events.length - 1;
      var node = Frame({
        name: 'TimelineNode', w: 28, layout: 'V', gap: 0, align: 'CENTER',
        children: [
          Frame({ name: 'Node', w: 14, h: 14, radius: 7, fill: catColor(ev.cat),
                  stroke: S.surface, strokeWeight: 3 }),
          isLast ? null : Frame({ name: 'Connector', w: 2, h: 62, fill: S.outlineVariant, fillOpacity: 0.6 }),
        ].filter(Boolean),
      });
      sections.push(Frame({
        name: 'TimelineRow', w: w, layout: 'H', gap: 8, align: 'MIN',
        children: [node, GROW(AgendaEventCard(ev, w - 36))],
      }));
    });
  });

  return Screen({
    name: 'Calendar / Agenda', navIndex: 2,
    appBar: AppBar('Calendar', { actions: ['search', 'tune'] }),
    children: [
      Frame({ name: 'TabsPad', w: DEVICE.w, px: 16, pt: 8, pb: 4, layout: 'V',
              children: [CalendarViewTabs('Agenda')] }),
      Frame({
        name: 'AgendaList', w: DEVICE.w, layout: 'V', gap: 10, px: 16, pt: 8, clip: true,
        children: sections,
      }),
    ],
    fab: Fab('add', 'New Event'),
  });
}

function buildCalendarAgendaEmpty() {
  return Screen({
    name: 'Calendar / Agenda empty', navIndex: 2,
    appBar: AppBar('Calendar', { actions: ['search', 'tune'] }),
    children: [
      Frame({ name: 'TabsPad', w: DEVICE.w, px: 16, pt: 8, pb: 4, layout: 'V',
              children: [CalendarViewTabs('Agenda')] }),
      GROW(Frame({
        name: 'EmptyWrap', w: DEVICE.w, layout: 'V', justify: 'CENTER', align: 'CENTER', px: 32,
        children: [
          Frame({
            name: 'EmptyState', layout: 'V', gap: 0, align: 'CENTER', w: DEVICE.w - 64,
            children: [
              Frame({ name: 'IconHalo', padding: 20, radius: 999, layout: 'H',
                      fill: S.primaryContainer, fillOpacity: 0.5,
                      children: [Icon('date_range', 48, S.primary)] }),
              Gap(16),
              Text('Nothing scheduled', { style: 'titleMedium', weight: 700, tracking: 0, color: S.onSurface }),
              Gap(6),
              Text('Your next two weeks are clear. Add an event and it will show up here.', {
                style: 'bodyMedium', tracking: 0, color: S.onSurfaceVariant, align: 'CENTER', w: DEVICE.w - 64,
              }),
              Gap(20),
              FilledButton('Add Event', { icon: 'add' }),
            ],
          }),
        ],
      })),
    ],
    fab: Fab('add', 'New Event'),
  });
}

function buildEventEditorSheet() {
  var w = DEVICE.w - 32;
  var cats = ['General', 'Work', 'Personal', 'Urgent'];
  var recur = ['None', 'Daily', 'Weekly', 'Monthly'];

  return SheetScreen({
    name: 'Calendar / Event editor sheet',
    children: [
      Frame({
        name: 'SheetHead', w: DEVICE.w, px: 20, pt: 4, pb: 14, layout: 'H', align: 'CENTER',
        children: [
          Text('New event', { style: 'titleLarge', weight: 700, tracking: -0.2, color: S.onSurface }),
          Spacer(),
          Icon('close', 22, S.onSurfaceVariant),
        ],
      }),
      Frame({
        name: 'SheetBody', w: DEVICE.w, layout: 'V', gap: 14, px: 16,
        children: [
          TextField({ w: w, label: 'Title', value: 'Design review', focused: true }),
          Frame({
            name: 'DateTimeRow', w: w, layout: 'H', gap: 12,
            children: [
              GROW(Frame({
                name: 'DatePick', layout: 'H', gap: 10, px: 16, py: 14, radius: RADIUS.input, align: 'CENTER',
                fill: S.surfaceContainerHighest, fillOpacity: 0.4,
                children: [
                  Icon('calendar', 20, S.primary),
                  Text('19 Sep 2026', { style: 'bodyLarge', tracking: 0, color: S.onSurface }),
                ],
              })),
              GROW(Frame({
                name: 'TimePick', layout: 'H', gap: 10, px: 16, py: 14, radius: RADIUS.input, align: 'CENTER',
                fill: S.surfaceContainerHighest, fillOpacity: 0.4,
                children: [
                  Icon('clock', 20, S.primary),
                  Text('09:30', { style: 'bodyLarge', tracking: 0, color: S.onSurface }),
                ],
              })),
            ],
          }),
          Frame({
            name: 'CategoryRow', layout: 'V', gap: 8, w: w,
            children: [
              Text('Category', { style: 'labelLarge', weight: 700, color: S.onSurfaceVariant }),
              Frame({
                name: 'Cats', layout: 'H', gap: 8, wrap: true, w: w,
                children: cats.map(function (c) {
                  var on = c === 'Work';
                  var col = catColor(c);
                  return Chip(c, {
                    icon: catIcon(c), h: 38, px: 12,
                    fill: on ? col : S.surfaceContainerHighest, fillOpacity: on ? 0.18 : 0.5,
                    color: on ? col : S.onSurfaceVariant, weight: on ? 700 : 500,
                    stroke: on ? col : undefined,
                  });
                }),
              }),
            ],
          }),
          Frame({
            name: 'RecurRow', layout: 'V', gap: 8, w: w,
            children: [
              Text('Repeats', { style: 'labelLarge', weight: 700, color: S.onSurfaceVariant }),
              Frame({
                name: 'Recur', layout: 'H', gap: 8, wrap: true, w: w,
                children: recur.map(function (r) {
                  return Chip(r, { selected: r === 'Weekly', h: 36, px: 14, weight: r === 'Weekly' ? 700 : 500 });
                }),
              }),
            ],
          }),
          TextField({ w: w, label: 'Notes', value: 'Bring the sync spec and the migration timeline.' }),
          Frame({
            name: 'Actions', w: w, layout: 'H', gap: 12, justify: 'MAX', align: 'CENTER', pt: 4,
            children: [TextButton('Cancel'), FilledButton('Save event', { px: 28 })],
          }),
        ],
      }),
    ],
  });
}

function buildDayDetailSheet() {
  var w = DEVICE.w - 32;
  return SheetScreen({
    name: 'Calendar / Day detail sheet',
    children: [
      Frame({
        name: 'SheetHead', w: DEVICE.w, px: 20, pt: 4, pb: 12, layout: 'V', gap: 2,
        children: [
          Text('Friday, 19 September', { style: 'titleLarge', weight: 700, tracking: -0.2, color: S.onSurface }),
          Text('4 events · 3 habits due', { style: 'bodySmall', color: S.onSurfaceVariant }),
        ],
      }),
      Frame({ name: 'Divider', w: DEVICE.w, h: 1, fill: S.outlineVariant, fillOpacity: oa() }),
      Frame({
        name: 'DayEvents', w: DEVICE.w, layout: 'V', gap: 10, px: 16, pt: 12,
        children: SAMPLE_EVENTS.slice(0, 4).map(function (e) { return AgendaEventCard(e, w); }),
      }),
      Frame({
        name: 'DayHabits', w: DEVICE.w, layout: 'V', gap: 8, px: 16, pt: 16,
        children: [
          Text('Habits', { style: 'titleSmall', weight: 700, color: S.onSurfaceVariant }),
        ].concat(SAMPLE_HABITS.slice(0, 3).map(function (h) {
          return Frame({
            name: 'DayHabit/' + h.name, w: w, layout: 'H', gap: 12, align: 'CENTER', py: 6,
            children: [
              Frame({ name: 'Tile', w: 32, h: 32, radius: 10, layout: 'H', justify: 'CENTER', align: 'CENTER',
                      fill: h.color, fillOpacity: 0.18, children: [Icon(h.icon, 18, h.color)] }),
              GROW(Text(h.name, { style: 'bodyMedium', weight: 600, tracking: 0, color: S.onSurface })),
              h.done
                ? Icon('check_circle', 22, h.color)
                : Frame({ name: 'Unchecked', w: 22, h: 22, radius: 11, stroke: S.outline, strokeWeight: 2 }),
            ],
          });
        })),
      }),
    ],
  });
}
