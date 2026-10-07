// =============================================================================
// Shared chrome and reusable pieces
// -----------------------------------------------------------------------------
// One function per recurring widget in the app, so a screen builder below is
// mostly a list of these rather than a wall of frame properties.
// =============================================================================

var S = null;       // active ColorScheme, set by buildAll()
var IS_DARK = false;

function oa() { return outlineAlpha(IS_DARK); }

// --- device chrome -----------------------------------------------------------

function StatusBar() {
  return Frame({
    name: 'Status bar', w: DEVICE.w, h: STATUS_H, layout: 'H', px: 18, align: 'CENTER',
    fill: S.surface, gap: 6,
    children: [
      Text('9:41', { size: 12, weight: 600, color: S.onSurface }),
      Spacer(),
      Icon('notifications', 12, S.onSurface),
      Text('100%', { size: 11, weight: 500, color: S.onSurface }),
    ],
  });
}

// appBarTheme: surface background, 20/w700 title, onSurface icons.
function AppBar(title, opts) {
  opts = opts || {};
  var leading = opts.leading
    ? [Frame({ name: 'Leading', w: 48, h: 48, layout: 'H', justify: 'CENTER', align: 'CENTER',
               children: [Icon(opts.leading, 24, S.onSurface)] })]
    : [Frame({ name: 'Spacer', w: 8, h: 48 })];

  var actions = (opts.actions || []).map(function (name) {
    return Frame({ name: 'Action', w: 48, h: 48, layout: 'H', justify: 'CENTER', align: 'CENTER',
                   children: [Icon(name, 24, S.onSurface)] });
  });
  if (!actions.length) actions.push(Frame({ name: 'Spacer', w: 8, h: 48 }));

  var titleNode = opts.titleNode || Text(title, {
    size: 20, weight: 700, line: 28, tracking: -0.3, color: S.onSurface,
  });

  return Frame({
    name: 'AppBar', w: DEVICE.w, h: APPBAR_H, layout: 'H', align: 'CENTER', fill: S.surface,
    children: leading.concat([
      GROW(Frame({ name: 'Title', h: 48, layout: 'H', justify: 'CENTER', align: 'CENTER',
                   children: [titleNode] })),
    ]).concat(actions),
  });
}

var NAV_ITEMS = [
  { label: 'Notes', icon: 'description' },
  { label: 'Habits', icon: 'check_circle' },
  { label: 'Calendar', icon: 'calendar' },
  { label: 'Calc', icon: 'calculate' },
  { label: 'Life', icon: 'hourglass' },
  { label: 'Settings', icon: 'settings' },
];

// navigationBarTheme: 80 tall, surfaceContainer, 12dp-radius primaryContainer
// indicator, labels always shown at 11px.
function NavBar(activeIndex) {
  var items = NAV_ITEMS.map(function (item, i) {
    var selected = i === activeIndex;
    var indicator = Frame({
      name: 'Indicator', w: 56, h: 32, radius: 12, layout: 'H', justify: 'CENTER', align: 'CENTER',
      fill: selected ? S.primaryContainer : undefined,
      children: [Icon(item.icon, 24, selected ? S.onPrimaryContainer : S.onSurfaceVariant)],
    });
    return GROW(Frame({
      name: 'Dest/' + item.label, h: 80, layout: 'V', gap: 4, py: 12, justify: 'CENTER', align: 'CENTER',
      children: [
        indicator,
        Text(item.label, {
          size: 11, weight: selected ? 700 : 600, line: 16, tracking: 0,
          color: selected ? S.primary : S.onSurfaceVariant,
        }),
      ],
    }));
  });

  return Frame({
    name: 'NavigationBar', w: DEVICE.w, h: NAVBAR_H, layout: 'H', fill: S.surfaceContainer,
    strokeTop: S.outlineVariant, strokeOpacity: 0.3, strokeWeight: 1,
    children: items,
  });
}

// floatingActionButtonTheme: primaryContainer on a 16dp radius.
function Fab(icon, label) {
  var children = [Icon(icon, 24, S.onPrimaryContainer)];
  if (label) children.push(Text(label, { style: 'labelLarge', weight: 600, color: S.onPrimaryContainer }));
  return Frame({
    name: 'FAB', h: 56, radius: RADIUS.button, layout: 'H', gap: 8, px: label ? 20 : 16,
    justify: 'CENTER', align: 'CENTER', w: label ? undefined : 56,
    fill: S.primaryContainer, effects: [shadow('#000000', 0.18, 8, 3)],
    children: children,
  });
}

// --- surfaces ----------------------------------------------------------------

// cardTheme: surfaceContainerLow, 20dp radius, hairline outlineVariant border.
function Card(o) {
  return Frame({
    name: o.name || 'Card', layout: o.layout || 'V', gap: o.gap || 0,
    padding: o.padding !== undefined ? o.padding : 16,
    pl: o.pl, pr: o.pr, pt: o.pt, pb: o.pb, px: o.px, py: o.py,
    w: o.w, h: o.h, justify: o.justify, align: o.align,
    fill: o.fill !== undefined ? o.fill : S.surfaceContainerLow, fillOpacity: o.fillOpacity,
    radius: o.radius !== undefined ? o.radius : RADIUS.card,
    stroke: o.stroke !== undefined ? o.stroke : S.outlineVariant,
    strokeOpacity: o.strokeOpacity !== undefined ? o.strokeOpacity : oa(),
    strokeWeight: o.strokeWeight, effects: o.effects, children: o.children,
  });
}

// lib/features/settings.dart — _SettingsSectionCard (surface, not container).
function SectionCard(children) {
  return Card({ name: 'SectionCard', w: DEVICE.w - 32, fill: S.surface, layout: 'V', padding: 16,
                children: children });
}

// lib/features/settings.dart — _SectionHeader
function SectionHeader(icon, title) {
  return Frame({
    name: 'SectionHeader', layout: 'H', gap: 10, align: 'CENTER', pl: 4, pb: 12,
    children: [
      Frame({ name: 'IconChip', padding: 6, radius: 10, layout: 'H', fill: S.primary, fillOpacity: 0.12,
              children: [Icon(icon, 18, S.primary)] }),
      Text(String(title).toUpperCase(), {
        style: 'titleSmall', weight: 700, tracking: 1.1, color: S.onSurfaceVariant,
      }),
    ],
  });
}

function ListTile(o) {
  var tileW = o.w || (DEVICE.w - 64);
  var lead = o.icon
    ? [Frame({ name: 'Lead', w: 40, h: 40, layout: 'H', justify: 'CENTER', align: 'CENTER',
               children: [Icon(o.icon, 24, o.iconColor || S.onSurfaceVariant)] })]
    : [];
  var trail = o.trailing ? [o.trailing] : [];

  // The label column takes whatever the leading icon and trailing control
  // leave, so long subtitles wrap inside the tile instead of widening it.
  var trailW = trail.length ? (o.trailing.width || 24) : 0;
  var gaps = 12 * ((lead.length ? 1 : 0) + (trail.length ? 1 : 0));
  var labelW = Math.max(80, tileW - (lead.length ? 40 : 0) - trailW - gaps);

  var texts = [Text(o.title, { style: 'bodyLarge', tracking: 0, color: o.titleColor || S.onSurface, w: labelW })];
  if (o.subtitle) {
    texts.push(Text(o.subtitle, { style: 'bodyMedium', tracking: 0, color: S.onSurfaceVariant, w: labelW }));
  }

  return Frame({
    name: 'ListTile', w: tileW, layout: 'H', gap: 12, align: 'CENTER', py: 8,
    children: lead.concat([
      Frame({ name: 'Labels', w: labelW, layout: 'V', gap: 2, children: texts }),
    ]).concat(trail),
  });
}

// M3 switch: 52x32 track, 24dp thumb on, 16dp thumb off. The leading and
// trailing insets are set separately so the thumb lands on the right edge when
// on and the left when off, without the pair exceeding the 52dp track.
function Switch(on) {
  var thumb = Circle({
    size: on ? 24 : 16,
    fill: on ? S.onPrimary : S.outline,
  });
  return Frame({
    name: 'Switch', w: 52, h: 32, radius: 16, layout: 'H', align: 'CENTER',
    pl: on ? 24 : 6, pr: on ? 4 : 30,
    fill: on ? S.primary : S.surfaceContainerHighest,
    stroke: on ? undefined : S.outline, strokeWeight: 2,
    children: [thumb],
  });
}

function SwitchTile(o) {
  return ListTile({
    icon: o.icon, iconColor: o.iconColor, title: o.title, subtitle: o.subtitle,
    subtitleW: o.subtitleW, trailing: Switch(o.on),
  });
}

// chipTheme: 12dp radius, surfaceContainerHighest at 50%, primaryContainer when selected.
function Chip(label, o) {
  o = o || {};
  var children = [];
  if (o.icon) children.push(Icon(o.icon, 16, o.selected ? S.onPrimaryContainer : S.onSurfaceVariant));
  children.push(Text(label, {
    style: 'labelLarge', tracking: 0.1,
    weight: o.weight || 500,
    color: o.color || (o.selected ? S.onPrimaryContainer : S.onSurfaceVariant),
  }));
  return Frame({
    name: 'Chip/' + label, h: o.h || 32, radius: o.radius !== undefined ? o.radius : RADIUS.chip,
    layout: 'H', gap: 6, px: o.px !== undefined ? o.px : 12, align: 'CENTER', justify: 'CENTER',
    fill: o.fill !== undefined ? o.fill : (o.selected ? S.primaryContainer : S.surfaceContainerHighest),
    fillOpacity: o.fillOpacity !== undefined ? o.fillOpacity : (o.selected ? 1 : 0.5),
    stroke: o.stroke, strokeOpacity: o.strokeOpacity, children: children,
  });
}

function FilledButton(label, o) {
  o = o || {};
  var children = [];
  if (o.icon) children.push(Icon(o.icon, 18, o.fg || S.onPrimary));
  children.push(Text(label, { style: 'labelLarge', weight: 600, color: o.fg || S.onPrimary }));
  return Frame({
    name: 'Button/' + label, h: o.h || 48, radius: RADIUS.button, layout: 'H', gap: 8,
    px: o.px || 24, justify: 'CENTER', align: 'CENTER', w: o.w,
    fill: o.bg || S.primary, children: children,
  });
}

function TextButton(label, o) {
  o = o || {};
  return Frame({
    name: 'TextButton/' + label, h: 40, layout: 'H', px: 12, justify: 'CENTER', align: 'CENTER',
    children: [Text(label, { style: 'labelLarge', weight: 600, color: o.color || S.primary })],
  });
}

// inputDecorationTheme: filled surfaceContainerHighest @40%, 16dp radius.
function TextField(o) {
  return Frame({
    name: 'TextField', layout: 'V', gap: 4, px: 18, py: 14, radius: RADIUS.input, w: o.w,
    fill: S.surfaceContainerHighest, fillOpacity: 0.4,
    stroke: o.focused ? S.primary : S.outlineVariant,
    strokeWeight: o.focused ? 1.8 : 1, strokeOpacity: o.focused ? 1 : oa(),
    children: [
      o.label ? Text(o.label, { style: 'bodySmall', color: o.focused ? S.primary : S.onSurfaceVariant }) : null,
      Text(o.value || o.hint || '', {
        style: 'bodyLarge', tracking: 0,
        color: o.value ? S.onSurface : S.onSurfaceVariant,
        opacity: o.value ? 1 : 0.7,
        w: o.w ? o.w - 36 : undefined,
      }),
    ].filter(Boolean),
  });
}

// --- screen scaffolding ------------------------------------------------------

// Frames record themselves as they are built; buildAll() lays the whole set out
// afterwards, so each feature gets its own labelled band.
var BUILT = [];
var CURRENT_GROUP = 'Screens';
var CURRENT_SCREEN = null;

function setGroup(name) { CURRENT_GROUP = name; }
function setScreen(id) { CURRENT_SCREEN = id; }

function placeFrame(frame) {
  BUILT.push({ frame: frame, group: CURRENT_GROUP, screen: CURRENT_SCREEN });
}

// Body content sits between the app bar and the nav bar; `scroll` draws a long
// screen inside a phone-sized viewport (see below) instead of a taller board.
function Screen(o) {
  var parts = [];
  if (o.statusBar !== false) parts.push(StatusBar());
  if (o.appBar) parts.push(o.appBar);

  var bodyH = DEVICE.h - (o.statusBar === false ? 0 : STATUS_H)
                       - (o.appBar ? APPBAR_H : 0)
                       - (o.navIndex === undefined ? 0 : NAVBAR_H);

  var body;
  if (o.scroll) {
    // A scrolling screen is still drawn at phone size: its content sits in a
    // clipped viewport, shifted by `scrollPage` screenfuls, exactly as the
    // phone shows it. Every board therefore has the same 412 x 915 frame.
    var content = Frame({
      name: 'Content', w: DEVICE.w,
      layout: 'V', gap: o.gap || 0,
      padding: o.padding, px: o.px, py: o.py, pt: o.pt, pb: o.pb, pl: o.pl, pr: o.pr,
      justify: o.justify, align: o.align,
      fill: o.bodyFill || S.surface, clip: false,
      children: o.children,
    });
    body = Frame({ name: 'Body', w: DEVICE.w, h: bodyH, fill: o.bodyFill || S.surface, clip: true });
    body.appendChild(content);
    var maxOffset = Math.max(0, content.height - bodyH);
    // Consecutive pages overlap by 48dp so the eye can follow the scroll.
    var offset = Math.min((o.scrollPage || 0) * (bodyH - 48), maxOffset);
    content.x = 0;
    content.y = -offset;
  } else {
    body = Frame({
      name: 'Body', w: DEVICE.w, h: bodyH,
      layout: 'V', gap: o.gap || 0,
      padding: o.padding, px: o.px, py: o.py, pt: o.pt, pb: o.pb, pl: o.pl, pr: o.pr,
      justify: o.justify, align: o.align,
      fill: o.bodyFill || S.surface, clip: false,
      children: o.children,
    });
  }
  parts.push(body);
  if (o.navIndex !== undefined) parts.push(NavBar(o.navIndex));

  var screen = Frame({
    name: o.name, w: DEVICE.w, h: DEVICE.h,
    layout: 'V', fill: S.surface, clip: true, children: parts,
  });

  // A floating action button is positioned rather than laid out, so it overlaps
  // the list the way it does in the app.
  if (o.fab) {
    screen.appendChild(o.fab);
    o.fab.layoutPositioning = 'ABSOLUTE';
    o.fab.x = DEVICE.w - o.fab.width - 16;
    o.fab.y = DEVICE.h - NAVBAR_H - o.fab.height - 16;
  }
  if (o.overlay) {
    o.overlay.forEach(function (node) {
      screen.appendChild(node);
      node.layoutPositioning = 'ABSOLUTE';
    });
  }
  placeFrame(screen);
  return screen;
}

// A modal bottom sheet over a dimmed scrim, drawn as its own board.
function SheetScreen(o) {
  var scrim = Rect({ name: 'Scrim', w: DEVICE.w, h: DEVICE.h, fill: S.scrim, fillOpacity: 0.4 });

  var handle = Frame({
    name: 'DragHandle', w: DEVICE.w, h: 22, layout: 'H', justify: 'CENTER', align: 'CENTER',
    children: [Rect({ name: 'Grip', w: 32, h: 4, radius: 2, fill: S.onSurfaceVariant, fillOpacity: 0.4 })],
  });

  var sheet = Frame({
    name: 'Sheet', w: DEVICE.w, layout: 'V', gap: o.gap || 0, radiusTop: RADIUS.sheet,
    fill: S.surfaceContainerLow, pb: o.pb !== undefined ? o.pb : 28,
    pt: 0, px: 0, clip: true,
    children: [handle].concat(o.children || []),
  });

  var screen = Frame({ name: o.name, w: DEVICE.w, h: DEVICE.h, fill: S.surface, clip: true });
  if (o.behind) screen.appendChild(o.behind);
  screen.appendChild(scrim);
  screen.appendChild(sheet);
  sheet.x = 0;
  sheet.y = DEVICE.h - sheet.height;
  placeFrame(screen);
  return screen;
}

// dialogTheme: surfaceContainerHigh on a 28dp radius, centred icon + title.
function DialogScreen(o) {
  var scrim = Rect({ name: 'Scrim', w: DEVICE.w, h: DEVICE.h, fill: S.scrim, fillOpacity: 0.4 });

  var head = [];
  if (o.icon) {
    head.push(Frame({ name: 'DialogIcon', layout: 'H', justify: 'CENTER', align: 'CENTER',
                      children: [Icon(o.icon, o.iconSize || 36, o.iconColor || S.primary)] }));
  }
  head.push(Text(o.title, { size: 20, weight: 700, line: 28, tracking: -0.3, color: S.onSurface,
                            align: o.icon ? 'CENTER' : 'LEFT', w: o.icon ? 256 : undefined }));

  var body = o.bodyNode
    ? [o.bodyNode]
    : [Text(o.body, { style: 'bodyMedium', tracking: 0, color: S.onSurfaceVariant, w: 256,
                      align: o.icon ? 'CENTER' : 'LEFT' })];

  var actions = Frame({
    name: 'Actions', layout: 'H', gap: 8, justify: 'MAX', align: 'CENTER', w: 256,
    children: (o.actions || []).map(function (a) {
      return TextButton(a.label, { color: a.danger ? S.error : S.primary });
    }),
  });

  var dialog = Frame({
    name: 'Dialog', layout: 'V', gap: 16, padding: 24, radius: RADIUS.sheet,
    fill: S.surfaceContainerHigh, effects: [shadow('#000000', 0.3, 24, 6)],
    align: 'CENTER',
    children: head.concat(body).concat([actions]),
  });

  var screen = Frame({ name: o.name, w: DEVICE.w, h: DEVICE.h, fill: S.surface, clip: true });
  if (o.behind) screen.appendChild(o.behind);
  screen.appendChild(scrim);
  screen.appendChild(dialog);
  dialog.x = Math.round((DEVICE.w - dialog.width) / 2);
  dialog.y = Math.round((DEVICE.h - dialog.height) / 2);
  placeFrame(screen);
  return screen;
}
