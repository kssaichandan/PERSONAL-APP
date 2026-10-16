// =============================================================================
// Website chrome and components
// -----------------------------------------------------------------------------
// One function per recurring element of website/css/app.css, with the same
// sizes, radii and colour roles, so a screen builder reads like the DOM the
// real site renders.
// =============================================================================

var S = null;        // active Material 3 scheme
var IS_DARK = false;
var SCHEMES = null;    // { light, dark } — the Settings theme previews need both

// --- elevation (app.css --shadow-1/2/3) ---------------------------------------
function shadow1() { return [shadow('#000000', 0.12, 2, 1), shadow('#000000', 0.06, 3, 1, 1)]; }
function shadow2() { return [shadow('#000000', 0.10, 6, 2, 2), shadow('#000000', 0.14, 2, 1)]; }
function shadow3() { return [shadow('#000000', 0.18, 28, 8), shadow('#000000', 0.10, 6, 2)]; }

// --- text ---------------------------------------------------------------------
function T(chars, size, weight, color, o) {
  o = o || {};
  return Text(chars, Object.assign({ size: size, weight: weight, color: color }, o));
}

// --- buttons --------------------------------------------------------------------

// .btn .btn-filled / -tonal / -outlined / -text (+ .btn-lg, .btn-danger)
function Btn(kind, label, o) {
  o = o || {};
  var lg = !!o.lg;
  var fg, bg, stroke;
  if (kind === 'filled') { bg = o.danger ? S.error : S.primary; fg = o.danger ? S.onError : S.onPrimary; }
  else if (kind === 'tonal') { bg = S.secondaryContainer; fg = S.onSecondaryContainer; }
  else if (kind === 'outlined') { stroke = S.outline; fg = o.danger ? S.error : S.primary; }
  else { fg = o.danger ? S.error : S.primary; }
  if (o.fg) fg = o.fg;
  var kids = [];
  if (o.icon) kids.push(Icon(o.icon, 20, fg, { fill: o.fill }));
  if (label) kids.push(T(label, lg ? 15 : 14, 600, fg, { line: 20 }));
  var b = Frame({
    name: 'Button / ' + (label || o.icon), layout: 'H', gap: 8, h: lg ? 52 : 42, radius: lg ? 26 : 21,
    px: kind === 'text' ? 14 : (lg ? 26 : 20), align: 'CENTER', justify: 'CENTER',
    fill: bg, stroke: stroke, children: kids,
  });
  if (o.disabled) b.opacity = 0.45;
  return b;
}

// .icon-btn (42 round), .sm (34), .tonal, .filled, [aria-pressed=true]
function IconBtn(name, o) {
  o = o || {};
  var size = o.sm ? 34 : 42;
  var color = o.color || S.onSurfaceVariant, bg;
  if (o.tonal) { bg = S.secondaryContainer; color = S.onSecondaryContainer; }
  if (o.filled) { bg = S.primary; color = S.onPrimary; }
  if (o.pressed) { color = S.primary; bg = mix(S.primary, 0.12, S.surface); }
  var f = Frame({
    name: 'IconButton / ' + name, w: size, h: size, radius: size / 2, layout: 'H', align: 'CENTER', justify: 'CENTER',
    fill: bg, children: [Icon(name, o.sm ? 20 : 24, color, { fill: o.fill })],
  });
  if (o.disabled) f.opacity = 0.38;
  return f;
}

// .chip (+ .selected, .chip-count)
function Chip(label, o) {
  o = o || {};
  var sel = !!o.selected;
  var fg = o.fg || (sel ? S.onSecondaryContainer : S.onSurfaceVariant);
  var kids = [];
  if (sel && !o.noCheck) kids.push(Icon('check', 18, fg));
  else if (o.icon) kids.push(Icon(o.icon, 18, o.iconColor || fg, { fill: o.fill }));
  if (o.habitIcon) kids.push(HabitIcon(o.habitIcon, 18, o.iconColor || fg));
  kids.push(T(label, o.size || 13.5, 550, fg, { line: 18 }));
  if (o.count !== undefined) {
    kids.push(Frame({ name: 'Count', layout: 'H', px: 6, h: 18, radius: 9, align: 'CENTER',
      fill: mix(fg, 0.14, sel ? S.secondaryContainer : S.surface),
      children: [T(String(o.count), 12, 550, fg, { line: 16 })] }));
  }
  return Frame({
    name: 'Chip / ' + label, layout: 'H', gap: 6, h: o.h || 34, px: o.px || 14, radius: RADIUS.chip, align: 'CENTER',
    fill: o.bg || (sel ? S.secondaryContainer : undefined),
    stroke: o.border || (sel ? undefined : S.outlineVariant),
    children: kids,
  });
}

// .segmented (outlined pill with dividers)
function Segmented(options, value, o) {
  o = o || {};
  var segs = [];
  options.forEach(function (opt, i) {
    var sel = opt.value === value;
    var kids = [];
    if (opt.icon) kids.push(Icon(opt.icon, 18, sel ? S.onSecondaryContainer : S.onSurface));
    kids.push(T(opt.label, 13.5, 600, sel ? S.onSecondaryContainer : S.onSurface, { line: 18 }));
    segs.push(Frame({
      name: 'Segment / ' + opt.label, layout: 'H', gap: 6, px: 16, h: 38, align: 'CENTER', justify: 'CENTER',
      fill: sel ? S.secondaryContainer : undefined,
      side: i > 0 ? { color: S.outline, l: 1 } : undefined,
      children: kids,
    }));
  });
  return Frame({ name: 'Segmented', layout: 'H', h: 40, radius: 21, stroke: S.outline, children: segs });
}

// .search
function SearchBox(placeholder, w, value) {
  return Frame({
    name: 'Search', layout: 'H', gap: 8, w: w || 360, h: 48, radius: 24, pl: 16, pr: 8, align: 'CENTER',
    fill: S.surfaceContainerHigh,
    children: [
      Icon('search', 24, S.onSurfaceVariant),
      T(value || placeholder, 15, 400, value ? S.onSurface : S.onSurfaceVariant, { line: 20 }), Spacer(),
      value ? IconBtn('close', { sm: true }) : null,
    ],
  });
}

// .switch (52 x 32)
function Switch(on, o) {
  o = o || {};
  var track = Frame({
    name: 'Switch', w: 52, h: 32, radius: 16,
    fill: on ? S.primary : S.surfaceContainerHighest, stroke: on ? S.primary : S.outline, strokeWeight: 2,
  });
  var size = on ? 24 : 16;
  var thumb = Circle({ name: 'Thumb', size: size, fill: on ? S.onPrimary : S.outline });
  track.appendChild(thumb);
  thumb.x = on ? 24 : 6;
  thumb.y = (32 - size) / 2;
  if (o.disabled) track.opacity = 0.45;
  return track;
}

// .badge
function Badge(label, o) {
  o = o || {};
  var fg = o.fg || S.onSurfaceVariant;
  return Frame({
    name: 'Badge / ' + label, layout: 'H', gap: 4, h: 24, px: 9, radius: 12, align: 'CENTER',
    fill: o.bg || S.surfaceContainerHigh, stroke: o.border,
    children: [o.icon ? Icon(o.icon, 14, fg, { fill: o.fill !== false }) : null, T(label, 12, 650, fg, { line: 16 })],
  });
}

// .banner (+ .warn)
function Banner(text, o) {
  o = o || {};
  var bg = o.warn ? S.errorContainer : S.secondaryContainer;
  var fg = o.warn ? S.onErrorContainer : S.onSecondaryContainer;
  return Frame({
    name: 'Banner', layout: 'H', gap: 12, pl: 16, pr: 12, py: 10, radius: 16, align: 'CENTER', w: o.w, fill: bg,
    children: [Icon(o.icon || 'info', 20, fg), T(text, 14, 400, fg, { w: o.w ? o.w - 16 - 12 - 20 - 36 - (o.action ? 80 : 0) : undefined, line: 20 }), Spacer(),
      o.action ? Btn('text', o.action) : null],
  });
}

// .progress
function Progress(w, value, o) {
  o = o || {};
  var h = o.h || 8;
  var bar = Frame({ name: 'Progress', w: w, h: h, radius: h / 2, fill: o.track || S.surfaceContainerHighest });
  if (value > 0) {
    var fill = Rect({ name: 'Value', w: Math.max(h, w * Math.min(1, value)), h: h, radius: h / 2, fill: o.color || S.primary });
    bar.appendChild(fill);
    fill.x = 0; fill.y = 0;
  }
  return bar;
}

// .card
function Card(o) {
  return Frame({
    name: o.name || 'Card', layout: o.layout || 'V', gap: o.gap || 0, w: o.w, h: o.h,
    padding: o.padding !== undefined ? o.padding : 18, px: o.px, py: o.py, pt: o.pt, pb: o.pb, pl: o.pl, pr: o.pr,
    justify: o.justify, align: o.align,
    fill: o.fill || S.surfaceContainerLow, radius: o.radius !== undefined ? o.radius : RADIUS.card,
    stroke: o.stroke === false ? undefined : (o.stroke || S.outlineVariant), effects: o.effects,
    children: o.children,
  });
}

// .card-title
function CardTitle(icon, title, extra) {
  return Frame({ name: 'Card title', layout: 'H', gap: 8, align: 'CENTER', pb: 12,
    children: [icon ? Icon(icon, 24, S.onSurface) : null, T(title, 16, 650, S.onSurface, { line: 22 })].concat(extra || []) });
}

// .empty / .empty-icon
function EmptyState(icon, title, body, action, o) {
  o = o || {};
  var small = !!o.small;
  return Frame({
    name: 'Empty state', layout: 'V', gap: 10, align: 'CENTER', w: o.w || 460, pt: small ? 20 : 56, pb: small ? 20 : 56, px: 20,
    children: [
      Frame({ name: 'Empty icon', w: small ? 64 : 96, h: small ? 64 : 96, radius: small ? 22 : 32, layout: 'H', align: 'CENTER', justify: 'CENTER',
        fill: S.primaryContainer, children: [Icon(icon, small ? 32 : 48, S.onPrimaryContainer, { fill: true })] }),
      T(title, small ? 16 : 20, 600, S.onSurface, { align: 'CENTER', w: (o.w || 460) - 40, line: small ? 22 : 26 }),
      body ? T(body, 15, 400, S.onSurfaceVariant, { align: 'CENTER', w: (o.w || 460) - 40 }) : null,
      action ? Gap(10) : null,
      action || null,
    ],
  });
}

// --- page chrome ------------------------------------------------------------------

var NAV = [
  { id: 'notes', label: 'Notes', icon: 'description' },
  { id: 'habits', label: 'Habits', icon: 'check_circle' },
  { id: 'calendar', label: 'Calendar', icon: 'calendar_month' },
  { id: 'calculator', label: 'Calculator', icon: 'calculate' },
  { id: 'life', label: 'Life', icon: 'hourglass' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

// The app icon: a purple tile holding a white notepad (assets/icon/icon.png).
function AppLogo(size) {
  var tile = Frame({ name: 'App icon', w: size, h: size, radius: size * 0.3, fill: '#6750A4' });
  var pad = Rect({ name: 'Notepad', w: size * 0.46, h: size * 0.44, radius: size * 0.05, fill: '#FFFFFF' });
  tile.appendChild(pad); pad.x = size * 0.27; pad.y = size * 0.32;
  var pin = Rect({ name: 'Pin', w: Math.max(1, size * 0.04), h: size * 0.12, fill: '#FFFFFF' });
  tile.appendChild(pin); pin.x = size * 0.48; pin.y = size * 0.2;
  for (var i = 0; i < 4; i++) {
    var line = Rect({ name: 'Rule', w: size * 0.34, h: Math.max(1, size * 0.02), fill: '#B9A8E0' });
    tile.appendChild(line); line.x = size * 0.33; line.y = size * (0.42 + i * 0.07);
  }
  return tile;
}

// <nav class="nav"> on desktop: brand, six destinations, footer note.
function Sidebar(active) {
  var items = NAV.map(function (n) {
    var on = n.id === active;
    var fg = on ? S.onSecondaryContainer : S.onSurfaceVariant;
    return (Frame({
      name: 'Nav / ' + n.label, layout: 'H', gap: 14, w: NAV_W - 24, h: 52, px: 16, radius: 26, align: 'CENTER',
      fill: on ? S.secondaryContainer : undefined,
      children: [Icon(n.icon, 24, fg, { fill: on }), T(n.label, 14.5, on ? 650 : 500, fg, { line: 20 })],
    }));
  });
  var brand = Frame({
    name: 'Brand', layout: 'H', gap: 12, w: NAV_W - 24, align: 'CENTER', pl: 12, pr: 12, pt: 6, pb: 22,
    children: [AppLogo(40), Frame({ name: 'Brand text', layout: 'V', children: [
      T('Personal App', 17, 700, S.onSurface, { line: 24 }),
      T('Your offline hub', 12, 400, S.onSurfaceVariant, { line: 17 }),
    ] })],
  });
  var foot = Frame({
    name: 'Nav footer', layout: 'H', gap: 8, w: NAV_W - 24, align: 'CENTER', pl: 14, pr: 14, pt: 12, pb: 4,
    children: [Icon('lock', 18, S.onSurfaceVariant), T('Offline · data stays on this device', 12, 400, S.onSurfaceVariant, { w: 178, line: 17 })],
  });
  return Frame({
    name: 'Sidebar', layout: 'V', gap: 2, w: NAV_W, h: BOARD.h, px: 12, py: 16,
    fill: S.surfaceContainerLow, side: { color: S.outlineVariant, r: 1 },
    children: [brand].concat(items).concat([Spacer(), foot]),
  });
}

// <header class="view-head">: title on the left, actions pushed right.
function ViewHead(title, o) {
  o = o || {};
  var titleNode = Frame({ name: 'View title', layout: 'H', gap: 10, align: 'CENTER', children: [
    T(title, 26, 700, S.onSurface, { line: 38 }),
    o.count !== undefined ? T(String(o.count), 14, 500, S.onSurfaceVariant, { line: 20 }) : null,
  ] });
  return Frame({
    name: 'View head', layout: 'H', gap: 12, w: MAIN_W, h: o.h, pl: PAGE_GUTTER, pr: PAGE_GUTTER, pt: 18, pb: 14, align: 'CENTER',
    fill: o.fill || S.surface,
    children: (o.leading || []).concat([titleNode, Spacer()]).concat(o.actions || []),
  });
}

// A selection-mode header (notes and habits) — secondary container tint.
function SelectionHead(count, actions) {
  return Frame({
    name: 'View head (selecting)', layout: 'H', gap: 12, w: MAIN_W, h: 80, pl: PAGE_GUTTER, pr: PAGE_GUTTER, pt: 18, pb: 14, align: 'CENTER',
    fill: mix(S.secondaryContainer, 0.92, S.surface),
    children: [IconBtn('close'), T(count + ' selected', 26, 700, S.onSurface, { line: 38 }), Spacer()].concat(actions),
  });
}

// --- boards -----------------------------------------------------------------------

var BUILT = [];
var CURRENT_GROUP = 'Screens';
var CURRENT_SCREEN = null;
function setGroup(name) { CURRENT_GROUP = name; }
function setScreen(id) { CURRENT_SCREEN = id; }
function placeFrame(frame) { BUILT.push({ frame: frame, group: CURRENT_GROUP, screen: CURRENT_SCREEN }); }

// A 1440 x 900 desktop page: sidebar + main column. `head` stays pinned (the
// header is sticky on the site); `children` are the scrolling body, shifted up
// by `scroll` px for boards that show a later part of a long page.
function Page(o) {
  var body = Frame({
    name: 'View body', layout: 'V', gap: o.gap || 0, w: MAIN_W,
    pl: PAGE_GUTTER, pr: PAGE_GUTTER, pt: o.pt !== undefined ? o.pt : 4, pb: 40, align: o.align,
    fill: S.surface, clip: false, children: o.children,
  });
  var scrollArea = Frame({ name: 'Scroll area', w: MAIN_W, h: BOARD.h, fill: S.surface, clip: true });
  var headH = o.head ? o.head.height : 0;
  scrollArea.appendChild(body);
  body.x = 0;
  body.y = headH - (o.scroll || 0);
  if (o.head) {
    // Appended last so the sticky header stays on top of the scrolled body.
    scrollArea.appendChild(o.head);
    o.head.x = 0; o.head.y = 0;
  }

  var main = Frame({ name: 'Main', w: MAIN_W, h: BOARD.h, fill: S.surface, clip: true });
  main.appendChild(scrollArea);
  scrollArea.x = 0; scrollArea.y = 0;

  var board = Frame({ name: o.name, w: BOARD.w, h: BOARD.h, layout: 'H', fill: S.surface, clip: true,
    children: [Sidebar(o.nav), main] });
  if (o.overlay) o.overlay(board);
  placeFrame(board);
  return board;
}

// Modal layers drawn over a page --------------------------------------------------

function Scrim(board) {
  return place(board, Rect({ name: 'Scrim', w: BOARD.w, h: BOARD.h, fill: '#000000', fillOpacity: 0.36 }), 0, 0);
}

// .dialog: 460 wide (620 with .wide), 28 radius, centred.
function DialogBox(o) {
  var w = o.wide ? 620 : (o.w || 460);
  var inner = w - 48;
  var kids = [];
  if (o.headRow) kids.push(FILL(o.headRow));
  if (o.icon) kids.push(FILL(Frame({ name: 'Dialog icon', layout: 'H', justify: 'CENTER', pb: 14,
    children: [Icon(o.icon, 36, o.iconColor || S.secondary, { fill: true })] })));
  if (o.title) kids.push(T(o.title, 22, 600, S.onSurface, { w: inner, line: 28, align: o.icon ? 'CENTER' : 'LEFT' }));
  if (o.title && (o.body || o.content)) kids.push(Gap(12));
  if (o.body) kids.push(T(o.body, 14.5, 400, S.onSurfaceVariant, { w: inner, line: 21 }));
  if (o.content) { if (o.body) kids.push(Gap(8)); kids.push(o.content); }
  if (o.actions) {
    kids.push(Gap(22));
    kids.push(FILL(Frame({ name: 'Dialog actions', layout: 'H', gap: 8, justify: 'MAX', align: 'CENTER', children: o.actions })));
  }
  return Frame({ name: 'Dialog', layout: 'V', w: w, padding: 24, radius: RADIUS.sheet, fill: S.surfaceContainerHigh,
    effects: shadow3(), children: kids });
}
function overlayDialog(o) {
  return function (board) {
    Scrim(board);
    var d = DialogBox(o);
    place(board, d, Math.round((BOARD.w - d.width) / 2), Math.round((BOARD.h - d.height) / 2));
  };
}

// .panel: full-height sheet sliding in from the right edge.
function overlayPanel(w, build) {
  return function (board) {
    Scrim(board);
    var panel = Frame({ name: 'Panel', layout: 'V', w: w, h: BOARD.h, fill: S.surface, radiusLeft: RADIUS.sheet,
      effects: shadow3(), clip: true, children: build(w) });
    place(board, panel, BOARD.w - w, 0);
  };
}
function PanelHead(children) {
  return FILL(Frame({ name: 'Panel head', layout: 'H', gap: 4, px: 12, py: 10, align: 'CENTER',
    side: { color: S.outlineVariant, b: 1 }, children: children }));
}

// .menu: anchored pop-up list.
function MenuBox(items, o) {
  o = o || {};
  var w = o.w || 240;
  var rows = items.map(function (it) {
    if (it.divider) return FILL(Frame({ name: 'Divider', h: 13, layout: 'V', justify: 'CENTER', children: [FILL(Rect({ name: 'Rule', w: w, h: 1, fill: S.outlineVariant }))] }));
    if (it.header) return FILL(Frame({ name: 'Menu header', layout: 'H', px: 16, pt: 8, pb: 4, children: [T(it.header.toUpperCase(), 12, 700, S.onSurfaceVariant, { tracking: 0.7, line: 16 })] }));
    var fg = it.danger ? S.error : S.onSurface;
    return FILL(Frame({ name: 'Menu item / ' + it.label, layout: 'H', gap: 12, h: 44, px: 16, align: 'CENTER',
      fill: it.hover ? mix(S.onSurface, 0.08, S.surfaceContainer) : undefined,
      children: [it.icon ? Icon(it.icon, 20, it.danger ? S.error : (it.color || S.onSurfaceVariant), { fill: it.fill }) : Gap(20, true),
        T(it.label, 14, 400, fg, { line: 20 }), Spacer(), it.checked ? Icon('check', 20, S.primary) : null] }));
  });
  return Frame({ name: 'Menu', layout: 'V', w: w, py: 6, radius: 14, fill: S.surfaceContainer, effects: shadow3(), children: rows });
}

// .snackbar
function Snackbar(text, o) {
  o = o || {};
  return Frame({ name: 'Snackbar', layout: 'H', gap: 10, w: 560, h: 52, pl: 16, pr: 8, radius: 16, align: 'CENTER',
    fill: S.inverseSurface, effects: shadow3(),
    children: [o.icon ? Icon(o.icon, 20, S.inversePrimary, { fill: true }) : null, T(text, 14, 400, S.onInverseSurface, { line: 20 }), Spacer(),
      o.action ? T(o.action, 14, 700, S.inversePrimary, { line: 20 }) : null, Gap(8, true), Icon('close', 20, S.onInverseSurface, { opacity: 0.7 }), Gap(8, true)] });
}
function placeSnackbar(board, snack) {
  place(board, snack, NAV_W + Math.round((MAIN_W - 560) / 2), BOARD.h - 24 - 52);
}

// Form field: label above an outlined input (.field)
function Field(label, value, o) {
  o = o || {};
  var w = o.w;
  var input = Frame({ name: 'Input', layout: 'H', gap: 8, h: o.h || 48, px: 14, py: o.h ? 11 : 0, radius: RADIUS.input,
    align: o.h ? 'MIN' : 'CENTER', fill: S.surfaceContainerLowest,
    stroke: o.focus ? S.primary : (o.error ? S.error : S.outline), strokeWeight: o.focus || o.error ? 2 : 1,
    children: [T(value || o.placeholder || '', 15, 400, value ? S.onSurface : S.onSurfaceVariant, { line: 20 }), Spacer(),
      o.trailing ? Icon(o.trailing, 20, S.onSurface) : null] });
  return Frame({ name: 'Field / ' + (label || value), layout: 'V', gap: 6, w: w, children: [
    label ? T(label, 13, 600, S.onSurfaceVariant, { line: 18 }) : null,
    FILL(input),
    o.help ? T(o.help, 12, 400, o.error ? S.error : S.onSurfaceVariant, { line: 16 }) : null,
  ] });
}
function FieldLabel(text) { return T(text, 13, 600, S.onSurfaceVariant, { line: 18 }); }
