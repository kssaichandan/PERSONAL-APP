// GENERATED FILE — do not edit directly.
// Built from tools/website-figma-plugin/src/*.js by `node build.js`.
// Sources, in order: 00-tokens.js, 10-helpers.js, 20-primitives.js, 30-chrome.js, 40-screens.js, 90-main.js

// =============================================================================
// SOURCE: src/00-tokens.js
// =============================================================================

// =============================================================================
// Low-fidelity wireframe tokens
// -----------------------------------------------------------------------------
// Deliberately greyscale. A lo-fi wireframe earns its keep by forcing attention
// onto structure, hierarchy and flow; the moment brand colour appears, reviews
// turn into conversations about the colour. Hierarchy here comes from size,
// weight and greyscale value only.
// =============================================================================

var INK        = '#1F2328'; // headings, primary buttons
var GREY_700   = '#5B626B'; // secondary text, active nav
var GREY_500   = '#8B929B'; // placeholder copy bars
var GREY_400   = '#A8AEB6'; // annotation text, muted glyphs
var GREY_300   = '#C9CED4'; // borders, dividers
var GREY_200   = '#E1E4E8'; // filled blocks, inactive chips
var GREY_100   = '#EFF1F3'; // panel surfaces
var GREY_50    = '#F7F8F9'; // page background
var WHITE      = '#FFFFFF';
var ANNOT      = '#7A8290'; // callout rules and numbers

// Viewport presets. Content is laid out against the same 8px grid at each.
var VIEWPORTS = {
  Desktop: { w: 1440, h: 1024 },
  Laptop:  { w: 1280, h: 900 },
  Tablet:  { w: 1024, h: 820 },
};

var GRID = 8;

// Web chrome
var BROWSER_H  = 44;   // fake browser bar, to place the screen in context
var SIDEBAR_W  = 240;  // persistent left navigation
var TOPBAR_H   = 72;   // page title + search + account

// Type ramp. Small, plain, and only four steps — anything finer is fidelity
// this artefact is not supposed to carry.
var T = {
  display: { size: 34, line: 42, weight: 700 },
  title:   { size: 20, line: 28, weight: 700 },
  section: { size: 15, line: 22, weight: 600 },
  body:    { size: 13, line: 20, weight: 400 },
  small:   { size: 11, line: 16, weight: 500 },
};

var R = {
  card: 8,
  control: 6,
  pill: 999,
};

// The six areas of the app, as website sections.
var NAV = [
  { key: 'notes',      label: 'Notes' },
  { key: 'habits',     label: 'Habits' },
  { key: 'calendar',   label: 'Calendar' },
  { key: 'calculator', label: 'Calculator' },
  { key: 'life',       label: 'Life' },
  { key: 'settings',   label: 'Settings' },
];


// =============================================================================
// SOURCE: src/10-helpers.js
// =============================================================================

// =============================================================================
// Figma scene helpers
// -----------------------------------------------------------------------------
// The same thin Auto Layout wrappers the app-screen plugin uses, so the output
// stays a set of editable frames rather than frozen coordinates.
// =============================================================================

var FONT = null;

// Lo-fi wants one plain neutral face. Inter ships with Figma; Roboto is the
// fallback if a file has Inter unavailable for some reason.
function resolveFonts() {
  var families = [
    { family: 'Inter',  map: { 400: 'Regular', 500: 'Medium', 600: 'Semi Bold', 700: 'Bold' } },
    { family: 'Roboto', map: { 400: 'Regular', 500: 'Medium', 600: 'Medium', 700: 'Bold' } },
  ];

  function attempt(index) {
    if (index >= families.length) {
      return Promise.reject(new Error('Neither Inter nor Roboto could be loaded in this file.'));
    }
    var candidate = families[index];
    var styles = [];
    for (var key in candidate.map) {
      if (styles.indexOf(candidate.map[key]) === -1) styles.push(candidate.map[key]);
    }
    return Promise.all(styles.map(function (style) {
      return figma.loadFontAsync({ family: candidate.family, style: style });
    })).then(function () {
      FONT = candidate;
      return candidate;
    }).catch(function () {
      return attempt(index + 1);
    });
  }
  return attempt(0);
}

function fontFor(weight) {
  var w = weight || 400;
  return { family: FONT.family, style: FONT.map[w] || FONT.map[400] };
}

function hexToRgb(hex) {
  var h = String(hex).replace('#', '');
  return {
    r: parseInt(h.slice(0, 2), 16) / 255,
    g: parseInt(h.slice(2, 4), 16) / 255,
    b: parseInt(h.slice(4, 6), 16) / 255,
  };
}

function solid(hex, opacity) {
  return { type: 'SOLID', color: hexToRgb(hex), opacity: opacity === undefined ? 1 : opacity };
}

function FILL(node) { return { __desc: true, node: node, stretch: true }; }
function GROW(node) { return { __desc: true, node: node, grow: true }; }

function appendChildren(parent, children) {
  (children || []).forEach(function (child) {
    if (!child) return;
    var node = child.__desc ? child.node : child;
    parent.appendChild(node);
    if (child.__desc) {
      if (child.stretch) node.layoutAlign = 'STRETCH';
      if (child.grow) node.layoutGrow = 1;
    }
  });
}

function pad(o) {
  var all = o.padding || 0;
  return {
    l: o.pl !== undefined ? o.pl : (o.px !== undefined ? o.px : all),
    r: o.pr !== undefined ? o.pr : (o.px !== undefined ? o.px : all),
    t: o.pt !== undefined ? o.pt : (o.py !== undefined ? o.py : all),
    b: o.pb !== undefined ? o.pb : (o.py !== undefined ? o.py : all),
  };
}

function Frame(o) {
  o = o || {};
  var f = figma.createFrame();
  f.name = o.name || 'Frame';
  f.fills = o.fill ? [solid(o.fill, o.fillOpacity)] : [];

  if (o.layout) {
    f.layoutMode = o.layout === 'H' ? 'HORIZONTAL' : 'VERTICAL';
    f.itemSpacing = o.gap || 0;
    var p = pad(o);
    f.paddingLeft = p.l; f.paddingRight = p.r; f.paddingTop = p.t; f.paddingBottom = p.b;
    f.primaryAxisSizingMode = 'AUTO';
    f.counterAxisSizingMode = 'AUTO';
    if (o.justify) f.primaryAxisAlignItems = o.justify;
    if (o.align) f.counterAxisAlignItems = o.align;
    if (o.wrap) f.layoutWrap = 'WRAP';
  }

  appendChildren(f, o.children);

  if (o.w !== undefined || o.h !== undefined) {
    f.resize(o.w !== undefined ? o.w : f.width, o.h !== undefined ? o.h : f.height);
    if (o.layout) {
      if (o.w !== undefined) {
        if (o.layout === 'H') f.primaryAxisSizingMode = 'FIXED'; else f.counterAxisSizingMode = 'FIXED';
      }
      if (o.h !== undefined) {
        if (o.layout === 'H') f.counterAxisSizingMode = 'FIXED'; else f.primaryAxisSizingMode = 'FIXED';
      }
    }
  }

  if (o.radius !== undefined) f.cornerRadius = o.radius;
  if (o.radiusTop !== undefined) {
    f.topLeftRadius = o.radiusTop; f.topRightRadius = o.radiusTop;
    f.bottomLeftRadius = 0; f.bottomRightRadius = 0;
  }
  if (o.stroke) {
    f.strokes = [solid(o.stroke, o.strokeOpacity)];
    f.strokeWeight = o.strokeWeight || 1;
    f.strokeAlign = 'INSIDE';
    if (o.dashed) f.dashPattern = [4, 4];
  }
  if (o.strokeTop || o.strokeBottom || o.strokeLeft) {
    f.strokes = [solid(o.strokeTop || o.strokeBottom || o.strokeLeft, o.strokeOpacity)];
    f.strokeWeight = 0;
    if (o.strokeTop) f.strokeTopWeight = o.strokeWeight || 1;
    if (o.strokeBottom) f.strokeBottomWeight = o.strokeWeight || 1;
    if (o.strokeLeft) f.strokeLeftWeight = o.strokeWeight || 1;
    f.strokeAlign = 'INSIDE';
  }
  f.clipsContent = o.clip !== false;
  if (o.opacity !== undefined) f.opacity = o.opacity;
  return f;
}

function Text(chars, o) {
  o = o || {};
  var ramp = o.style ? T[o.style] : null;
  var size = o.size !== undefined ? o.size : (ramp ? ramp.size : 13);
  var weight = o.weight !== undefined ? o.weight : (ramp ? ramp.weight : 400);

  var t = figma.createText();
  t.fontName = fontFor(weight);
  t.characters = String(chars);
  t.fontSize = size;
  var line = o.line !== undefined ? o.line : (ramp ? ramp.line : null);
  if (line) t.lineHeight = { value: line, unit: 'PIXELS' };
  if (o.tracking) t.letterSpacing = { value: o.tracking, unit: 'PIXELS' };
  t.fills = [solid(o.color || INK, o.opacity)];
  if (o.align) t.textAlignHorizontal = o.align;
  if (o.w !== undefined) {
    t.textAutoResize = 'HEIGHT';
    t.resize(o.w, t.height);
  } else {
    t.textAutoResize = 'WIDTH_AND_HEIGHT';
  }
  if (o.name) t.name = o.name;
  return t;
}

function Rect(o) {
  var r = figma.createRectangle();
  r.name = o.name || 'Rect';
  r.resize(o.w, o.h);
  r.fills = o.fill ? [solid(o.fill, o.fillOpacity)] : [];
  if (o.radius !== undefined) r.cornerRadius = o.radius;
  if (o.stroke) {
    r.strokes = [solid(o.stroke, o.strokeOpacity)];
    r.strokeWeight = o.strokeWeight || 1;
    r.strokeAlign = 'INSIDE';
    if (o.dashed) r.dashPattern = [4, 4];
  }
  return r;
}

function Circle(o) {
  var e = figma.createEllipse();
  e.name = o.name || 'Circle';
  e.resize(o.size, o.size);
  e.fills = o.fill ? [solid(o.fill, o.fillOpacity)] : [];
  if (o.stroke) {
    e.strokes = [solid(o.stroke, o.strokeOpacity)];
    e.strokeWeight = o.strokeWeight || 1;
    e.strokeAlign = 'INSIDE';
  }
  return e;
}

function Line(o) {
  var l = figma.createLine();
  l.name = o.name || 'Line';
  l.resize(o.len, 0);
  l.strokes = [solid(o.color || GREY_300)];
  l.strokeWeight = o.weight || 1;
  if (o.dashed) l.dashPattern = [4, 4];
  if (o.rotation) l.rotation = o.rotation;
  return l;
}

function Spacer() {
  var f = Frame({ name: 'Spacer', w: 1, h: 1 });
  f.fills = [];
  return GROW(f);
}

function Gap(size, horizontal) {
  var f = Frame({ name: 'Gap', w: horizontal ? size : 1, h: horizontal ? 1 : size });
  f.fills = [];
  return f;
}


// =============================================================================
// SOURCE: src/20-primitives.js
// =============================================================================

// =============================================================================
// Wireframe vocabulary
// -----------------------------------------------------------------------------
// The conventional lo-fi alphabet: grey bars stand in for running copy, a
// crossed box for imagery, a circle for an avatar. Real words are used only
// where the word IS the decision — navigation, buttons, column headers — so a
// reviewer argues about structure rather than about copy.
// =============================================================================

// A run of body copy. Never real sentences: the last line is short so the block
// reads as a paragraph rather than a table.
function CopyLines(width, count, o) {
  o = o || {};
  var lines = [];
  for (var i = 0; i < count; i++) {
    var last = i === count - 1;
    lines.push(Rect({
      name: 'copy-line',
      w: last ? Math.round(width * (o.lastRatio || 0.62)) : width,
      h: o.h || 8,
      radius: 3,
      fill: o.color || GREY_200,
    }));
  }
  return Frame({
    name: o.name || 'Copy', layout: 'V', gap: o.gap || 7, w: width,
    children: lines,
  });
}

// A single bar standing in for one line of text — a title, a value, a label.
function Bar(w, h, o) {
  o = o || {};
  return Rect({
    name: o.name || 'bar', w: w, h: h === undefined ? 10 : h,
    radius: o.radius === undefined ? 3 : o.radius,
    fill: o.fill || GREY_300,
  });
}

// Media placeholder: the crossed rectangle every wireframe reader knows.
function ImageBox(w, h, o) {
  o = o || {};
  var box = Frame({
    name: o.name || 'Image placeholder', w: w, h: h, radius: o.radius === undefined ? R.card : o.radius,
    fill: GREY_100, stroke: GREY_300, clip: true,
  });
  var d = Math.sqrt(w * w + h * h);
  var a = Line({ len: d, color: GREY_300 });
  var b = Line({ len: d, color: GREY_300 });
  box.appendChild(a);
  box.appendChild(b);
  a.x = 0; a.y = 0; a.rotation = -Math.atan2(h, w) * 180 / Math.PI;
  b.x = 0; b.y = h; b.rotation = Math.atan2(h, w) * 180 / Math.PI;
  return box;
}

// Icon slot. Lo-fi does not name the icon — the square reserves the space and
// the decision is deferred.
function IconBox(size, o) {
  o = o || {};
  return Rect({
    name: 'icon', w: size, h: size, radius: 4,
    fill: o.fill || GREY_200, stroke: o.stroke, strokeWeight: 1,
  });
}

function Avatar(size) {
  return Circle({ name: 'avatar', size: size, fill: GREY_200, stroke: GREY_300 });
}

// Buttons carry their label: which action sits where is exactly what a lo-fi
// review is for.
function Button(label, o) {
  o = o || {};
  var primary = !!o.primary;
  var children = [];
  if (o.icon) children.push(IconBox(14, { fill: primary ? WHITE : GREY_300 }));
  children.push(Text(label, {
    style: 'small', size: o.size || 12, weight: 600,
    color: primary ? WHITE : GREY_700,
  }));
  return Frame({
    name: 'Button/' + label, h: o.h || 36, radius: o.radius === undefined ? R.control : o.radius,
    layout: 'H', gap: 6, px: o.px || 14, justify: 'CENTER', align: 'CENTER', w: o.w,
    fill: primary ? INK : (o.ghost ? undefined : WHITE),
    stroke: primary ? undefined : GREY_300,
    children: children,
  });
}

// A text input. The label sits inside because lo-fi is not deciding label
// placement yet — it is deciding that a field belongs here.
function Field(w, placeholder, o) {
  o = o || {};
  return Frame({
    name: 'Field', w: w, h: o.h || 36, radius: R.control, layout: 'H', gap: 8,
    px: 12, align: 'CENTER', fill: WHITE, stroke: GREY_300,
    children: [
      o.icon === false ? null : IconBox(14),
      Text(placeholder, { style: 'body', size: 12, color: GREY_400 }),
    ].filter(Boolean),
  });
}

function Chip(label, o) {
  o = o || {};
  return Frame({
    name: 'Chip/' + label, h: 28, radius: R.pill, layout: 'H', gap: 6, px: 12,
    align: 'CENTER', justify: 'CENTER',
    fill: o.active ? GREY_200 : WHITE, stroke: GREY_300,
    children: [Text(label, {
      style: 'small', weight: o.active ? 600 : 500,
      color: o.active ? INK : GREY_500,
    })],
  });
}

// Toggle, drawn as a track and knob so its state is unambiguous in greyscale.
function Toggle(on) {
  return Frame({
    name: 'Toggle', w: 38, h: 22, radius: R.pill, layout: 'H', align: 'CENTER',
    pl: on ? 18 : 3, pr: on ? 3 : 18,
    fill: on ? INK : GREY_200, stroke: on ? undefined : GREY_300,
    children: [Circle({ size: 16, fill: WHITE })],
  });
}

// Segmented control — used wherever the app has view tabs.
function Segments(labels, activeIndex, o) {
  o = o || {};
  return Frame({
    name: 'Segments', h: o.h || 32, radius: R.control, layout: 'H', padding: 3,
    fill: GREY_100, stroke: GREY_300,
    children: labels.map(function (label, i) {
      var on = i === activeIndex;
      return Frame({
        name: 'Seg/' + label, h: (o.h || 32) - 6, radius: 4, layout: 'H', px: 12,
        justify: 'CENTER', align: 'CENTER',
        fill: on ? WHITE : undefined, stroke: on ? GREY_300 : undefined,
        children: [Text(label, { style: 'small', weight: on ? 600 : 500, color: on ? INK : GREY_500 })],
      });
    }),
  });
}

// A panel — the generic content container everything sits inside.
function Panel(o) {
  return Frame({
    name: o.name || 'Panel', w: o.w, h: o.h, layout: o.layout || 'V', gap: o.gap || 0,
    padding: o.padding !== undefined ? o.padding : 16,
    pl: o.pl, pr: o.pr, pt: o.pt, pb: o.pb, px: o.px, py: o.py,
    justify: o.justify, align: o.align,
    radius: o.radius === undefined ? R.card : o.radius,
    fill: o.fill || WHITE, stroke: o.stroke === null ? undefined : (o.stroke || GREY_300),
    dashed: o.dashed, children: o.children, clip: o.clip,
  });
}

// A panel header: a real title plus an optional trailing control.
function PanelHead(title, width, trailing) {
  return Frame({
    name: 'PanelHead', w: width, layout: 'H', align: 'CENTER', gap: 12,
    children: [
      Text(title, { style: 'section' }),
      Spacer(),
    ].concat(trailing || []),
  });
}

// --- annotations -------------------------------------------------------------
// Numbered callouts, so the wireframe can be talked through in a review without
// everyone pointing at their own screen.

function CalloutDot(n) {
  return Frame({
    name: 'Callout ' + n, w: 22, h: 22, radius: R.pill, layout: 'H',
    justify: 'CENTER', align: 'CENTER', fill: ANNOT,
    children: [Text(String(n), { size: 11, weight: 700, color: WHITE, line: 14 })],
  });
}

function AnnotationList(items, width) {
  return Frame({
    name: 'Annotations', w: width, layout: 'V', gap: 10,
    children: items.map(function (item, i) {
      return Frame({
        name: 'Note ' + (i + 1), w: width, layout: 'H', gap: 10, align: 'MIN',
        children: [
          CalloutDot(i + 1),
          Text(item, { style: 'body', size: 12, color: GREY_700, w: width - 32 }),
        ],
      });
    }),
  });
}


// =============================================================================
// SOURCE: src/30-chrome.js
// =============================================================================

// =============================================================================
// Shared web chrome
// -----------------------------------------------------------------------------
// The six mobile tabs become a persistent left rail — the standard translation
// of bottom navigation to a desktop viewport, where horizontal space is cheap
// and vertical space is not.
// =============================================================================

var VW = VIEWPORTS.Desktop;   // set per run by buildAll()
var SHOW_ANNOTATIONS = true;
var BUILT = [];

function contentWidth() { return VW.w - SIDEBAR_W; }

// A neutral browser frame, so a reviewer reads these as web pages rather than
// as app screens that happen to be wide.
function BrowserBar(path) {
  return Frame({
    name: 'Browser chrome', w: VW.w, h: BROWSER_H, layout: 'H', gap: 8, px: 14,
    align: 'CENTER', fill: GREY_100, strokeBottom: GREY_300,
    children: [
      Circle({ size: 10, fill: GREY_300 }),
      Circle({ size: 10, fill: GREY_300 }),
      Circle({ size: 10, fill: GREY_300 }),
      Gap(8, true),
      GROW(Frame({
        name: 'URL bar', h: 26, radius: R.pill, layout: 'H', gap: 8, px: 12, align: 'CENTER',
        fill: WHITE, stroke: GREY_300,
        children: [
          IconBox(11),
          Text('personalapp.example' + path, { size: 11, color: GREY_500, line: 14 }),
        ],
      })),
      Gap(8, true),
      IconBox(14),
    ],
  });
}

function Sidebar(activeKey) {
  var items = NAV.map(function (item) {
    var on = item.key === activeKey;
    return Frame({
      name: 'Nav/' + item.label, w: SIDEBAR_W - 24, h: 40, radius: R.control,
      layout: 'H', gap: 12, px: 12, align: 'CENTER',
      fill: on ? GREY_200 : undefined,
      children: [
        IconBox(18, { fill: on ? GREY_500 : GREY_300 }),
        Text(item.label, { style: 'body', weight: on ? 600 : 400, color: on ? INK : GREY_700 }),
      ],
    });
  });

  return Frame({
    name: 'Sidebar', w: SIDEBAR_W, h: VW.h - BROWSER_H, layout: 'V', gap: 4,
    px: 12, pt: 20, pb: 16, fill: GREY_50, strokeLeft: GREY_300,
    children: [
      // Wordmark slot — a box, because the logo is not this artefact's decision.
      Frame({
        name: 'Wordmark', w: SIDEBAR_W - 24, h: 40, layout: 'H', gap: 10, px: 12, align: 'CENTER',
        children: [
          Rect({ name: 'logo', w: 22, h: 22, radius: 5, fill: INK }),
          Bar(84, 12, { fill: GREY_300 }),
        ],
      }),
      Gap(16),
      Text('WORKSPACE', { style: 'small', size: 10, weight: 600, tracking: 1, color: GREY_400 }),
      Gap(4),
    ].concat(items).concat([
      Spacer(),
      Frame({ name: 'Divider', w: SIDEBAR_W - 24, h: 1, fill: GREY_300 }),
      Gap(12),
      // Account block, pinned to the bottom as web convention expects.
      Frame({
        name: 'Account', w: SIDEBAR_W - 24, h: 44, layout: 'H', gap: 10, px: 8, align: 'CENTER',
        children: [
          Avatar(28),
          Frame({
            name: 'Identity', layout: 'V', gap: 5,
            children: [Bar(72, 9, { fill: GREY_300 }), Bar(50, 7, { fill: GREY_200 })],
          }),
          Spacer(),
          IconBox(14),
        ],
      }),
    ]),
  });
}

function TopBar(title, opts) {
  opts = opts || {};
  var trailing = opts.trailing || [];
  return Frame({
    name: 'Top bar', w: contentWidth(), h: TOPBAR_H, layout: 'H', gap: 16, px: 28,
    align: 'CENTER', fill: WHITE, strokeBottom: GREY_300,
    children: [
      Frame({
        name: 'Heading', layout: 'V', gap: 3,
        children: [
          Text(title, { style: 'title' }),
          opts.subtitle ? Text(opts.subtitle, { style: 'small', color: GREY_400 }) : null,
        ].filter(Boolean),
      }),
      Spacer(),
      opts.search === false ? null : Field(260, 'Search…'),
      IconBox(20, { fill: GREY_200 }),
    ].filter(Boolean).concat(trailing),
  });
}

// One page = browser bar, then sidebar beside the content column.
function Page(o) {
  var body = Frame({
    name: 'Content', w: contentWidth(), h: VW.h - BROWSER_H - TOPBAR_H,
    layout: 'V', gap: o.gap === undefined ? 20 : o.gap,
    px: o.px === undefined ? 28 : o.px,
    pt: o.pt === undefined ? 24 : o.pt, pb: 24,
    fill: GREY_50, clip: true, children: o.children,
  });

  var column = Frame({
    name: 'Column', w: contentWidth(), h: VW.h - BROWSER_H, layout: 'V',
    children: [TopBar(o.title, o.top || {}), body],
  });

  var page = Frame({
    name: o.name, w: VW.w, h: VW.h, layout: 'V', fill: WHITE, clip: true,
    children: [
      BrowserBar(o.path),
      Frame({
        name: 'Shell', w: VW.w, h: VW.h - BROWSER_H, layout: 'H',
        children: [Sidebar(o.active), column],
      }),
    ],
  });

  BUILT.push({ frame: page, name: o.name, notes: o.notes || [] });
  return page;
}


// =============================================================================
// SOURCE: src/40-screens.js
// =============================================================================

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


// =============================================================================
// SOURCE: src/90-main.js
// =============================================================================

// =============================================================================
// Legend, layout and entry point
// =============================================================================

// A key for the wireframe vocabulary, so a reviewer who has not seen lo-fi
// before is not guessing what a grey bar means.
function buildLegend() {
  var w = 520;
  function row(sample, label, meaning) {
    return Frame({
      name: 'Key/' + label, w: w - 40, layout: 'H', gap: 16, align: 'CENTER', py: 10,
      strokeBottom: GREY_200,
      children: [
        Frame({ name: 'Sample', w: 130, layout: 'H', align: 'CENTER', children: [sample] }),
        Frame({
          name: 'Meaning', layout: 'V', gap: 4,
          children: [
            Text(label, { style: 'body', weight: 600 }),
            Text(meaning, { style: 'small', color: GREY_500, w: w - 210 }),
          ],
        }),
      ],
    });
  }

  var legend = Frame({
    name: '0. Legend', w: w, layout: 'V', gap: 0, padding: 20, radius: R.card,
    fill: WHITE, stroke: GREY_300,
    children: [
      Text('Wireframe key', { style: 'title' }),
      Gap(6),
      Text('Low fidelity on purpose. Greyscale only, no real copy, no icon set — ' +
           'so review stays on structure, hierarchy and flow.',
           { style: 'body', color: GREY_500, w: w - 40 }),
      Gap(16),
      row(CopyLines(120, 3, { h: 7, gap: 6 }), 'Copy block', 'Running text. Length is indicative, wording is not decided.'),
      row(Bar(110, 14, { fill: GREY_300 }), 'Label bar', 'A single line: a title, a value, a field label.'),
      row(ImageBox(90, 54), 'Media', 'Image, chart or avatar area. Crossed box is a placeholder.'),
      row(IconBox(24), 'Icon slot', 'Space reserved for an icon; the glyph is a later decision.'),
      row(Button('Action', { primary: true }), 'Primary action', 'One per region. Filled to carry the most weight.'),
      row(Button('Action'), 'Secondary action', 'Outlined. Everything that is not the primary path.'),
      row(Field(130, 'Input'), 'Input', 'Editable field. Placeholder shows intent, not final wording.'),
      row(Toggle(true), 'Toggle', 'Binary setting. Filled track means on.'),
      row(Segments(['A', 'B'], 0), 'Segmented control', 'Mutually exclusive views of the same content.'),
      row(CalloutDot(1), 'Callout', 'Numbered note. Matches the annotation list beside each screen.'),
    ],
  });
  return legend;
}

var GAP_X = 120;
var GAP_Y = 160;
var ANNOT_W = 320;

function layoutBoards(schemeLabel) {
  var title = Text('Personal App — website wireframes', { size: 46, weight: 700, color: INK });
  title.name = 'Heading';
  title.x = 0;
  title.y = 0;

  var subtitle = Text(schemeLabel, { size: 18, weight: 400, color: GREY_500 });
  subtitle.name = 'Subheading';
  subtitle.x = 0;
  subtitle.y = 62;

  var y = 140;

  var legend = buildLegend();
  legend.x = 0;
  legend.y = y;
  y += legend.height + GAP_Y;

  BUILT.forEach(function (entry) {
    entry.frame.x = 0;
    entry.frame.y = y;

    var label = Text(entry.name, { size: 22, weight: 700, color: INK });
    label.name = 'Label / ' + entry.name;
    label.x = 0;
    label.y = y - 40;

    if (SHOW_ANNOTATIONS && entry.notes.length) {
      var list = AnnotationList(entry.notes, ANNOT_W);
      list.name = 'Annotations / ' + entry.name;
      list.x = entry.frame.width + GAP_X;
      list.y = y;

      var heading = Text('Notes', { size: 14, weight: 700, color: GREY_700 });
      heading.name = 'Annotations heading';
      heading.x = entry.frame.width + GAP_X;
      heading.y = y - 28;
    }

    y += entry.frame.height + GAP_Y;
  });

  return y;
}

function generate(msg) {
  var viewportName = msg.viewport || 'Desktop';
  VW = VIEWPORTS[viewportName] || VIEWPORTS.Desktop;
  SHOW_ANNOTATIONS = msg.annotations !== false;

  var builders = {
    Notes: screenNotes,
    Habits: screenHabits,
    Calendar: screenCalendar,
    Calculator: screenCalculator,
    Life: screenLife,
    Settings: screenSettings,
  };
  var order = ['Notes', 'Habits', 'Calendar', 'Calculator', 'Life', 'Settings'];
  var wanted = (msg.screens && msg.screens.length) ? msg.screens : order;

  return resolveFonts().then(function () {
    BUILT = [];
    figma.currentPage.name = 'Website wireframes — ' + viewportName;

    order.forEach(function (key) {
      if (wanted.indexOf(key) === -1) return;
      builders[key]();
    });

    layoutBoards(viewportName + ' · ' + VW.w + ' × ' + VW.h + ' · low fidelity');

    var frames = figma.currentPage.children.filter(function (n) { return n.type === 'FRAME'; });
    if (frames.length) figma.viewport.scrollAndZoomIntoView(frames);

    return BUILT.length;
  });
}

figma.showUI(__html__, { width: 340, height: 520, themeColors: true });

figma.ui.onmessage = function (msg) {
  if (msg.type === 'cancel') { figma.closePlugin(); return; }
  if (msg.type !== 'generate') return;

  generate(msg).then(function (count) {
    figma.ui.postMessage({ type: 'done', count: count });
    figma.notify('Drew ' + count + ' website wireframes.');
  }).catch(function (error) {
    var message = (error && error.message) ? error.message : String(error);
    figma.ui.postMessage({ type: 'error', message: message });
    figma.notify('Could not generate: ' + message, { error: true });
  });
};
