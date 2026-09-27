// =============================================================================
// Habits — lib/features/habits.dart
// =============================================================================

var SAMPLE_HABITS = [
  { name: 'Morning run',      icon: 'fitness',     color: '#43A047', done: true,  streak: 12, type: 'yes_no' },
  { name: 'Read 20 pages',    icon: 'book',        color: '#1E88E5', done: true,  streak: 34, type: 'yes_no' },
  { name: 'Drink water',      icon: 'water_drop',  color: '#0097A7', done: false, streak: 5,  type: 'count_target', count: 4, target: 8 },
  { name: 'Meditate',         icon: 'person',      color: '#8E24AA', done: false, streak: 2,  type: 'yes_no' },
  { name: 'No phone in bed',  icon: 'clock',       color: '#F9A825', done: true,  streak: 7,  type: 'yes_no' },
  { name: 'Practise guitar',  icon: 'star',        color: '#D81B60', done: false, streak: 0,  type: 'free_count', count: 0 },
];

function streakTier(days) {
  if (days >= 30) return { label: 'Cosmic', icon: 'sparkle' };
  if (days >= 7)  return { label: 'Inferno', icon: 'flame' };
  if (days >= 3)  return { label: 'Blaze', icon: 'flame' };
  if (days >= 1)  return { label: 'Spark', icon: 'bolt' };
  return null;
}

// _TodayProgressCard — primaryContainer -> surfaceContainerHigh diagonal wash.
function TodayProgressCard(done, total) {
  var progress = total ? done / total : 0;
  var complete = progress === 1;
  var accent = complete ? S.tertiary : S.primary;
  var motivational = progress === 0 ? "Let's build momentum today!"
    : progress < 0.5 ? 'Off to a great start, keep going!'
    : progress < 1 ? 'Over halfway there! Finish strong!'
    : 'Flawless execution! All habits done!';

  // Plain frame, not Auto Layout: the two rings and the glyph are stacked at
  // the same origin rather than flowed side by side.
  var gauge = Frame({ name: 'Gauge', w: 72, h: 72, clip: false });
  var track = Ring({ size: 72, value: 1, color: S.surfaceContainerHighest, thickness: 7 });
  var fill = Ring({ size: 72, value: progress, color: accent, thickness: 7 });
  gauge.appendChild(track); track.x = 0; track.y = 0;
  gauge.appendChild(fill); fill.x = 0; fill.y = 0;
  var glyph = Icon(complete ? 'trophy' : 'flame', 30, accent);
  gauge.appendChild(glyph); glyph.x = 21; glyph.y = 21;

  return Frame({
    name: 'TodayProgressCard', w: DEVICE.w - 32, layout: 'H', gap: 14, padding: 16, radius: 20,
    align: 'CENTER',
    fill: gradient(S.primaryContainer, S.surfaceContainerHigh, true),
    stroke: S.outlineVariant, strokeOpacity: oa(),
    effects: [shadow(S.primary, 0.06, 12, 4)],
    children: [
      gauge,
      GROW(Frame({
        name: 'Copy', layout: 'V', gap: 4,
        children: [
          Frame({
            name: 'Headline', layout: 'H', gap: 8, align: 'CENTER', w: DEVICE.w - 32 - 32 - 72 - 14,
            children: [
              GROW(Text(done + ' of ' + total + ' Habits Done', {
                size: 16, weight: 800, line: 24, tracking: -0.2, color: S.onSurface,
              })),
              Text(Math.round(progress * 100) + '%', { size: 20, weight: 900, line: 24, color: accent }),
            ],
          }),
          Text(motivational, { style: 'bodySmall', weight: 500, color: S.onSurfaceVariant }),
        ],
      })),
    ],
  });
}

// The Today / Details segmented toggle — 48 tall, 18dp radius.
function HabitViewToggle(detail) {
  function seg(label, icon, on) {
    return Frame({
      name: 'Seg/' + label, h: 48, radius: 18, layout: 'H', gap: 4, px: 14, align: 'CENTER', justify: 'CENTER',
      fill: on ? S.primary : undefined,
      children: [
        Icon(icon, 16, on ? S.onPrimary : S.onSurfaceVariant),
        Text(label, { size: 12, weight: 700, line: 16, color: on ? S.onPrimary : S.onSurfaceVariant }),
      ],
    });
  }
  return Frame({
    name: 'ViewToggle', h: 48, radius: 18, layout: 'H',
    fill: S.surfaceContainerHighest, fillOpacity: 0.5,
    children: [seg('Today', 'checklist', !detail), seg('Details', 'insights', detail)],
  });
}

function HabitsHeaderRow(detail) {
  return Frame({
    name: 'SectionRow', w: DEVICE.w, px: 16, py: 8, layout: 'H', align: 'CENTER',
    children: [
      GROW(Text(detail ? 'Habit Analytics' : "Today's Checklist", {
        style: 'titleMedium', weight: 700, tracking: 0, color: S.onSurface,
      })),
      HabitViewToggle(detail),
    ],
  });
}

// Today's checklist row — tinted fill and coloured hairline once complete.
function HabitChecklistRow(habit) {
  var w = DEVICE.w - 32;
  var tier = streakTier(habit.streak);
  var isCount = habit.type !== 'yes_no';

  var meta = [];
  if (tier) {
    meta.push(Frame({
      name: 'Streak', layout: 'H', gap: 2, align: 'CENTER',
      children: [
        Icon(tier.icon, 13, habit.color),
        Text(habit.streak + 'd', { size: 11, weight: 700, line: 14, color: habit.color }),
      ],
    }));
  }
  if (isCount) {
    meta.push(Text(
      habit.type === 'count_target' ? habit.count + ' / ' + habit.target : habit.count + ' logged',
      { size: 11, weight: 600, line: 14, color: S.onSurfaceVariant }));
  }
  if (!meta.length) {
    meta.push(Text('No streak yet', { size: 11, weight: 500, line: 14, color: S.onSurfaceVariant }));
  }

  var trailing = isCount
    ? Frame({
        name: 'Counter', layout: 'H', gap: 8, align: 'CENTER',
        children: [
          Frame({ name: 'Minus', w: 34, h: 34, radius: 17, layout: 'H', justify: 'CENTER', align: 'CENTER',
                  fill: S.surfaceContainerHighest, fillOpacity: 0.6,
                  children: [Icon('close', 16, S.onSurfaceVariant)] }),
          Text(String(habit.count), { style: 'titleMedium', weight: 700, color: habit.color }),
          Frame({ name: 'Plus', w: 34, h: 34, radius: 17, layout: 'H', justify: 'CENTER', align: 'CENTER',
                  fill: habit.color, fillOpacity: 0.18,
                  children: [Icon('add', 16, habit.color)] }),
        ],
      })
    : Frame({
        name: 'Check', w: 34, h: 34, radius: 17, layout: 'H', justify: 'CENTER', align: 'CENTER',
        fill: habit.done ? habit.color : undefined,
        stroke: habit.done ? undefined : S.outline, strokeWeight: 2,
        children: habit.done ? [Icon('check', 20, '#FFFFFF')] : [],
      });

  return Frame({
    name: 'Habit/' + habit.name, w: w, layout: 'H', gap: 12, px: 14, py: 12, radius: 16, align: 'CENTER',
    fill: habit.done ? habit.color : S.surface,
    fillOpacity: habit.done ? (IS_DARK ? 0.15 : 0.08) : 1,
    stroke: habit.done ? habit.color : S.outlineVariant,
    strokeOpacity: habit.done ? 0.45 : oa(),
    strokeWeight: habit.done ? 1.5 : 1,
    children: [
      Frame({ name: 'IconTile', w: 42, h: 42, radius: 12, layout: 'H', justify: 'CENTER', align: 'CENTER',
              fill: habit.color, fillOpacity: 0.18, children: [Icon(habit.icon, 22, habit.color)] }),
      GROW(Frame({
        name: 'Labels', layout: 'V', gap: 4,
        children: [
          Text(habit.name, {
            style: 'titleSmall', weight: 700, tracking: 0,
            color: S.onSurface, opacity: habit.done ? 0.7 : 1,
          }),
          Frame({ name: 'Meta', layout: 'H', gap: 8, align: 'CENTER', children: meta }),
        ],
      })),
      trailing,
    ],
  });
}

function buildHabitsToday() {
  var doneCount = SAMPLE_HABITS.filter(function (h) { return h.done; }).length;
  return Screen({
    name: 'Habits / Today', navIndex: 1,
    appBar: AppBar('Habit Tracker', { actions: ['done_all', 'search', 'add_circle'] }),
    children: [
      Frame({ name: 'ProgressPad', w: DEVICE.w, pl: 16, pr: 16, pt: 10, pb: 8, layout: 'V',
              children: [TodayProgressCard(doneCount, SAMPLE_HABITS.length)] }),
      HabitsHeaderRow(false),
      Frame({
        name: 'Checklist', w: DEVICE.w, layout: 'V', gap: 8, px: 16, py: 4, clip: true,
        children: SAMPLE_HABITS.map(HabitChecklistRow),
      }),
    ],
  });
}

// _MonthlyLogCalendar — 42dp cells holding a 36dp circle.
function HabitHeatmap(habit) {
  var w = DEVICE.w - 32;
  var dayNames = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  var daysInMonth = 30;
  var startWeekday = 5; // month opens on a Friday
  var logged = { 1:1,2:1,3:1,5:1,6:1,7:1,8:1,9:1,12:1,13:1,14:1,15:1,16:1,
                 17:1,18:1,20:1,21:1,22:1,23:1,24:1,25:1,26:1,27:1 };

  var cells = [];
  for (var i = 1; i < startWeekday; i++) {
    cells.push(Frame({ name: 'Blank', w: 42, h: 42 }));
  }
  for (var day = 1; day <= daysInMonth; day++) {
    var on = !!logged[day];
    cells.push(Frame({
      name: 'Day/' + day, w: 42, h: 42, layout: 'H', justify: 'CENTER', align: 'CENTER',
      children: [
        Frame({
          name: 'Cell', w: 36, h: 36, radius: 18, layout: 'H', justify: 'CENTER', align: 'CENTER',
          fill: on ? habit.color : undefined, fillOpacity: on ? 0.2 : 0,
          stroke: on ? habit.color : S.outlineVariant,
          strokeWeight: on ? 1.5 : 1,
          children: [Text(String(day), {
            size: 12, weight: on ? 700 : 400, line: 16,
            color: on ? habit.color : S.onSurface,
          })],
        }),
      ],
    }));
  }

  var rows = [];
  for (var r = 0; r < Math.ceil(cells.length / 7); r++) {
    rows.push(Frame({
      name: 'Week ' + (r + 1), layout: 'H', gap: 0, justify: 'CENTER',
      children: cells.slice(r * 7, r * 7 + 7),
    }));
  }

  return Card({
    name: 'MonthlyLog', w: w, layout: 'V', gap: 8, padding: 16, align: 'CENTER',
    children: [
      Frame({
        name: 'MonthNav', w: w - 32, layout: 'H', align: 'CENTER', justify: 'SPACE_BETWEEN',
        children: [
          Frame({ name: 'Prev', w: 40, h: 40, layout: 'H', justify: 'CENTER', align: 'CENTER',
                  children: [Icon('chevron_left', 22, S.onSurfaceVariant)] }),
          Text('September 2026', { style: 'titleSmall', weight: 700, color: S.onSurface }),
          Frame({ name: 'Next', w: 40, h: 40, layout: 'H', justify: 'CENTER', align: 'CENTER',
                  children: [Icon('chevron_right', 22, S.onSurfaceVariant)] }),
        ],
      }),
      Frame({
        name: 'DayNames', layout: 'H', gap: 0, justify: 'CENTER',
        children: dayNames.map(function (d) {
          return Frame({ name: 'DN', w: 42, h: 20, layout: 'H', justify: 'CENTER', align: 'CENTER',
                         children: [Text(d, { style: 'labelSmall', weight: 700, color: S.onSurfaceVariant })] });
        }),
      }),
    ].concat(rows),
  });
}

function StatBlock(icon, title, value, subtitle, color) {
  var children = [
    Frame({ name: 'Avatar', w: 36, h: 36, radius: 18, layout: 'H', justify: 'CENTER', align: 'CENTER',
            fill: color, fillOpacity: 0.12, children: [Icon(icon, 20, color)] }),
    Gap(4),
    Text(title, { style: 'labelSmall', color: S.onSurfaceVariant }),
    Text(value, { style: 'bodyMedium', weight: 700, tracking: 0, color: S.onSurface }),
  ];
  if (subtitle) children.push(Text(subtitle, { style: 'labelSmall', weight: 600, color: color }));
  return Frame({ name: 'Stat/' + title, layout: 'V', gap: 0, align: 'CENTER', children: children });
}

function buildHabitsAnalytics() {
  var habit = SAMPLE_HABITS[1]; // Read 20 pages — a 34-day streak
  var w = DEVICE.w - 32;

  var strip = Frame({
    name: 'HabitStrip', w: DEVICE.w, h: 96, layout: 'H', gap: 8, px: 16, py: 8, clip: true,
    children: SAMPLE_HABITS.map(function (h, i) {
      var sel = i === 1;
      return Frame({
        name: 'Pick/' + h.name, w: 90, h: 80, radius: 16, layout: 'V', gap: 4,
        justify: 'CENTER', align: 'CENTER',
        fill: sel ? S.primaryContainer : S.surfaceContainerHighest,
        fillOpacity: sel ? 1 : 0.5,
        stroke: sel ? h.color : undefined, strokeWeight: 2,
        children: [
          Icon(h.icon, 22, h.color),
          Text(h.name, { size: 10, weight: 600, line: 13, align: 'CENTER', w: 78,
                         color: sel ? S.onPrimaryContainer : S.onSurfaceVariant }),
        ],
      });
    }),
  });

  return Screen({
    name: 'Habits / Analytics', navIndex: 1, scroll: true,
    appBar: AppBar('Habit Tracker', { actions: ['done_all', 'search', 'add_circle'] }),
    children: [
      Frame({ name: 'ProgressPad', w: DEVICE.w, pl: 16, pr: 16, pt: 10, pb: 8, layout: 'V',
              children: [TodayProgressCard(3, SAMPLE_HABITS.length)] }),
      HabitsHeaderRow(true),
      strip,
      Frame({
        name: 'StatsPad', w: DEVICE.w, px: 16, pb: 12, layout: 'V',
        children: [
          Card({
            name: 'StatsCard', w: w, layout: 'H', padding: 16, justify: 'SPACE_BETWEEN',
            children: [
              StatBlock('flame', 'Current', '34', 'days', habit.color),
              StatBlock('trophy', 'Best', '41', 'days', S.tertiary),
              StatBlock('today', 'This month', '23', 'of 30', S.primary),
              StatBlock('insights', 'Rate', '77%', null, S.secondary),
            ],
          }),
        ],
      }),
      Frame({ name: 'HeatPad', w: DEVICE.w, px: 16, pb: 16, layout: 'V', children: [HabitHeatmap(habit)] }),
    ],
  });
}

function buildHabitsEmpty() {
  return Screen({
    name: 'Habits / Empty', navIndex: 1,
    appBar: AppBar('Habit Tracker', { actions: ['done_all', 'search', 'add_circle'] }),
    justify: 'CENTER', align: 'CENTER', px: 32,
    children: [
      Frame({
        name: 'EmptyState', layout: 'V', gap: 0, align: 'CENTER', w: DEVICE.w - 64,
        children: [
          Frame({ name: 'IconHalo', padding: 20, radius: 999, layout: 'H',
                  fill: S.primaryContainer, fillOpacity: 0.5,
                  children: [Icon('checklist', 48, S.primary)] }),
          Gap(16),
          Text('No habits yet', { style: 'titleMedium', weight: 700, tracking: 0, color: S.onSurface }),
          Gap(6),
          Text('Start with one small thing you want to do every day. Streaks build from there.', {
            style: 'bodyMedium', tracking: 0, color: S.onSurfaceVariant, align: 'CENTER', w: DEVICE.w - 64,
          }),
          Gap(20),
          FilledButton('Create First Habit', { icon: 'add' }),
        ],
      }),
    ],
  });
}

function buildAddHabitSheet() {
  var w = DEVICE.w - 32;
  var types = [
    { label: 'Yes / No', icon: 'check_circle', on: true },
    { label: 'Count to target', icon: 'insights', on: false },
    { label: 'Free count', icon: 'add_circle', on: false },
  ];
  var days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  return SheetScreen({
    name: 'Habits / Add habit sheet',
    children: [
      Frame({
        name: 'SheetHead', w: DEVICE.w, px: 20, pt: 4, pb: 14, layout: 'H', align: 'CENTER',
        children: [
          Text('New habit', { style: 'titleLarge', weight: 700, tracking: -0.2, color: S.onSurface }),
          Spacer(),
          Icon('close', 22, S.onSurfaceVariant),
        ],
      }),
      Frame({
        name: 'SheetBody', w: DEVICE.w, layout: 'V', gap: 16, px: 16,
        children: [
          TextField({ w: w, label: 'Habit name', value: 'Read 20 pages', focused: true }),
          Frame({
            name: 'TypeRow', layout: 'V', gap: 8, w: w,
            children: [
              Text('Type', { style: 'labelLarge', weight: 700, color: S.onSurfaceVariant }),
              Frame({ name: 'Types', layout: 'H', gap: 8, wrap: true, w: w,
                      children: types.map(function (t) {
                        return Chip(t.label, { icon: t.icon, selected: t.on, h: 40, px: 14,
                                               weight: t.on ? 700 : 500 });
                      }) }),
            ],
          }),
          Frame({
            name: 'IconRow', layout: 'V', gap: 8, w: w,
            children: [
              Text('Icon', { style: 'labelLarge', weight: 700, color: S.onSurfaceVariant }),
              Frame({
                name: 'Icons', layout: 'H', gap: 8, w: w, clip: true,
                children: ['book', 'fitness', 'water_drop', 'person', 'clock', 'star', 'code', 'palette']
                  .map(function (n, i) {
                    return Frame({
                      name: 'IconOpt/' + n, w: 48, h: 48, radius: 14, layout: 'H',
                      justify: 'CENTER', align: 'CENTER',
                      fill: i === 0 ? S.primaryContainer : S.surfaceContainerHighest,
                      fillOpacity: i === 0 ? 1 : 0.5,
                      stroke: i === 0 ? S.primary : undefined, strokeWeight: 2,
                      children: [Icon(n, 24, i === 0 ? S.onPrimaryContainer : S.onSurfaceVariant)],
                    });
                  }),
              }),
            ],
          }),
          Frame({
            name: 'ColorRow', layout: 'V', gap: 8, w: w,
            children: [
              Text('Colour', { style: 'labelLarge', weight: 700, color: S.onSurfaceVariant }),
              Frame({
                name: 'Swatches', layout: 'H', gap: 10, wrap: true, w: w,
                children: HABIT_COLORS.map(function (c, i) {
                  var sel = i === 0;
                  return Frame({
                    name: 'Swatch', w: 40, h: 40, radius: 20, layout: 'H', justify: 'CENTER', align: 'CENTER',
                    fill: c, stroke: sel ? S.onSurface : undefined, strokeWeight: 3,
                    children: sel ? [Icon('check', 18, '#FFFFFF')] : [],
                  });
                }),
              }),
            ],
          }),
          Frame({
            name: 'ReminderRow', layout: 'V', gap: 8, w: w,
            children: [
              Text('Reminder', { style: 'labelLarge', weight: 700, color: S.onSurfaceVariant }),
              Frame({
                name: 'ReminderPick', w: w, layout: 'H', gap: 12, px: 16, py: 12, radius: RADIUS.input,
                align: 'CENTER', fill: S.surfaceContainerHighest, fillOpacity: 0.4,
                children: [
                  Icon('clock', 20, S.primary),
                  Text('07:30', { style: 'titleMedium', weight: 700, color: S.onSurface }),
                  Spacer(),
                  Switch(true),
                ],
              }),
              Frame({
                name: 'Days', layout: 'H', gap: 6, w: w,
                children: days.map(function (d, i) {
                  var on = i < 5;
                  return Frame({
                    name: 'Day', w: 40, h: 40, radius: 20, layout: 'H', justify: 'CENTER', align: 'CENTER',
                    fill: on ? S.primary : S.surfaceContainerHighest, fillOpacity: on ? 1 : 0.5,
                    children: [Text(d, { size: 12, weight: 700, color: on ? S.onPrimary : S.onSurfaceVariant })],
                  });
                }),
              }),
            ],
          }),
          Frame({
            name: 'Actions', w: w, layout: 'H', gap: 12, justify: 'MAX', align: 'CENTER', pt: 4,
            children: [TextButton('Cancel'), FilledButton('Save habit', { px: 28 })],
          }),
        ],
      }),
    ],
  });
}

function buildHabitColorDialog() {
  // lib/widgets/app_color_picker.dart — 2D saturation/value field plus a hue
  // rail and a live hex field.
  var fieldW = 256, fieldH = 170;
  var field = Frame({ name: 'SVField', w: fieldW, h: fieldH, radius: 14, clip: true,
                      fill: gradient('#FFFFFF', '#1E88E5', false) });
  var shade = Rect({ name: 'ValueShade', w: fieldW, h: fieldH, radius: 14,
                     fill: gradientA('#000000', '#000000', 0, 1, false) });
  field.appendChild(shade); shade.x = 0; shade.y = 0;
  var knob = Circle({ size: 18, stroke: '#FFFFFF', strokeWeight: 3 });
  field.appendChild(knob); knob.x = 182; knob.y = 54;

  var hueRail = Frame({ name: 'HueRail', w: fieldW, h: 20, radius: 10, clip: true });
  var stops = ['#FF0000', '#FFFF00', '#00FF00', '#00FFFF', '#0000FF', '#FF00FF', '#FF0000'];
  for (var i = 0; i < stops.length - 1; i++) {
    var seg = Rect({ name: 'Hue', w: Math.ceil(fieldW / 6), h: 20,
                     fill: gradient(stops[i], stops[i + 1], false) });
    hueRail.appendChild(seg);
    seg.x = i * (fieldW / 6); seg.y = 0;
  }

  var body = Frame({
    name: 'PickerBody', layout: 'V', gap: 14, align: 'CENTER',
    children: [
      field,
      hueRail,
      Frame({
        name: 'HexRow', w: fieldW, layout: 'H', gap: 12, align: 'CENTER',
        children: [
          Frame({ name: 'Preview', w: 44, h: 44, radius: 12, fill: '#1E88E5',
                  stroke: S.outlineVariant, strokeOpacity: oa() }),
          GROW(TextField({ label: 'Hex', value: '#1E88E5' })),
        ],
      }),
      Frame({
        name: 'Presets', w: fieldW, layout: 'H', gap: 8, wrap: true,
        children: HABIT_COLORS.slice(0, 8).map(function (c) {
          return Frame({ name: 'Preset', w: 28, h: 28, radius: 14, fill: c });
        }),
      }),
    ],
  });

  return DialogScreen({
    name: 'Habits / Colour picker',
    title: 'Pick a colour',
    bodyNode: body,
    actions: [{ label: 'Cancel' }, { label: 'Select' }],
  });
}
