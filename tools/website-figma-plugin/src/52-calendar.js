// =============================================================================
// Calendar  (website/js/views/calendar.js)
// =============================================================================

// October 2026 sample events. `days` lists the October dates each one occurs on
// (repeats already expanded with the site's daily / weekly / monthly rules).
var EVENTS = [
  { title: 'Pay rent', time: null, cat: 'Urgent', notes: 'Bank transfer', repeat: 'Monthly', started: 'Sep 1', days: [1] },
  { title: 'Team standup', time: '9:30 AM', cat: 'Work', notes: 'Daily sync', repeat: 'Weekly until Dec 15, 2026', started: 'Oct 2', days: [2, 9, 16, 23, 30] },
  { title: 'Gym', time: '6:00 PM', cat: 'General', repeat: 'Daily until Oct 20, 2026', started: 'Oct 13', days: [13, 14, 15, 16, 17, 18, 19, 20] },
  { title: 'Dentist', time: '3:00 PM', cat: 'Personal', days: [18] },
  { title: 'Birthday party', time: '7:30 PM', cat: 'Personal', notes: 'Bring a gift', days: [16] },
];
var DAY_PANEL_W = 360;
var CAL_MAIN_W = CONTENT_W - DAY_PANEL_W - 18;

function timeKey(e) {
  if (!e.time) return -1;
  var m = /(\d+):(\d+) (AM|PM)/.exec(e.time);
  return (+m[1] % 12 + (m[3] === 'PM' ? 12 : 0)) * 60 + +m[2];
}
function eventsOn(day) {
  return EVENTS.filter(function (e) { return e.days.indexOf(day) !== -1; }).sort(function (a, b) { return timeKey(a) - timeKey(b); });
}

function CalendarHead(mode) {
  return ViewHead('Calendar', { actions: [
    SearchBox('Search events...', 360), IconBtn('filter_list'),
    Segmented([{ value: 'month', label: 'Month' }, { value: 'week', label: 'Week' }, { value: 'day', label: 'Day' }, { value: 'agenda', label: 'Agenda' }], mode),
    Btn('filled', 'New event', { icon: 'add' }),
  ] });
}

function CalNav(title, o) {
  o = o || {};
  return Frame({ name: 'Calendar nav', layout: 'H', gap: 6, w: CONTENT_W, align: 'CENTER', pb: 12, children: [
    o.noArrows ? null : IconBtn('chevron_left'), T(title, 20, 600, S.onSurface, { line: 28 }), o.noArrows ? null : IconBtn('chevron_right'), Spacer(),
    Btn('outlined', 'Today', { icon: 'today', disabled: !o.todayEnabled }),
  ] });
}

// .ev-chip (compact in the month grid, roomy in the week columns)
function EventChip(e, w, compact) {
  var c = categoryColor(e.cat);
  var kids = [];
  if (compact) {
    if (e.time && w > 120) kids.push(T(e.time.replace(':00', '').replace(' ', '').toLowerCase(), 11, 700, c, { line: 14 }));
    kids.push(T(e.title, 12, 400, S.onSurface, { line: 16, w: Math.max(10, w - 12 - 3 - (e.time && w > 120 ? 44 : 0)), maxLines: 1 }));
    return Frame({ name: 'Event chip / ' + e.title, layout: 'H', gap: 4, w: w, h: 22, pl: 6, pr: 6, radius: 7, align: 'CENTER',
      fill: mix(c, 0.16, S.surfaceContainerLowest), side: { color: c, l: 3 }, children: kids });
  }
  return Frame({ name: 'Event chip / ' + e.title, layout: 'V', w: w, pl: 8, pr: 8, py: 5, radius: 7,
    fill: mix(c, 0.16, S.surfaceContainerLowest), side: { color: c, l: 3 }, children: [
      e.time ? T(e.time.replace(':00', '').replace(' ', '').toLowerCase(), 11, 700, c, { line: 14 }) : null,
      T(e.title, 12, 600, S.onSurface, { line: 16, w: w - 19 }),
    ] });
}

// .ev-card
function EventCard(e, w, onDay) {
  var c = categoryColor(e.cat);
  var meta = [Icon(CATEGORY_ICON[e.cat], 14, S.onSurfaceVariant, { fill: true }), T(e.cat, 12, 400, S.onSurfaceVariant, { line: 17 })];
  if (e.repeat) meta = meta.concat([T('·', 12, 400, S.onSurfaceVariant, { line: 17 }), Icon('repeat', 14, S.onSurfaceVariant), T(e.repeat, 12, 400, S.onSurfaceVariant, { line: 17 })]);
  var textW = w - 12 - 6 - 4 - 70 - 12 - 34 - 12;
  var metaRow = Frame({ name: 'Meta', layout: 'H', gap: 4, align: 'CENTER', w: textW, wrap: true, children: meta });
  var extra = onDay && e.started && e.started !== 'Oct 16' ? T('Started ' + e.started, 12, 400, S.onSurfaceVariant, { line: 17 }) : null;
  return Frame({ name: 'Event card / ' + e.title, layout: 'H', gap: 12, w: w, pt: 10, pb: 10, pl: 12, pr: 6, radius: 14, align: 'MIN',
    fill: S.surfaceContainerLowest, stroke: S.outlineVariant, children: [
      Frame({ name: 'Left rule', w: 4, h: 1, fill: c }),
      Frame({ name: 'When', w: 70, pt: 2, layout: 'V', children: [T(e.time || 'All day', 12.5, 700, c, { line: 18 })] }),
      Frame({ name: 'Body', layout: 'V', w: textW, children: [T(e.title, 15, 700, S.onSurface, { line: 22, w: textW }), Gap(2), metaRow, extra,
        e.notes ? T(e.notes, 13, 400, S.onSurfaceVariant, { line: 19, w: textW }) : null] }),
      IconBtn('more_vert', { sm: true }),
    ] });
}
// The coloured left edge is a 4px stroke on the site; stretch the rule to the card.
function fixLeftRules(node) {
  (function walk(n) {
    if (n.name && n.name.indexOf('Event card / ') === 0) {
      var rule = n.children[0];
      rule.layoutPositioning = 'ABSOLUTE';
      rule.resize(4, n.height);
      rule.x = 0; rule.y = 0;
      rule.topLeftRadius = 14; rule.bottomLeftRadius = 14; rule.topRightRadius = 0; rule.bottomRightRadius = 0;
    }
    (n.children || []).forEach(walk);
  })(node);
}

function DayPanel(day, label) {
  var evs = eventsOn(day);
  var inner = DAY_PANEL_W - 36;
  var panel = Card({ name: 'Day panel', w: DAY_PANEL_W, gap: 12, children: [
    Frame({ name: 'Panel head', layout: 'H', w: inner, align: 'CENTER', children: [
      Frame({ name: 'Date', layout: 'V', children: [T(label || 'Today', 12.5, 400, S.onSurfaceVariant, { line: 18 }), T('October ' + day, 22, 600, S.onSurface, { line: 30 })] }),
      Spacer(), IconBtn('add', { tonal: true }),
    ] }),
    evs.length ? Frame({ name: 'Events', layout: 'V', gap: 8, children: evs.map(function (e) { return EventCard(e, inner, true); }) })
      : EmptyState('event_note', 'No events planned', 'Tap below to add an event for Oct ' + day, Btn('tonal', 'Add Event', { icon: 'add' }), { small: true, w: inner }),
  ] });
  fixLeftRules(panel);
  return panel;
}

function MonthCard(selectedDay) {
  var inner = CAL_MAIN_W - 20;
  var colW = (inner - 24) / 7;
  var names = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
  var rows = [Frame({ name: 'Weekdays', layout: 'H', gap: 4, children: names.map(function (n) {
    return Frame({ name: 'Weekday', w: colW, layout: 'H', justify: 'CENTER', py: 6, children: [T(n, 12, 700, S.onSurfaceVariant, { line: 16, tracking: 0.6 })] });
  }) })];
  // Monday-first grid from Sep 28 to Nov 1.
  var dates = [28, 29, 30];
  for (var d = 1; d <= 31; d++) dates.push(d);
  dates.push(1);
  for (var r = 0; r < 5; r++) {
    var cells = [];
    for (var c = 0; c < 7; c++) {
      var i = r * 7 + c, num = dates[i];
      var outside = i < 3 || i === 34;
      var evs = outside ? (i === 34 ? eventsOn(1).filter(function (e) { return e.repeat; }) : []) : eventsOn(num);
      var today = !outside && num === 16, sel = !outside && num === selectedDay;
      var numNode = Frame({ name: 'Number', w: 26, h: 26, radius: 13, layout: 'H', align: 'CENTER', justify: 'CENTER', fill: today ? S.primary : undefined,
        children: [T(String(num), 13, 650, today ? S.onPrimary : (outside ? S.outline : S.onSurface), { line: 18 })] });
      var kids = [numNode];
      evs.slice(0, 3).forEach(function (e) { kids.push(EventChip(e, colW - 12, true)); });
      if (evs.length > 3) kids.push(T('+' + (evs.length - 3) + ' more', 11.5, 600, S.onSurfaceVariant, { line: 16 }));
      cells.push(Frame({ name: 'Day ' + num, layout: 'V', gap: 3, w: colW, padding: 6, radius: 14,
        fill: outside ? undefined : (sel ? mix(S.primary, 0.07, S.surfaceContainerLowest) : S.surfaceContainerLowest),
        stroke: sel ? S.primary : undefined, children: kids }));
    }
    var rowH = Math.max(108, Math.max.apply(null, cells.map(function (cell) { return cell.height; })));
    cells.forEach(function (cell) { cell.resize(colW, rowH); cell.primaryAxisSizingMode = 'FIXED'; });
    rows.push(Frame({ name: 'Week', layout: 'H', gap: 4, children: cells }));
  }
  return Card({ name: 'Month card', w: CAL_MAIN_W, padding: 10, gap: 4, children: rows.concat([
    Hint('Click a day to see its events · double-click to add one · arrow keys move', inner, 18),
  ]) });
}

function calendarMonthBody() {
  return [CalNav('October 2026'), Frame({ name: 'Split', layout: 'H', gap: 18, align: 'MIN', children: [MonthCard(16), DayPanel(16)] })];
}

function buildCalendarMonth() {
  Page({ name: 'Calendar / Month', nav: 'calendar', head: CalendarHead('month'), pt: 0, children: calendarMonthBody() });
}

function buildCalendarWeek() {
  var inner = CAL_MAIN_W - 20;
  var colW = (inner - 36) / 7;
  var days = [['Mon', 12], ['Tue', 13], ['Wed', 14], ['Thu', 15], ['Fri', 16], ['Sat', 17], ['Sun', 18]];
  var cols = days.map(function (d) {
    var sel = d[1] === 16;
    var head = Frame({ name: 'Day head', layout: 'V', align: 'CENTER', padding: 4, children: [
      T(d[0], 13, 600, S.onSurfaceVariant, { line: 18 }),
      Frame({ name: 'Number', w: 34, h: 34, radius: 17, layout: 'H', align: 'CENTER', justify: 'CENTER', fill: sel ? S.primary : undefined,
        children: [T(String(d[1]), 18, 700, sel ? S.onPrimary : S.onSurface, { line: 24 })] }),
    ] });
    return Frame({ name: 'Day column / ' + d[0], layout: 'V', gap: 6, w: colW, h: 420, padding: 6, radius: 14,
      fill: S.surfaceContainerLowest, stroke: sel ? S.primary : undefined, children: [FILL(head)].concat(eventsOn(d[1]).map(function (e) { return EventChip(e, colW - 12, false); })) });
  });
  Page({ name: 'Calendar / Week', nav: 'calendar', head: CalendarHead('week'), pt: 0, children: [
    CalNav('Oct 12 – 18, 2026'),
    Frame({ name: 'Split', layout: 'H', gap: 18, align: 'MIN', children: [
      Card({ name: 'Week card', w: CAL_MAIN_W, padding: 10, children: [Frame({ name: 'Columns', layout: 'H', gap: 6, children: cols })] }), DayPanel(16)] }),
  ] });
}

function buildCalendarDay() {
  var evs = eventsOn(16);
  var inner = CONTENT_W - 24;
  var slotW = inner - 56 - 12;
  var rows = [];
  for (var h = 8; h < 24; h++) {
    var at = evs.filter(function (e) { return e.time && Math.floor(timeKey(e) / 60) === h; });
    var label = (h % 12 || 12) + ' ' + (h < 12 ? 'AM' : 'PM');
    rows.push(Frame({ name: 'Hour ' + label, layout: 'H', gap: 12, w: inner, py: 4, side: { color: h === 9 ? S.error : S.outlineVariant, t: h === 9 ? 2 : 1 }, children: [
      Frame({ name: 'Hour', w: 56, layout: 'H', justify: 'MAX', pt: 2, children: [T(label, 12, 600, S.onSurfaceVariant, { line: 16 })] }),
      Frame({ name: 'Slot', layout: 'V', gap: 6, w: slotW, h: at.length ? undefined : 48, children: at.map(function (e) { return EventCard(e, slotW, true); }) }),
    ] }));
  }
  var card = Card({ name: 'Day card', w: CONTENT_W, padding: 12, gap: 10, children: [Frame({ name: 'Timeline', layout: 'V', children: rows })] });
  fixLeftRules(card);
  Page({ name: 'Calendar / Day', nav: 'calendar', head: CalendarHead('day'), pt: 0, children: [CalNav('Friday, October 16, 2026'), card] });
}

function buildCalendarAgenda() {
  var groups = [[1, 'Thursday'], [2, 'Friday'], [9, 'Friday'], [13, 'Tuesday'], [14, 'Wednesday'], [15, 'Thursday'], [16, 'Friday'], [18, 'Sunday']];
  var kids = [];
  // The site lists each event once, under its first date, and scrolls to today.
  var firstOf = { 'Pay rent': 1, 'Team standup': 2, 'Gym': 13, 'Dentist': 18, 'Birthday party': 16 };
  groups.forEach(function (g) {
    var evs = EVENTS.filter(function (e) { return firstOf[e.title] === g[0]; });
    if (!evs.length) return;
    var past = g[0] < 16, today = g[0] === 16;
    var head = Frame({ name: 'Date / Oct ' + g[0], layout: 'H', gap: 12, align: 'CENTER', pt: 14, opacity: past ? 0.6 : 1, children: [
      Frame({ name: 'Day', w: 48, layout: 'H', justify: 'CENTER', children: [T(String(g[0]), 26, 700, today ? S.primary : S.onSurface, { line: 34 })] }),
      Frame({ name: 'Label', layout: 'V', children: [T(g[1], 15, 400, S.onSurface, { line: 18 }), T('October 2026', 13, 400, S.onSurfaceVariant, { line: 16 })] }),
    ] });
    kids.push(head);
    evs.forEach(function (e) { kids.push(EventCard(e, 860, false)); });
  });
  var list = Frame({ name: 'Agenda', layout: 'V', gap: 8, children: kids });
  fixLeftRules(list);
  Page({ name: 'Calendar / Agenda', nav: 'calendar', head: CalendarHead('agenda'), pt: 0, children: [CalNav('All events', { noArrows: true }), list] });
}

function buildCalendarAgendaEmpty() {
  Page({ name: 'Calendar / Agenda empty', nav: 'calendar', head: CalendarHead('agenda'), pt: 0, align: 'CENTER', children: [
    CalNav('All events', { noArrows: true }),
    EmptyState('calendar_month', 'No events yet', 'Add your first event to see it here.', Btn('filled', 'New event', { icon: 'add' })),
  ] });
}

function buildEventEditor() {
  var inner = 620 - 48;
  var half = (inner - 12) / 2;
  function chips(list, selected, withIcons) {
    return Frame({ name: 'Chips', layout: 'H', gap: 8, children: list.map(function (l) {
      var sel = l === selected;
      var col = withIcons ? categoryColor(l) : null;
      return Chip(l, withIcons ? { icon: CATEGORY_ICON[l], fill: sel, noCheck: true, selected: sel,
        bg: sel ? mix(col, 0.18, S.surfaceContainerHigh) : undefined, fg: sel ? col : undefined, border: sel ? col : undefined }
        : { selected: sel, icon: l === 'None' ? null : 'repeat' });
    }) });
  }
  var content = Frame({ name: 'Form', layout: 'V', gap: 16, children: [
    Frame({ name: 'Title field', layout: 'V', gap: 6, children: [Field('Title *', 'Team standup', { w: inner, focus: true }),
      FILL(Frame({ name: 'Counter', layout: 'H', justify: 'MAX', children: [T('12/80', 12, 400, S.onSurfaceVariant, { line: 16 })] }))] }),
    Frame({ name: 'When', layout: 'H', gap: 12, children: [
      Field('Date', '10/16/2026', { w: half, trailing: 'calendar_today' }),
      Frame({ name: 'Time', layout: 'V', gap: 6, w: half, children: [FieldLabel('Time'), Frame({ name: 'Row', layout: 'H', gap: 8, align: 'CENTER', children: [
        Field(null, '09:30 AM', { w: half - 8 - 52 - 8 - 56, trailing: 'schedule' }), Switch(false), T('All day', 14, 400, S.onSurface, { line: 20 })] })] }),
    ] }),
    Frame({ name: 'Category', layout: 'V', gap: 6, children: [FieldLabel('Category'), chips(['General', 'Work', 'Personal', 'Urgent'], 'Work', true)] }),
    Frame({ name: 'Repeat', layout: 'V', gap: 6, children: [FieldLabel('Repeat'), chips(['None', 'Daily', 'Weekly', 'Monthly'], 'Weekly', false),
      Field('Ends on', '12/15/2026', { w: inner, trailing: 'calendar_today' })] }),
    Frame({ name: 'Notes', layout: 'V', gap: 6, children: [Field('Notes (optional)', 'Daily sync', { w: inner, h: 96 }),
      FILL(Frame({ name: 'Counter', layout: 'H', justify: 'MAX', children: [T('10/300', 12, 400, S.onSurfaceVariant, { line: 16 })] }))] }),
  ] });
  Page({ name: 'Calendar / Event editor', nav: 'calendar', head: CalendarHead('month'), pt: 0, children: calendarMonthBody(),
    overlay: overlayDialog({ wide: true,
      headRow: Frame({ name: 'Head', layout: 'H', align: 'CENTER', children: [T('Edit Event', 22, 600, S.onSurface, { line: 28 }), Spacer(), IconBtn('close')] }),
      content: content,
      actions: [Btn('text', 'Delete', { icon: 'delete', danger: true }), Spacer(), Btn('text', 'Cancel'), Btn('filled', 'Save', { icon: 'check' })] }) });
}
