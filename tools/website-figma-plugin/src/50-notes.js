// =============================================================================
// Notes  (website/js/views/notes.js)
// =============================================================================

// The sample notes shown on the boards (the same set the website was tested with).
var NOTES = [
  { title: 'Weekly groceries', preview: 'Milk\nEggs\nBread', pinned: true, fav: true, reminder: true, color: '#FFCDD2', date: 'Yesterday', words: 3 },
  { title: 'Project ideas', preview: 'Build a habit dashboard with charts\nTry dark mode first\nShip it\nQuote of the day', priority: 3, date: 'Today 9:41 AM', words: 16 },
  { title: 'Meeting notes', preview: 'Agenda\nBudget\nHiring', priority: 2, fav: true, color: '#BBDEFB', date: 'Oct 14', words: 3 },
  { title: 'Untitled Note', preview: 'A note without a title but with a long body of text that should wrap nicely in the card preview and get clamped after a few lines so the grid stays tidy and readable.', priority: 1, color: '#D7CCC8', date: 'Oct 10', words: 34 },
];

var GRID_COLS = 4;
var GRID_GAP = 14;
var GRID_CARD_W = (CONTENT_W - GRID_GAP * (GRID_COLS - 1)) / GRID_COLS;

// rgba(color, alpha) over the card's own surface, as the site paints it.
function noteFill(color, editor) {
  var a = editor ? (IS_DARK ? 0.22 : 0.35) : (IS_DARK ? 0.25 : 0.4);
  return mix(color, a, editor ? S.surface : S.surfaceContainerLowest);
}

function NoteCard(n, o) {
  o = o || {};
  var w = o.w || GRID_CARD_W;
  var inner = w - 30;
  var badges = [];
  if (n.pinned) badges.push(Badge('Pinned', { icon: 'keep' }));
  if (n.priority) {
    var st = priorityStyle(n.priority);
    badges.push(Badge(st.label, { icon: st.icon, fg: st.fg, bg: st.bg, border: st.border }));
  }
  var top = Frame({ name: 'Card top', layout: 'H', gap: 6, w: inner, h: 34, align: 'CENTER', children: badges.concat([
    Spacer(),
    n.reminder ? Icon('notifications_active', 18, S.primary, { fill: true }) : null,
    Frame({ name: 'Star', w: 32, h: 32, layout: 'H', align: 'CENTER', justify: 'CENTER',
      children: [Icon('star', 20, n.fav ? '#F9A825' : S.outline, { fill: !!n.fav })] }),
    o.menuOpen ? IconBtn('more_vert', { sm: true, pressed: false }) : Gap(34, true),
  ]) });
  var foot = Frame({ name: 'Card foot', layout: 'H', gap: 6, align: 'CENTER', pt: 4, children: [
    n.color ? Circle({ name: 'Colour dot', size: 12, fill: n.color, stroke: '#000000', strokeOpacity: 0.18 }) : null,
    T(n.date, 12, 400, S.onSurfaceVariant, { line: 17 }), T('·', 12, 400, S.onSurfaceVariant, { line: 17 }),
    T(n.words + ' words', 12, 400, S.onSurfaceVariant, { line: 17 }),
  ] });
  var card = Frame({
    name: 'Note card / ' + n.title, layout: 'V', gap: 6, w: w, pt: 14, pr: 14, pb: 12, pl: 16, radius: RADIUS.card,
    fill: o.selected ? S.secondaryContainer : (n.color ? noteFill(n.color) : S.surfaceContainerLowest),
    stroke: o.selected ? S.primary : (n.color ? mix(n.color, 0.9, S.surfaceContainerLowest) : S.outlineVariant),
    strokeWeight: o.selected ? 2 : 1,
    effects: o.hover ? shadow2() : undefined,
    children: [
      top,
      T(n.title, 16.5, 650, S.onSurface, { w: inner, maxLines: 2, line: 21.5 }),
      T(n.preview, 14, 400, S.onSurfaceVariant, { w: inner, maxLines: o.list ? 2 : 5, line: 20.3 }),
      foot,
    ],
  });
  if (!o.list && card.height < 168) {
    // min-height: 168px on grid cards
    card.resize(w, 168);
    card.primaryAxisSizingMode = 'FIXED';
  }
  if (o.select !== undefined) {
    var box = Frame({ name: 'Select', w: 28, h: 28, radius: 14, layout: 'H', align: 'CENTER', justify: 'CENTER', fill: S.surface,
      effects: shadow1(), children: [Icon(o.select ? 'check_circle' : 'radio_button_unchecked', 24, o.select ? S.primary : S.outline, { fill: o.select })] });
    return { card: card, box: box };
  }
  return card;
}

// Cards in rows of four; a grid item keeps its own height (align-items: start).
function NotesGrid(cards) {
  var rows = [];
  for (var i = 0; i < cards.length; i += GRID_COLS) {
    rows.push(Frame({ name: 'Grid row', layout: 'H', gap: GRID_GAP, align: 'MIN', clip: false, children: cards.slice(i, i + GRID_COLS) }));
  }
  return Frame({ name: 'Notes grid', layout: 'V', gap: GRID_GAP, w: CONTENT_W, clip: false, children: rows });
}

function NotesHead(o) {
  o = o || {};
  var trash = Frame({ name: 'Trash button', w: 42, h: 42, children: [] });
  var tb = IconBtn('delete');
  trash.appendChild(tb); tb.x = 0; tb.y = 0;
  var dot = Frame({ name: 'Dot badge', h: 18, layout: 'H', px: 5, radius: 9, align: 'CENTER', justify: 'CENTER', fill: S.error,
    children: [T('1', 11, 700, S.onError, { line: 14 })] });
  trash.appendChild(dot); dot.x = 42 - 2 - dot.width; dot.y = 3;
  trash.clipsContent = false;
  return ViewHead('Notes', { count: o.count, actions: [
    SearchBox('Search notes by title or content...', 360, o.search),
    IconBtn(o.list ? 'grid_view' : 'view_list'),
    trash,
    IconBtn('more_vert', { pressed: !!o.moreOpen }),
    Btn('filled', 'New note', { icon: 'add' }),
  ] });
}

function NotesChips(o) {
  o = o || {};
  var c = o.empty ? [['All', 0, 'description']] : [['All', 4, 'description'], ['Favorites', 2, 'star'], ['Reminders', 1, 'notifications_active'], ['Priority', 2, 'local_fire_department'], ['Archived', 1, 'archive']];
  return Frame({ name: 'Filter chips', layout: 'H', gap: 8, pb: 18, children: c.map(function (d, i) {
    return Chip(d[0], { selected: i === 0, icon: d[2], fill: i === 0, noCheck: true, count: d[1] });
  }) });
}

function Hint(text, w, pt) {
  return Frame({ name: 'Hint', layout: 'H', w: w || CONTENT_W, justify: 'CENTER', pt: pt === undefined ? 22 : pt, children: [T(text, 12.5, 400, S.onSurfaceVariant, { line: 18 })] });
}

function notesGridBody(o) {
  o = o || {};
  var cards = NOTES.map(function (n, i) {
    var sel = o.selected ? o.selected.indexOf(i) !== -1 : undefined;
    if (o.selected) {
      var r = NoteCard(n, { select: sel, selected: sel });
      var wrap = Frame({ name: 'Card wrap', w: GRID_CARD_W, children: [] });
      wrap.clipsContent = false;
      wrap.appendChild(r.card); r.card.x = 0; r.card.y = 0;
      wrap.resize(GRID_CARD_W, r.card.height);
      wrap.appendChild(r.box); r.box.x = -9; r.box.y = -9;
      return wrap;
    }
    return NoteCard(n, { menuOpen: o.menuOn === i, hover: o.menuOn === i });
  });
  return [NotesChips(), NotesGrid(cards), o.selected ? null : Hint('Tip: Ctrl+click or use the circle to select several notes. Press / to search.')];
}

function buildNotesGrid() {
  Page({ name: 'Notes / Grid', nav: 'notes', head: NotesHead({ count: 4 }), pt: 0, children: notesGridBody() });
}

function buildNotesList() {
  var cards = NOTES.map(function (n) { return NoteCard(n, { w: 980, list: true }); });
  Page({ name: 'Notes / List', nav: 'notes', head: NotesHead({ count: 4, list: true }), pt: 0, children: [
    NotesChips(),
    Frame({ name: 'Notes list', layout: 'V', gap: 10, children: cards }),
    Hint('Tip: Ctrl+click or use the circle to select several notes. Press / to search.', 980),
  ] });
}

function buildNotesEmpty() {
  Page({ name: 'Notes / Empty', nav: 'notes', head: NotesHead({}), pt: 0, align: 'CENTER', children: [
    FILL(NotesChips({ empty: true })),
    EmptyState('description', 'No notes yet', 'Capture your thoughts, ideas, checklists, and memories all in one place.',
      Btn('filled', 'Create First Note', { icon: 'add', lg: true })),
  ] });
}

function buildNotesSelection() {
  Page({ name: 'Notes / Selection', nav: 'notes', pt: 0,
    head: SelectionHead(2, [Btn('text', 'Select all', { icon: 'select_all' }), Btn('tonal', 'Move to trash', { icon: 'delete' })]),
    children: notesGridBody({ selected: [0, 3] }) });
}

function buildNotesCardMenu() {
  Page({ name: 'Notes / Card menu', nav: 'notes', head: NotesHead({ count: 4 }), pt: 0, children: notesGridBody({ menuOn: 1 }),
    overlay: function (board) {
      var menu = MenuBox([
        { label: 'Open', icon: 'edit' }, { label: 'Pin', icon: 'keep' }, { label: 'Add to favorites', icon: 'star', hover: true },
        { label: 'Change color', icon: 'palette' }, { label: 'Priority: High Priority', icon: 'flag' }, { label: 'Set reminder', icon: 'notifications' },
        { label: 'Duplicate', icon: 'content_copy' }, { label: 'Copy as text', icon: 'share' }, { label: 'Archive', icon: 'archive' },
        { label: 'Select', icon: 'check_circle' }, { divider: true }, { label: 'Move to trash', icon: 'delete', danger: true },
      ], { w: 240 });
      // Anchored under the second card's menu button, right-aligned to it.
      var btnRight = NAV_W + PAGE_GUTTER + GRID_CARD_W * 2 + GRID_GAP - 14;
      place(board, menu, Math.round(btnRight - 240), 80 + 34 + 18 + 14 + 34 + 4);
    } });
}

// --- note editor panel ------------------------------------------------------------

function ToolButton(icon, pressed) {
  return IconBtn(icon, { sm: true, pressed: pressed });
}
function ToolSep() { return Rect({ name: 'Separator', w: 1, h: 22, fill: S.outlineVariant }); }

function ChecklistLine(text, checked) {
  var box = Frame({ name: 'Checkbox', w: 18, h: 18, radius: 5, layout: 'H', align: 'CENTER', justify: 'CENTER',
    fill: checked ? S.primary : undefined, stroke: checked ? S.primary : S.outline, strokeWeight: 2,
    children: checked ? [Icon('check', 14, S.onPrimary)] : [] });
  var label = T(text, 16, 400, checked ? S.onSurfaceVariant : S.onSurface, { line: 25.6 });
  if (checked) label.textDecoration = 'STRIKETHROUGH';
  return Frame({ name: 'Checklist item', layout: 'H', gap: 12, pl: 2, align: 'CENTER', children: [box, label] });
}

function buildNoteEditor() {
  var n = NOTES[0];
  Page({ name: 'Notes / Editor panel', nav: 'notes', head: NotesHead({ count: 4 }), pt: 0, children: notesGridBody(),
    overlay: overlayPanel(860, function (w) {
      var bodyW = w - 48;
      return [
        Frame({ name: 'Panel head', layout: 'H', gap: 4, w: w, px: 12, py: 10, align: 'CENTER', fill: noteFill(n.color, true), children: [
          IconBtn('arrow_back'), Gap(6, true), T('Edit Note', 18, 600, S.onSurface, { line: 26 }), Spacer(),
          IconBtn('star', { pressed: true, fill: true }), IconBtn('palette'), IconBtn('notifications'), IconBtn('more_vert'),
          Btn('filled', 'Save', { icon: 'check' }),
        ] }),
        BOTH(Frame({ name: 'Panel body', layout: 'V', gap: 8, px: 24, pt: 6, pb: 20, fill: noteFill(n.color, true), children: [
          Frame({ name: 'Meta', layout: 'H', gap: 6, children: [Badge('Pinned', { icon: 'keep' })] }),
          Frame({ name: 'Title', layout: 'H', w: bodyW, h: 46, align: 'CENTER', children: [T(n.title, 28, 700, S.onSurface, { line: 40 })] }),
          Frame({ name: 'Toolbar', layout: 'H', gap: 2, w: bodyW, px: 6, py: 4, radius: 16, align: 'CENTER',
            fill: mix(S.surfaceContainerHigh, 0.85, noteFill(n.color, true)), children: [
              ToolButton('undo'), ToolButton('redo'), ToolSep(),
              ToolButton('format_bold'), ToolButton('format_italic'), ToolButton('format_underlined'), ToolButton('format_strikethrough'), ToolSep(),
              ToolButton('format_list_numbered'), ToolButton('format_list_bulleted'), ToolButton('checklist', true), ToolButton('format_quote'), ToolSep(),
              ToolButton('format_clear'),
            ] }),
          Frame({ name: 'Editor', layout: 'V', gap: 2, pt: 10, children: [
            ChecklistLine('Milk', true), ChecklistLine('Eggs', false), ChecklistLine('Bread', false),
          ] }),
        ] })),
        (Frame({ name: 'Reminder bar', layout: 'H', gap: 8, w: w, px: 16, py: 6, align: 'CENTER', fill: mix(S.primaryContainer, 0.55, S.surface), children: [
          Icon('notifications', 16, S.onSurface, { fill: true }), T('Reminder: Oct 17, 2026 at 10:00 AM', 13, 400, S.onSurface, { line: 19 }), Spacer(), IconBtn('close', { sm: true }),
        ] })),
        (Frame({ name: 'Note footer', layout: 'H', gap: 14, w: w, px: 24, py: 10, align: 'CENTER', fill: noteFill(n.color, true),
          side: { color: S.outlineVariant, t: 1 }, children: [
            T('3 words', 12.5, 400, S.onSurfaceVariant, { line: 18 }), T('Saved', 12.5, 600, S.primary, { line: 18 }), Spacer(),
            T('Created: Oct 13, 2026 · 10:00 AM', 12.5, 400, S.onSurfaceVariant, { line: 18 }),
          ] })),
      ];
    }) });
}

function buildNotesTrash() {
  Page({ name: 'Notes / Trash panel', nav: 'notes', head: NotesHead({ count: 4 }), pt: 0, children: notesGridBody(),
    overlay: overlayPanel(520, function (w) {
      function row(title, when, preview) {
        return FILL(Frame({ name: 'Trash row / ' + title, layout: 'H', gap: 6, px: 4, py: 12, align: 'CENTER', side: { color: S.outlineVariant, b: 1 }, children: [
          GROW(Frame({ name: 'Text', layout: 'V', children: [T(title, 15, 700, S.onSurface, { line: 22 }), T(when, 12, 400, S.onSurfaceVariant, { line: 17 }),
            T(preview, 13, 400, S.onSurfaceVariant, { line: 19, w: w - 48 - 8 - 84 - 12, maxLines: 1 })] })),
          IconBtn('restore_from_trash'), IconBtn('delete_forever', { color: S.error }),
        ] }));
      }
      return [
        PanelHead([IconBtn('close'), Gap(6, true), T('Trash', 18, 600, S.onSurface, { line: 26 }), Spacer(), Btn('text', 'Empty Trash', { danger: true })]),
        FILL(Frame({ name: 'Panel body', layout: 'V', px: 24, py: 20, children: [
          row('Trashed note', 'Deleted Yesterday', 'Gone'),
          row('Old shopping list', 'Deleted Oct 12', 'Paper towels, soap, coffee beans'),
        ] })),
      ];
    }) });
}

function buildNoteColorDialog() {
  Page({ name: 'Notes / Colour dialog', nav: 'notes', head: NotesHead({ count: 4 }), pt: 0, children: notesGridBody(),
    overlay: overlayDialog({ title: 'Note Color', content: (function () {
      var sw = [Frame({ name: 'Swatch / none', w: 44, h: 44, radius: 22, layout: 'H', align: 'CENTER', justify: 'CENTER', fill: S.surfaceContainerLowest,
        stroke: '#000000', strokeOpacity: 0.12, children: [Icon('format_clear', 20, S.onSurfaceVariant)] })];
      NOTE_COLORS.forEach(function (c, i) {
        var sel = i === 0;
        sw.push(Frame({ name: 'Swatch / ' + c, w: 44, h: 44, radius: 22, layout: 'H', align: 'CENTER', justify: 'CENTER', fill: c,
          stroke: sel ? S.onSurface : '#000000', strokeOpacity: sel ? 1 : 0.12, strokeWeight: sel ? 2 : 1,
          children: sel ? [Icon('check', 20, '#1B1B1B')] : [] }));
      });
      return Frame({ name: 'Swatches', layout: 'V', gap: 10, children: [
        Frame({ name: 'Row', layout: 'H', gap: 10, children: sw.slice(0, 7) }),
        Frame({ name: 'Row', layout: 'H', gap: 10, children: sw.slice(7) }),
      ] });
    })(), actions: [Btn('text', 'Cancel'), Btn('filled', 'Apply')] }) });
}

function buildNotePriorityDialog() {
  var opts = [
    { v: 0, label: 'No Priority', desc: 'Standard priority', icon: 'remove' },
    { v: 1, label: 'Low Priority', desc: 'Nice to have / Low urgency', icon: 'arrow_downward' },
    { v: 2, label: 'Medium Priority', desc: 'Important but not urgent', icon: 'bolt' },
    { v: 3, label: 'High Priority', desc: 'Requires immediate attention', icon: 'local_fire_department' },
  ];
  Page({ name: 'Notes / Priority dialog', nav: 'notes', head: NotesHead({ count: 4 }), pt: 0, children: notesGridBody(),
    overlay: overlayDialog({ title: 'Set Priority', content: Frame({ name: 'Options', layout: 'V', gap: 6, w: 412, children: opts.map(function (p) {
      var st = p.v ? priorityStyle(p.v) : null;
      var sel = p.v === 3;
      return FILL(Frame({ name: 'Option / ' + p.label, layout: 'H', gap: 14, px: 12, py: 10, radius: 16, align: 'CENTER',
        fill: sel ? mix(S.primary, 0.08, S.surfaceContainerHigh) : undefined, stroke: sel ? S.primary : undefined, children: [
          Frame({ name: 'Option icon', w: 40, h: 40, radius: 12, layout: 'H', align: 'CENTER', justify: 'CENTER', fill: st ? st.bg : S.surfaceContainerHighest,
            children: [Icon(p.icon, 22, st ? st.fg : S.onSurface, { fill: true })] }),
          GROW(Frame({ name: 'Option text', layout: 'V', children: [T(p.label, 15, 700, S.onSurface, { line: 22 }), T(p.desc, 13, 400, S.onSurfaceVariant, { line: 19 })] })),
          sel ? Icon('check', 24, S.primary) : null,
        ] }));
    }) }), actions: [Btn('text', 'Cancel')] }) });
}
