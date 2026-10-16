// =============================================================================
// Habits  (website/js/views/habits.js)
// =============================================================================

// The sample habits, as of Friday 16 October.
var HABITS = [
  { name: 'Read', icon: 'book', color: '#1E88E5', type: 'yes_no', count: 1, done: true, reminder: '9:00 PM',
    week: [1, 1, 1, 1, 1, -1, -1], streak: 5, best: 8, month: 14 },
  { name: 'Drink Water', icon: 'water_drop', color: '#0097A7', type: 'count_target', target: 8, count: 8, done: true,
    week: [5, 8, 5, 5, 8, -1, -1] },
  { name: 'Push-ups', icon: 'fitness_center', color: '#E53935', type: 'free_count', count: 20, done: true,
    week: [20, 0, 20, 0, 20, -1, -1] },
  { name: 'Meditate', icon: 'meditation', color: '#7CB342', type: 'yes_no', count: 0, done: false, reminder: '7:00 AM',
    week: [0, 0, 0, 0, 0, -1, -1] },
];
var WEEK_DAYS = [['Mon', 12], ['Tue', 13], ['Wed', 14], ['Thu', 15], ['Fri', 16], ['Sat', 17], ['Sun', 18]];
var TODAY_INDEX = 4;
var SIDE_W = 420;
var MAIN_COL_W = CONTENT_W - SIDE_W - 20;

function onColor(hex) {
  var c = hexToRgb(hex);
  return (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) * 255 > 150 ? '#1B1B1B' : '#FFFFFF';
}

function HabitsHead(mode) {
  return ViewHead('Habit Tracker', { actions: [
    SearchBox('Search habits...', 360),
    Segmented([{ value: 'today', label: 'Today', icon: 'today' }, { value: 'details', label: 'Details', icon: 'monitoring' }], mode),
    IconBtn('done_all'),
    Btn('filled', 'New habit', { icon: 'add' }),
  ] });
}

function ProgressCard(done, total) {
  var pct = total ? done / total : 0;
  var ringWrap = Frame({ name: 'Ring', w: 84, h: 84 });
  var track = Ring({ name: 'Ring track', size: 84, color: mix(S.onPrimaryContainer, 0.14, S.primaryContainer), value: 1, thickness: 8 });
  ringWrap.appendChild(track); track.x = 0; track.y = 0;
  if (pct > 0) {
    var arc = Ring({ name: 'Ring value', size: 84, color: S.primary, value: pct, thickness: 8 });
    ringWrap.appendChild(arc); arc.x = 0; arc.y = 0;
  }
  var label = T(Math.round(pct * 100) + '%', 17, 750, S.onPrimaryContainer, { line: 24, w: 84, align: 'CENTER' });
  ringWrap.appendChild(label); label.x = 0; label.y = 30;
  var textW = MAIN_COL_W - 36 - 84 - 20;
  var muted = mix(S.onPrimaryContainer, 0.75, S.primaryContainer);
  var msg = done === 0 ? "Let's build momentum today!" : pct < 0.5 ? 'Off to a great start, keep going!' : pct < 1 ? 'Over halfway there! Finish strong!' : 'Flawless execution! All habits done! 🎉';
  return Card({ name: 'Progress card', layout: 'H', gap: 20, align: 'CENTER', w: MAIN_COL_W, fill: S.primaryContainer, stroke: false, children: [
    ringWrap,
    Frame({ name: 'Progress text', layout: 'V', w: textW, children: [
      T('Friday, October 16', 12.5, 400, muted, { line: 18 }),
      T(done + ' of ' + total + ' Habits Done', 22, 600, S.onPrimaryContainer, { line: 32 }),
      T(msg, 15, 400, muted, { line: 22 }),
      Gap(10),
      Progress(textW, pct, { track: mix(S.onPrimaryContainer, 0.14, S.primaryContainer) }),
    ] }),
  ] });
}

function HabitRow(h, o) {
  o = o || {};
  var done = h.done;
  var sub = h.type === 'count_target' ? h.count + ' / ' + h.target + ' completed'
    : h.type === 'free_count' ? h.count + ' today' : (done ? 'Completed today' : 'Tap to complete');
  if (h.reminder) sub += ' · ⏰ ' + h.reminder;
  var name = T(h.name, 15.5, 650, S.onSurface, { line: 22 });
  if (done) name.textDecoration = 'STRIKETHROUGH';
  var control;
  if (h.type === 'yes_no') {
    control = Frame({ name: 'Check button', w: 40, h: 40, radius: 20, layout: 'H', align: 'CENTER', justify: 'CENTER',
      fill: done ? h.color : undefined, stroke: h.color, strokeWeight: 2,
      children: done ? [Icon('check', 24, onColor(h.color))] : [] });
  } else {
    control = Frame({ name: 'Counter', layout: 'H', gap: 4, align: 'CENTER', children: [
      IconBtn('remove', { sm: true, disabled: h.count === 0 }),
      Frame({ name: 'Value', w: 30, layout: 'H', justify: 'CENTER', children: [T(String(h.count), 17, 750, done ? h.color : S.onSurface, { line: 24 })] }),
      IconBtn('add', { sm: true, tonal: true }),
    ] });
  }
  var textCol = [name, T(sub, 12.5, 400, S.onSurfaceVariant, { line: 18 })];
  if (h.type === 'count_target') { textCol.push(Gap(6)); textCol.push(Progress(220, h.count / h.target, { h: 4, color: h.color })); }
  return Frame({
    name: 'Habit row / ' + h.name, layout: 'H', gap: 12, w: MAIN_COL_W, pt: 10, pr: 10, pb: 10, pl: 4, radius: 18, align: 'CENTER',
    fill: o.selected ? S.secondaryContainer : (done ? mix(h.color, 0.09, S.surfaceContainerLowest) : S.surfaceContainerLowest),
    stroke: o.selected ? S.primary : (done ? mix(h.color, 0.4, S.surface) : S.outlineVariant), strokeWeight: o.selected ? 2 : 1,
    children: [
      Frame({ name: 'Drag handle', w: 22, layout: 'H', justify: 'CENTER', opacity: 0.55, children: [Icon('drag_indicator', 20, S.outline)] }),
      Frame({ name: 'Habit icon', w: 44, h: 44, radius: 14, layout: 'H', align: 'CENTER', justify: 'CENTER',
        fill: done ? h.color : mix(h.color, 0.16, S.surfaceContainerLowest), children: [HabitIcon(h.icon, 24, done ? onColor(h.color) : h.color)] }),
      Frame({ name: 'Text', layout: 'V', children: textCol }), Spacer(),
      control, IconBtn('more_vert', { sm: true }),
    ],
  });
}

function WeekGridCard() {
  var inner = SIDE_W - 36;
  var nameW = 110, cellW = (inner - nameW - 28) / 7;
  function row(first, cells) {
    return Frame({ name: 'Week row', layout: 'H', gap: 4, align: 'CENTER', children: [Frame({ name: 'Name', w: nameW, layout: 'H', gap: 6, align: 'CENTER', children: first })].concat(cells) });
  }
  var head = row([], WEEK_DAYS.map(function (d, i) {
    var c = i === TODAY_INDEX ? S.primary : S.onSurfaceVariant;
    return Frame({ name: 'Day', w: cellW, layout: 'V', align: 'CENTER', children: [T(d[0], 11.5, 600, c, { line: 14 }), T(String(d[1]), 11, 500, c, { line: 13 })] });
  }));
  var rows = HABITS.map(function (h) {
    return row([HabitIcon(h.icon, 18, h.color), T(h.name, 13, 600, S.onSurface, { w: nameW - 24, maxLines: 1, line: 18 })], h.week.map(function (v) {
      var future = v < 0, filled = v > 0 && (h.type !== 'count_target' || v >= h.target);
      var part = v > 0 && !filled;
      var kid = future ? Icon('lock', 14, S.onSurfaceVariant) : (filled && h.type === 'yes_no' ? Icon('check', 18, onColor(h.color)) : (v > 0 ? T(String(v), 12, 700, filled ? onColor(h.color) : h.color, { line: 16 }) : null));
      var cell = Frame({ name: 'Cell', w: cellW, h: 32, radius: 10, layout: 'H', align: 'CENTER', justify: 'CENTER',
        fill: future ? undefined : (filled ? h.color : S.surfaceContainer), stroke: part ? h.color : S.outlineVariant, children: kid ? [kid] : [] });
      if (future) cell.opacity = 0.45;
      return cell;
    }));
  });
  return Card({ name: 'This week', w: SIDE_W, children: [
    CardTitle('date_range', 'This week'),
    Frame({ name: 'Week grid', layout: 'V', gap: 6, children: [head].concat(rows) }),
    Gap(10),
    T('Click a day to log it. For count habits: click adds one, right-click removes one.', 12.5, 400, S.onSurfaceVariant, { w: inner, line: 18 }),
  ] });
}

function habitsTodayBody(o) {
  o = o || {};
  var list = Frame({ name: 'Habit list', layout: 'V', gap: 8, children: HABITS.map(function (h, i) { return HabitRow(h, { selected: o.selected && o.selected.indexOf(i) !== -1 }); }) });
  return [Frame({ name: 'Today', layout: 'H', gap: 20, align: 'MIN', children: [
    Frame({ name: 'Main column', layout: 'V', gap: 16, w: MAIN_COL_W, children: [ProgressCard(3, 4), list,
      Hint('Drag rows to reorder · Ctrl+click to select several', MAIN_COL_W, 6)] }),
    WeekGridCard(),
  ] })];
}

function buildHabitsToday() {
  Page({ name: 'Habits / Today', nav: 'habits', head: HabitsHead('today'), children: habitsTodayBody() });
}

function buildHabitsSelection() {
  Page({ name: 'Habits / Selection', nav: 'habits', head: SelectionHead(2, [Btn('text', 'Select all', { icon: 'select_all' }), Btn('tonal', 'Delete', { icon: 'delete' })]),
    children: habitsTodayBody({ selected: [2, 3] }) });
}

function buildHabitsDetails() {
  var h = HABITS[0];
  var chips = Frame({ name: 'Habit chips', layout: 'H', gap: 8, pb: 14, children: HABITS.map(function (x, i) {
    var sel = i === 0;
    return Chip(x.name, { noCheck: true, habitIcon: x.icon, iconColor: x.color, selected: sel,
      bg: sel ? mix(x.color, 0.18, S.surface) : undefined, fg: sel ? S.onSurface : undefined, border: sel ? x.color : undefined });
  }) });
  var head = Card({ name: 'Habit header', layout: 'H', gap: 14, align: 'CENTER', w: CONTENT_W, children: [
    Frame({ name: 'Habit icon', w: 56, h: 56, radius: 18, layout: 'H', align: 'CENTER', justify: 'CENTER', fill: h.color, children: [HabitIcon(h.icon, 30, onColor(h.color))] }),
    Frame({ name: 'Text', layout: 'V', children: [T(h.name, 20, 600, S.onSurface, { line: 28 }), T('Yes / No', 13, 400, S.onSurfaceVariant, { line: 19 }), T('Daily reminder at ' + h.reminder, 12.5, 400, S.onSurfaceVariant, { line: 18 })] }),
    Spacer(), IconBtn('edit'), IconBtn('alarm'), IconBtn('delete'),
  ] });
  var mainW = MAIN_COL_W;
  var innerW = mainW - 36;

  function navTitle(text, nextDisabled, showToday) {
    return Frame({ name: 'Card title', layout: 'H', gap: 8, w: innerW, align: 'CENTER', pb: 12, children: [
      IconBtn('chevron_left', { sm: true }), Spacer(), T(text, 16, 650, S.onSurface, { line: 22 }), Spacer(),
      showToday ? Btn('text', 'Today') : null, IconBtn('chevron_right', { sm: true, disabled: nextDisabled }),
    ] });
  }
  var dayW = (innerW - 36) / 7;
  var strip = Frame({ name: 'Week strip', layout: 'H', gap: 6, children: WEEK_DAYS.map(function (d, i) {
    var v = h.week[i], future = v < 0, doneDay = v > 0, isToday = i === TODAY_INDEX;
    var dot = Frame({ name: 'Day dot', w: 44, h: 44, radius: 22, layout: 'H', align: 'CENTER', justify: 'CENTER',
      fill: doneDay ? h.color : (isToday ? mix(h.color, 0.08, S.surfaceContainerLow) : S.surfaceContainerHighest),
      stroke: doneDay ? h.color : (isToday ? mix(h.color, 0.5, S.surfaceContainerLow) : undefined), strokeWeight: 1.5,
      children: future ? [Icon('lock', 16, S.onSurfaceVariant)] : (doneDay ? [Icon('check', 22, onColor(h.color))] : []) });
    if (future) dot.opacity = 0.5;
    return Frame({ name: 'Day / ' + d[0], w: dayW, layout: 'V', gap: 4, py: 6, radius: 14, align: 'CENTER',
      fill: isToday ? S.surfaceContainerHigh : undefined, children: [T(d[0].charAt(0), 12, 600, S.onSurfaceVariant, { line: 16 }), T(String(d[1]), 15, 700, S.onSurface, { line: 20 }), dot] });
  }) });
  var weekCard = Card({ name: 'Week', w: mainW, children: [navTitle('Week of Oct 12', true, false), strip] });

  // October 2026 starts on a Thursday; the habit was logged on 14 of the first 16 days.
  var missed = { 4: true, 11: true };
  var cellW = (innerW - 36) / 7;
  var cellSize = Math.min(54, cellW);
  var rows = [Frame({ name: 'Weekdays', layout: 'H', gap: 6, children: ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(function (w) {
    return Frame({ name: 'Weekday', w: cellW, layout: 'H', justify: 'CENTER', py: 4, children: [T(w, 12, 700, S.onSurfaceVariant, { line: 16 })] });
  }) })];
  var day = 1, lead = 3;
  for (var r = 0; r < 5; r++) {
    var cells = [];
    for (var c = 0; c < 7; c++) {
      var idx = r * 7 + c;
      if (idx < lead || day > 31) { cells.push(Frame({ name: 'Blank', w: cellW, h: cellSize })); continue; }
      var logged = day <= 16 && !missed[day], future = day > 16, today = day === 16;
      var circle = Frame({ name: 'Day ' + day, w: cellSize, h: cellSize, radius: cellSize / 2, layout: 'H', align: 'CENTER', justify: 'CENTER',
        fill: logged ? mix(h.color, 0.2, S.surfaceContainerLow) : undefined, stroke: logged ? h.color : S.outlineVariant, strokeWeight: logged ? 1.5 : 1,
        effects: today ? [{ type: 'DROP_SHADOW', color: Object.assign({}, hexToRgb(S.primary), { a: 1 }), offset: { x: 0, y: 0 }, radius: 0, spread: 2, visible: true, blendMode: 'NORMAL' }] : undefined,
        children: [T(String(day), 13, logged ? 700 : 400, logged ? h.color : S.onSurface, { line: 16 })] });
      if (future) circle.opacity = 0.35;
      cells.push(Frame({ name: 'Cell', w: cellW, layout: 'H', justify: 'CENTER', children: [circle] }));
      day++;
    }
    rows.push(Frame({ name: 'Week', layout: 'H', gap: 6, children: cells }));
  }
  var monthCard = Card({ name: 'Month', w: mainW, children: [navTitle('Monthly Overview · October 2026', false, false), Frame({ name: 'Month', layout: 'V', gap: 6, children: rows })] });

  function stat(icon, title, value, sub) {
    return Frame({ name: 'Stat / ' + title, layout: 'H', gap: 14, align: 'CENTER', children: [
      Frame({ name: 'Stat icon', w: 48, h: 48, radius: 16, layout: 'H', align: 'CENTER', justify: 'CENTER', fill: mix(h.color, 0.14, S.surfaceContainerLow), children: [Icon(icon, 24, h.color, { fill: true })] }),
      Frame({ name: 'Stat text', layout: 'V', children: [T(title, 12.5, 400, S.onSurfaceVariant, { line: 18 }), T(value, 22, 700, S.onSurface, { line: 27 }), sub ? T(sub, 12.5, 400, S.onSurfaceVariant, { line: 18 }) : null] }),
    ] });
  }
  var stats = Card({ name: 'Stats', w: SIDE_W, gap: 14, children: [
    stat('task_alt', 'Completed', '14/31', '45% this month'), stat('local_fire_department', 'Current Streak', '5 days'), stat('trophy', 'Best Streak', '8 days'),
  ] });

  Page({ name: 'Habits / Details', nav: 'habits', head: HabitsHead('details'), children: [
    chips, head, Gap(16),
    Frame({ name: 'Details', layout: 'H', gap: 20, align: 'MIN', children: [
      Frame({ name: 'Main column', layout: 'V', gap: 16, children: [weekCard, monthCard] }), stats,
    ] }),
  ] });
}

function buildHabitsEmpty() {
  var sugg = [['Read', 'book', '#1E88E5'], ['Meditate', 'self_improvement', '#7CB342'], ['Walk', 'directions_run', '#43A047'], ['Drink Water', 'water_drop', '#0097A7']];
  Page({ name: 'Habits / Empty', nav: 'habits', head: ViewHead('Habit Tracker', { actions: [Btn('filled', 'New habit', { icon: 'add' })] }), align: 'CENTER', children: [
    Frame({ name: 'Empty state', layout: 'V', gap: 10, align: 'CENTER', w: 460, py: 56, px: 20, children: [
      Frame({ name: 'Empty icon', w: 96, h: 96, radius: 32, layout: 'H', align: 'CENTER', justify: 'CENTER', fill: S.primaryContainer, children: [Icon('checklist_rtl', 48, S.onPrimaryContainer, { fill: true })] }),
      T('No habits created yet', 20, 600, S.onSurface, { line: 26 }),
      T('Start building better habits today', 15, 400, S.onSurfaceVariant, { line: 22 }),
      Gap(10),
      Btn('filled', 'Create Custom Habit', { icon: 'add', lg: true }),
      Gap(10),
      T('Quick suggestions', 12.5, 400, S.onSurfaceVariant, { line: 18 }),
      Frame({ name: 'Suggestions', layout: 'H', gap: 8, w: 420, wrap: true, justify: 'CENTER', children: sugg.map(function (s) { return Chip(s[0], { habitIcon: s[1], iconColor: s[2] }); }) }),
    ] }),
  ] });
}

function buildHabitEditor() {
  var inner = 620 - 48;
  var keys = HABIT_ICON_KEYS;
  var perRow = Math.floor((inner + 6) / 50);
  var tileW = (inner - 6 * (perRow - 1)) / perRow;
  var iconRows = [];
  for (var i = 0; i < 4 * perRow && i < keys.length; i += perRow) {
    iconRows.push(Frame({ name: 'Icon row', layout: 'H', gap: 6, children: keys.slice(i, i + perRow).map(function (k) {
      var sel = k === 'water_drop';
      return Frame({ name: 'Icon / ' + k, w: tileW, h: 44, radius: 12, layout: 'H', align: 'CENTER', justify: 'CENTER',
        fill: sel ? HABIT_COLORS[2] : undefined, stroke: sel ? undefined : S.outlineVariant, children: [HabitIcon(k, 24, sel ? '#FFFFFF' : S.onSurfaceVariant)] });
    }) }));
  }
  var cats = ['All', 'Health', 'Mind', 'Self-Care', 'Play', 'Finance', 'Social', 'Home', 'Goals'];
  var swatches = HABIT_COLORS.map(function (c, i) {
    var sel = i === 2;
    return Frame({ name: 'Swatch', w: 40, h: 40, radius: 20, layout: 'H', align: 'CENTER', justify: 'CENTER', fill: c,
      stroke: sel ? S.onSurface : '#000000', strokeOpacity: sel ? 1 : 0.12, strokeWeight: sel ? 2 : 1, children: sel ? [Icon('check', 20, '#FFFFFF')] : [] });
  });
  swatches.push(Frame({ name: 'Swatch / custom', w: 40, h: 40, radius: 20, layout: 'H', align: 'CENTER', justify: 'CENTER',
    fill: gradient('#F44336', '#3F51B5', true), children: [Icon('palette', 20, '#FFFFFF')] }));
  var types = [['yes_no', 'Yes / No', 'Simple done/not done', 'check_circle'], ['count_target', 'Count + Target', 'Track with a daily goal', 'flag'], ['free_count', 'Free Count', 'Track without a target', 'add_circle']];
  var typeW = (inner - 16) / 3;
  var content = Frame({ name: 'Form', layout: 'V', gap: 16, children: [
    FILL(Frame({ name: 'Preview', layout: 'H', gap: 12, padding: 12, radius: 18, align: 'CENTER', fill: S.surfaceContainer, children: [
      Frame({ name: 'Habit icon', w: 44, h: 44, radius: 14, layout: 'H', align: 'CENTER', justify: 'CENTER', fill: HABIT_COLORS[2], children: [HabitIcon('water_drop', 24, '#FFFFFF')] }),
      Frame({ name: 'Text', layout: 'V', children: [T('Drink Water', 15, 700, S.onSurface, { line: 22 }), T('Count + Target · target 8', 13, 400, S.onSurfaceVariant, { line: 19 })] }),
    ] })),
    Field('Habit Name *', 'Drink Water', { w: inner, focus: true, help: 'Give your habit a clear name' }),
    Frame({ name: 'Icon', layout: 'V', gap: 6, children: [FieldLabel('Icon'),
      Frame({ name: 'Categories', layout: 'H', gap: 6, w: inner, wrap: true, children: cats.map(function (c, i) { return Chip(c, { selected: i === 0, noCheck: true, h: 30, px: 10, size: 12.5 }); }) }),
      Frame({ name: 'Icons', layout: 'V', gap: 6, children: iconRows })] }),
    Frame({ name: 'Color', layout: 'V', gap: 6, children: [FieldLabel('Color'), Frame({ name: 'Swatches', layout: 'H', gap: 8, w: inner, wrap: true, children: swatches })] }),
    Frame({ name: 'Tracking type', layout: 'V', gap: 6, children: [FieldLabel('Tracking Type'), T('Choose how you want to track this habit', 12, 400, S.onSurfaceVariant, { line: 16 }),
      Frame({ name: 'Types', layout: 'H', gap: 8, children: types.map(function (t) {
        var sel = t[0] === 'count_target';
        return Frame({ name: 'Type / ' + t[1], layout: 'V', gap: 4, w: typeW, padding: 12, radius: 16,
          fill: sel ? mix(S.primary, 0.09, S.surfaceContainerHigh) : undefined, stroke: sel ? S.primary : S.outlineVariant, children: [
            Icon(t[3], 24, sel ? S.primary : S.onSurfaceVariant, { fill: sel }), T(t[1], 15, 700, S.onSurface, { line: 22 }), T(t[2], 12, 400, S.onSurfaceVariant, { line: 16 })] });
      }) }),
      Field('Daily Target', '8', { w: inner })] }),
  ] });
  Page({ name: 'Habits / New habit dialog', nav: 'habits', head: HabitsHead('today'), children: habitsTodayBody(), overlay: function (board) {
    Scrim(board);
    var d = DialogBox({ wide: true, headRow: Frame({ name: 'Head', layout: 'H', align: 'CENTER', children: [T('New Habit', 22, 600, S.onSurface, { line: 28 }), Spacer(), IconBtn('close')] }),
      content: content });
    // The dialog is taller than the window; like the site it scrolls inside its frame.
    var box = Frame({ name: 'Dialog viewport', w: d.width, h: BOARD.h - 32, radius: RADIUS.sheet, fill: S.surfaceContainerHigh, effects: shadow3(), clip: true });
    d.effects = [];
    box.appendChild(d); d.x = 0; d.y = 0;
    place(board, box, Math.round((BOARD.w - d.width) / 2), 16);
  } });
}

function buildHabitReminderDialog() {
  Page({ name: 'Habits / Reminder dialog', nav: 'habits', head: HabitsHead('today'), children: habitsTodayBody(),
    overlay: overlayDialog({ icon: 'alarm', title: 'Daily reminder', content: Frame({ name: 'Form', layout: 'V', gap: 16, w: 412, children: [
      Field('Remind me every day at', '09:00 PM', { w: 412, trailing: 'schedule' }),
      T('Reminders show while Personal App is open in a browser tab.', 12, 400, S.onSurfaceVariant, { w: 412, line: 16 }),
    ] }), actions: [Btn('text', 'Cancel'), Btn('text', 'Remove', { danger: true }), Btn('filled', 'Save')] }) });
}
