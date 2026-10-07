/* ===========================================================================
 * Lo-Fi Wireframer  —  a Figma plugin that generates LOW-fidelity wireframes.
 *
 * Deliberately the opposite of the "make it look finished" generators: every
 * screen comes out greyscale, boxy, un-branded and fully editable, so it reads
 * as a thinking tool rather than a design to sign off.
 *
 * There is NO build step. Figma loads this file directly (manifest -> main).
 * Keep it valid ES5-ish + async/await; the plugin sandbox supports that.
 * =========================================================================== */

/* --------------------------------------------------------------- 1. tokens */

// One greyscale ramp. No hues anywhere: colour is a high-fidelity decision and
// showing it early is exactly what makes stakeholders review the wrong thing.
var INK = {
  paper: 'FFFFFF', // screen background
  page: 'F7F7F7', // recessed surface / section background
  block: 'E8E8E8', // generic placeholder fill
  blockMid: 'D6D6D6', // secondary placeholder / greeked text
  line: 'A8A8A8', // 1px structural stroke
  lineSoft: 'DCDCDC', // dividers
  solid: '4A4A4A', // "filled" element (primary button, selected state)
  text: '2E2E2E',
  textMuted: '8A8A8A',
  onSolid: 'FFFFFF',
  scrim: '1A1A1A'
};

var TYPE = {
  display: 30,
  headline: 22,
  title: 17,
  body: 13,
  label: 11,
  caption: 10
};

// Corner radii. 'sharp' is classic wireframe; 'app' mirrors the radii this
// repo's Flutter theme actually uses, which is handy when the wireframe is a
// skeleton of a real screen rather than a fresh idea.
var R = {};
function setRoundness(mode) {
  if (mode === 'app') {
    R = { card: 20, button: 16, input: 16, sheet: 28, chip: 12, box: 8, pill: 999 };
  } else {
    R = { card: 2, button: 2, input: 2, sheet: 2, chip: 2, box: 2, pill: 999 };
  }
}
setRoundness('sharp');

// Run options, replaced on every generate message from the UI.
var OPT = {
  greek: false, // draw body copy as grey bars instead of words
  statusBar: true,
  nav: true,
  annotate: false,
  roundness: 'sharp'
};

var FONT = { family: 'Inter', regular: 'Regular', medium: 'Medium', semi: 'Semi Bold', bold: 'Bold' };

/* ------------------------------------------------------------- 2. utilities */

function rgb(h) {
  h = String(h).replace('#', '');
  return {
    r: parseInt(h.slice(0, 2), 16) / 255,
    g: parseInt(h.slice(2, 4), 16) / 255,
    b: parseInt(h.slice(4, 6), 16) / 255
  };
}

function fill(h, a) {
  return [{ type: 'SOLID', color: rgb(h), opacity: a === undefined ? 1 : a }];
}

// Accepts 8, [v, h] or [t, r, b, l] and always returns [t, r, b, l].
function pad(p) {
  if (p === undefined || p === null) return [0, 0, 0, 0];
  if (typeof p === 'number') return [p, p, p, p];
  if (p.length === 2) return [p[0], p[1], p[0], p[1]];
  if (p.length === 4) return [p[0], p[1], p[2], p[3]];
  return [0, 0, 0, 0];
}

function clampSize(n) {
  return typeof n === 'number' && n > 0.01 ? n : 0.01;
}

/**
 * The one frame factory. `dir` turns on auto layout ('h' | 'v'); leaving it off
 * gives a plain frame you can position children inside absolutely.
 */
function box(o) {
  o = o || {};
  var f = figma.createFrame();
  f.name = o.name || 'Frame';
  f.resize(clampSize(o.w === undefined ? 100 : o.w), clampSize(o.h === undefined ? 100 : o.h));
  f.fills = o.fill ? fill(o.fill, o.fillOpacity) : [];
  if (o.stroke) {
    f.strokes = fill(o.stroke);
    f.strokeWeight = o.strokeWeight || 1;
    f.strokeAlign = 'INSIDE';
    if (o.dashed) f.dashPattern = [4, 3];
  } else {
    f.strokes = [];
  }
  f.cornerRadius = o.r === undefined ? 0 : o.r;
  f.clipsContent = o.clip === undefined ? false : !!o.clip;
  if (o.dir) {
    f.layoutMode = o.dir === 'h' ? 'HORIZONTAL' : 'VERTICAL';
    f.itemSpacing = o.gap || 0;
    var p = pad(o.pad);
    f.paddingTop = p[0];
    f.paddingRight = p[1];
    f.paddingBottom = p[2];
    f.paddingLeft = p[3];
    f.primaryAxisSizingMode = 'FIXED';
    f.counterAxisSizingMode = 'FIXED';
    f.primaryAxisAlignItems = o.main || 'MIN';
    f.counterAxisAlignItems = o.cross || 'MIN';
  }
  return f;
}

/**
 * Append, then apply auto-layout sizing. Sizing has to be set *after* the node
 * has a parent, otherwise Figma has no layout to resolve FILL against.
 */
function put(parent, child, h, v) {
  parent.appendChild(child);
  var auto = parent.layoutMode && parent.layoutMode !== 'NONE';
  if (!auto) return child;
  if (child.type === 'TEXT') {
    if (h === 'FILL') child.textAutoResize = 'HEIGHT';
    else if (h === 'FIXED' && v === 'FIXED') child.textAutoResize = 'NONE';
  }
  // A plain frame has no layout to hug: greeked text bars and dividers arrive
  // here as fixed rectangles, so quietly keep them fixed rather than throwing.
  if (!canHug(child)) {
    if (h === 'HUG') h = 'FIXED';
    if (v === 'HUG') v = 'FIXED';
  }
  if (h) child.layoutSizingHorizontal = h;
  if (v) child.layoutSizingVertical = v;
  return child;
}

function canHug(node) {
  if (node.type === 'TEXT') return node.textAutoResize !== 'NONE';
  return !!(node.layoutMode && node.layoutMode !== 'NONE');
}

// Pin a child at an absolute position inside an auto-layout parent (FABs,
// scrims, dialogs, bottom sheets — anything that floats above the flow).
function pin(parent, child, x, y) {
  parent.appendChild(child);
  var auto = parent.layoutMode && parent.layoutMode !== 'NONE';
  if (auto) child.layoutPositioning = 'ABSOLUTE';
  child.x = x;
  child.y = y;
  return child;
}

function txt(s, o) {
  o = o || {};
  var t = figma.createText();
  t.fontName = { family: FONT.family, style: o.style || FONT.regular };
  t.fontSize = o.size || TYPE.body;
  t.characters = String(s);
  t.fills = fill(o.color || INK.text);
  t.textAutoResize = 'WIDTH_AND_HEIGHT';
  t.name = o.name || (String(s).slice(0, 28) || 'Text');
  if (o.align) t.textAlignHorizontal = o.align;
  if (o.lineHeight) t.lineHeight = { value: o.lineHeight, unit: 'PIXELS' };
  if (o.truncate) {
    // Truncation needs a resolved width, so switch off width-autoresize first.
    t.textAutoResize = 'HEIGHT';
    t.textTruncation = 'ENDING';
    t.maxLines = o.maxLines || 1;
  }
  return t;
}

// A grey bar standing in for a word or line of copy.
function bar(w, h, o) {
  o = o || {};
  return box({
    name: o.name || 'Text bar',
    w: w,
    h: h,
    fill: o.color || INK.blockMid,
    r: R.pill
  });
}

/**
 * Body copy. In greek mode this becomes a grey bar sized from the string, which
 * is what stops reviewers reading the words instead of the structure. Control
 * labels (buttons, tabs, app-bar titles) deliberately never greek — a wireframe
 * with unreadable navigation is useless.
 */
function copy(s, o) {
  o = o || {};
  if (!OPT.greek) return txt(s, o);
  var size = o.size || TYPE.body;
  var w = Math.max(24, Math.min(o.maxW || 240, String(s).length * size * 0.48));
  return bar(w, Math.max(6, size * 0.66), { name: 'greek/' + String(s).slice(0, 18) });
}

// N lines of copy, the last one short, as real paragraphs read.
function paragraph(lines, o) {
  o = o || {};
  var wrap = box({ name: 'Paragraph', dir: 'v', gap: o.gap || 7 });
  for (var i = 0; i < lines; i++) {
    var last = i === lines - 1;
    if (OPT.greek) {
      put(wrap, bar(10, Math.max(6, (o.size || TYPE.body) * 0.62)), last ? 'FIXED' : 'FILL', 'FIXED');
      if (last) wrap.children[i].resize(clampSize((o.w || 200) * 0.55), wrap.children[i].height);
    } else {
      put(
        wrap,
        txt(last ? 'Lorem ipsum dolor sit amet.' : 'Lorem ipsum dolor sit amet, consectetur adipiscing elit sed do.', {
          size: o.size || TYPE.body,
          color: o.color || INK.textMuted,
          // One line per bar keeps a template's height budget true at any width.
          truncate: true
        }),
        'FILL',
        'HUG'
      );
    }
  }
  return wrap;
}

function divider() {
  return box({ name: 'Divider', w: 100, h: 1, fill: INK.lineSoft });
}

function gap(h) {
  return box({ name: 'Spacer', w: 8, h: h === undefined ? 8 : h });
}

/* ---------------------------------------------------------------- 3. icons */

// Inline 24x24 stroke icons. {c} is substituted with the requested colour so a
// single definition works in text, muted and on-solid contexts.
var ICONS = {
  search: '<circle cx="10.5" cy="10.5" r="6.8"/><path d="M15.5 15.5L21 21"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M4.5 12.5l5 5L20 6.5"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  more: '<circle cx="12" cy="5" r="1.5" fill="{c}" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="{c}" stroke="none"/><circle cx="12" cy="19" r="1.5" fill="{c}" stroke="none"/>',
  back: '<path d="M20 12H4M10 6l-6 6 6 6"/>',
  left: '<path d="M15 5l-7 7 7 7"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
  down: '<path d="M5 9l7 7 7-7"/>',
  sort: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 12h6M9 16h4"/>',
  checkCircle: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12.2l2.5 2.5 4.5-5"/>',
  circle: '<circle cx="12" cy="12" r="8.5"/>',
  calendar: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  calculator: '<rect x="5" y="3" width="14" height="18" rx="2"/><rect x="8" y="6" width="8" height="4"/><path d="M8.5 14h0M12 14h0M15.5 14h0M8.5 17.5h0M12 17.5h0M15.5 17.5h0"/>',
  hourglass: '<path d="M7 3h10M7 21h10M8 3v3.2l4 4 4-4V3M8 21v-3.2l4-4 4 4V21"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.2 5.2l2.1 2.1M16.7 16.7l2.1 2.1M18.8 5.2l-2.1 2.1M7.3 16.7l-2.1 2.1"/>',
  bell: '<path d="M12 3a6 6 0 00-6 6v3.5L4 16h16l-2-3.5V9a6 6 0 00-6-6z"/><path d="M9.8 19a2.2 2.2 0 004.4 0"/>',
  flame: '<path d="M12 3c3.2 2.6 5 5.4 5 8.5a5 5 0 01-10 0c0-2 1-3 2.5-4.2C10.8 6 11.6 4.6 12 3z"/>',
  trash: '<path d="M4 7h16M9.5 7V4h5v3M6.5 7l1 13h9l1-13"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4.5 4 3.5 3-2.5 4 3.5"/>',
  user: '<circle cx="12" cy="8" r="3.8"/><path d="M4.5 21c0-4 3.4-6.2 7.5-6.2S19.5 17 19.5 21"/>',
  palette: '<path d="M12 3.5a8.5 8.5 0 000 17c1.4 0 2-0.9 2-1.8 0-1.4-1.3-1.7-1.3-2.9 0-0.9 0.7-1.5 1.7-1.5h1.6c2.1 0 3.5-1.5 3.5-3.6C19.5 6.4 16.2 3.5 12 3.5z"/><circle cx="8" cy="10" r="1.2" fill="{c}" stroke="none"/><circle cx="12" cy="8" r="1.2" fill="{c}" stroke="none"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3.2 2"/>',
  send: '<path d="M4 12l16-8-6 8 6 8z"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 017 0v2.5"/>',
  mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/>',
  backspace: '<path d="M9 5h11v14H9L3 12z"/><path d="M12.5 9.5l5 5M17.5 9.5l-5 5"/>',
  filter: '<path d="M3 5h18l-7 8v6l-4-2v-4z"/>',
  share: '<path d="M16 7.5V5h5v5h-2.5"/><path d="M14 10l7-5M18 14v5H5V6h5"/>',
  archive: '<rect x="3.5" y="4.5" width="17" height="4" rx="1"/><path d="M5 8.5V20h14V8.5M9.5 13h5"/>',
  star: '<path d="M12 3.5l2.7 5.6 6.1 0.8-4.4 4.3 1.1 6.1L12 17.4l-5.5 2.9 1.1-6.1L3.2 9.9l6.1-0.8z"/>',
  history: '<path d="M3.5 12a8.5 8.5 0 108.5-8.5A8.4 8.4 0 006 6.5"/><path d="M3.5 3.5v4h4"/><path d="M12 8v4.2l3 1.8"/>',
  today: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/><rect x="7" y="13" width="4" height="4" rx="1" fill="{c}" stroke="none"/>',
  square: '<rect x="4.5" y="4.5" width="15" height="15" rx="1"/>'
};

function icon(name, size, color) {
  var s = size || 20;
  var c = '#' + String(color || INK.text).replace('#', '');
  var inner = (ICONS[name] || ICONS.square).replace(/\{c\}/g, c);
  var svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' + s + '" height="' + s +
    '" viewBox="0 0 24 24" fill="none" stroke="' + c +
    '" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + inner + '</svg>';
  try {
    var n = figma.createNodeFromSvg(svg);
    n.name = 'icon/' + name;
    return n;
  } catch (e) {
    // A malformed glyph must never take the whole generation down with it.
    return box({ name: 'icon/' + name + ' (fallback)', w: s, h: s, stroke: INK.line, r: 2 });
  }
}

// The classic crossed rectangle. Drawn as one SVG so the diagonals land exactly
// on the corners instead of relying on rotated rectangles.
function imageBox(w, h, o) {
  o = o || {};
  var label = o.label === undefined ? 'IMAGE' : o.label;
  var svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' +
    '<rect x="0.5" y="0.5" width="' + (w - 1) + '" height="' + (h - 1) + '" fill="#' + INK.page + '" stroke="#' + INK.line + '" stroke-width="1"/>' +
    '<path d="M0.5 0.5L' + (w - 0.5) + ' ' + (h - 0.5) + 'M' + (w - 0.5) + ' 0.5L0.5 ' + (h - 0.5) + '" stroke="#' + INK.lineSoft + '" stroke-width="1"/>' +
    '</svg>';
  var node;
  try {
    node = figma.createNodeFromSvg(svg);
  } catch (e) {
    node = box({ name: 'Image', w: w, h: h, fill: INK.page, stroke: INK.line });
  }
  node.name = 'Image placeholder' + (label ? ' (' + label + ')' : '');
  return node;
}

function avatar(size) {
  var s = size || 40;
  var svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' + s + '" height="' + s + '" viewBox="0 0 ' + s + ' ' + s + '">' +
    '<circle cx="' + s / 2 + '" cy="' + s / 2 + '" r="' + (s / 2 - 0.5) + '" fill="#' + INK.block + '" stroke="#' + INK.line + '" stroke-width="1"/>' +
    '<circle cx="' + s / 2 + '" cy="' + s * 0.4 + '" r="' + s * 0.15 + '" fill="none" stroke="#' + INK.line + '" stroke-width="1"/>' +
    '<path d="M' + s * 0.24 + ' ' + s * 0.84 + 'a' + s * 0.28 + ' ' + s * 0.26 + ' 0 0 1 ' + s * 0.52 + ' 0" fill="none" stroke="#' + INK.line + '" stroke-width="1"/>' +
    '</svg>';
  var node;
  try {
    node = figma.createNodeFromSvg(svg);
  } catch (e) {
    node = box({ name: 'Avatar', w: s, h: s, fill: INK.block, stroke: INK.line, r: R.pill });
  }
  node.name = 'Avatar';
  return node;
}

/* ------------------------------------------------------- 4. wireframe atoms */

function statusBar(w) {
  var b = box({ name: 'Status bar', w: w, h: 44, dir: 'h', pad: [0, 20], main: 'SPACE_BETWEEN', cross: 'CENTER' });
  put(b, txt('9:41', { size: TYPE.label, style: FONT.medium, color: INK.textMuted }), 'HUG', 'HUG');
  var right = box({ name: 'Indicators', dir: 'h', gap: 5, cross: 'CENTER' });
  put(right, bar(14, 9, { color: INK.blockMid, name: 'Signal' }), 'FIXED', 'FIXED');
  put(right, bar(12, 9, { color: INK.blockMid, name: 'Wifi' }), 'FIXED', 'FIXED');
  put(right, bar(20, 9, { color: INK.blockMid, name: 'Battery' }), 'FIXED', 'FIXED');
  put(b, right, 'HUG', 'HUG');
  return b;
}

/**
 * App bar. The title is centred the way this app's AppBarTheme does
 * (centerTitle: true), which needs equal-width gutters rather than
 * SPACE_BETWEEN — otherwise the title drifts whenever the action count changes.
 */
function appBar(o, w) {
  o = o || {};
  var h = o.height || 56;
  var b = box({ name: 'App bar', w: w, h: h, dir: 'h', pad: [0, 8], gap: 4, cross: 'CENTER', fill: o.fill || INK.paper });
  if (o.divider) {
    b.strokes = fill(INK.lineSoft);
    b.strokeWeight = 1;
    b.strokeAlign = 'INSIDE';
    b.strokeTopWeight = 0;
    b.strokeLeftWeight = 0;
    b.strokeRightWeight = 0;
  }

  var actions = o.actions || [];
  var leadingCount = o.leading ? 1 : 0;
  // Reserve the same width on both sides so the centred title stays centred.
  var gutter = Math.max(leadingCount, actions.length) * 40;

  var left = box({ name: 'Leading', w: Math.max(gutter, 8), h: 40, dir: 'h', gap: 0, cross: 'CENTER' });
  if (o.leading) put(left, iconButton(o.leading), 'FIXED', 'FIXED');
  put(b, left, 'FIXED', 'FIXED');

  var title = o.centered === false
    ? txt(o.title || 'Title', { size: TYPE.title, style: FONT.bold, color: INK.text })
    : txt(o.title || 'Title', { size: TYPE.title, style: FONT.bold, color: INK.text, align: 'CENTER' });
  put(b, title, 'FILL', 'HUG');

  var right = box({ name: 'Actions', w: Math.max(gutter, 8), h: 40, dir: 'h', gap: 0, main: 'MAX', cross: 'CENTER' });
  for (var i = 0; i < actions.length; i++) put(right, iconButton(actions[i]), 'FIXED', 'FIXED');
  put(b, right, 'FIXED', 'FIXED');
  return b;
}

// 40dp box around a 20dp glyph — drawn at the real minimum tap target so the
// wireframe can't promise a layout that fails accessibility later.
function iconButton(name, o) {
  o = o || {};
  var b = box({ name: 'Icon button / ' + name, w: 40, h: 40, dir: 'h', main: 'CENTER', cross: 'CENTER', r: R.pill });
  put(b, icon(name, o.size || 20, o.color || INK.text), 'FIXED', 'FIXED');
  return b;
}

function bottomNav(items, selected, w) {
  var h = 76;
  var b = box({
    name: 'Bottom navigation',
    w: w, h: h, dir: 'h', pad: [10, 4, 10, 4], gap: 0,
    main: 'CENTER', cross: 'CENTER', fill: INK.page
  });
  b.strokes = fill(INK.lineSoft);
  b.strokeWeight = 1;
  b.strokeAlign = 'INSIDE';
  b.strokeBottomWeight = 0;
  b.strokeLeftWeight = 0;
  b.strokeRightWeight = 0;

  for (var i = 0; i < items.length; i++) {
    var on = i === selected;
    var cell = box({ name: 'Tab / ' + items[i].label, dir: 'v', gap: 4, main: 'CENTER', cross: 'CENTER' });
    var pillW = Math.min(52, Math.max(28, (w / items.length) - 8));
    var indicator = box({
      name: on ? 'Indicator (active)' : 'Indicator',
      w: pillW, h: 28, dir: 'h', main: 'CENTER', cross: 'CENTER',
      r: 12, fill: on ? INK.blockMid : undefined
    });
    put(indicator, icon(items[i].icon, 20, on ? INK.text : INK.textMuted), 'FIXED', 'FIXED');
    put(cell, indicator, 'FIXED', 'FIXED');
    put(cell, txt(items[i].label, {
      size: TYPE.caption,
      style: on ? FONT.semi : FONT.regular,
      color: on ? INK.text : INK.textMuted,
      align: 'CENTER'
    }), 'HUG', 'HUG');
    put(b, cell, 'FILL', 'HUG');
  }
  return b;
}

function searchField(placeholder, o) {
  o = o || {};
  var b = box({
    name: 'Search field', w: 200, h: o.height || 48, dir: 'h', pad: [0, 14], gap: 10,
    cross: 'CENTER', fill: INK.page, stroke: INK.line, r: R.input
  });
  put(b, icon('search', 18, INK.textMuted), 'FIXED', 'FIXED');
  put(b, txt(placeholder || 'Search', { size: TYPE.body, color: INK.textMuted, truncate: true }), 'FILL', 'HUG');
  if (o.trailing) put(b, icon(o.trailing, 18, INK.textMuted), 'FIXED', 'FIXED');
  return b;
}

function textInput(o) {
  o = o || {};
  var wrap = box({ name: 'Input / ' + (o.label || 'Field'), dir: 'v', gap: 6 });
  if (o.label) put(wrap, txt(o.label, { size: TYPE.label, style: FONT.medium, color: INK.textMuted }), 'HUG', 'HUG');
  var field = box({
    name: 'Field', w: 200, h: o.height || 52, dir: 'h', pad: [0, 14], gap: 10,
    cross: 'CENTER', stroke: INK.line, r: R.input, fill: INK.paper
  });
  put(field, txt(o.placeholder || 'Placeholder', { size: TYPE.body, color: INK.textMuted, truncate: true }), 'FILL', 'HUG');
  if (o.trailing) put(field, icon(o.trailing, 18, INK.textMuted), 'FIXED', 'FIXED');
  put(wrap, field, 'FILL', 'FIXED');
  if (o.helper) put(wrap, txt(o.helper, { size: TYPE.caption, color: INK.textMuted }), 'FILL', 'HUG');
  return wrap;
}

/** variant: 'primary' (filled) | 'secondary' (outlined) | 'text' */
function button(label, o) {
  o = o || {};
  var variant = o.variant || 'primary';
  var b = box({
    name: 'Button / ' + label,
    w: 160, h: o.height || 48, dir: 'h', pad: [0, 20], gap: 8,
    main: 'CENTER', cross: 'CENTER', r: R.button,
    fill: variant === 'primary' ? INK.solid : (variant === 'secondary' ? INK.paper : undefined),
    stroke: variant === 'secondary' ? INK.line : undefined
  });
  var c = variant === 'primary' ? INK.onSolid : INK.text;
  if (o.icon) put(b, icon(o.icon, 18, c), 'FIXED', 'FIXED');
  put(b, txt(label, { size: TYPE.body, style: FONT.semi, color: c }), 'HUG', 'HUG');
  return b;
}

function fab(o) {
  o = o || {};
  if (o.label) {
    var e = box({
      name: 'FAB (extended) / ' + o.label, w: 10, h: 56, dir: 'h', pad: [0, 20], gap: 10,
      main: 'CENTER', cross: 'CENTER', r: R.button, fill: INK.solid
    });
    put(e, icon(o.icon || 'plus', 22, INK.onSolid), 'FIXED', 'FIXED');
    put(e, txt(o.label, { size: TYPE.body, style: FONT.semi, color: INK.onSolid }), 'HUG', 'HUG');
    e.layoutMode = 'HORIZONTAL';
    e.primaryAxisSizingMode = 'AUTO';
    return e;
  }
  var b = box({ name: 'FAB', w: 56, h: 56, dir: 'h', main: 'CENTER', cross: 'CENTER', r: R.button, fill: INK.solid });
  put(b, icon(o.icon || 'plus', 24, INK.onSolid), 'FIXED', 'FIXED');
  return b;
}

function card(o) {
  o = o || {};
  return box({
    name: o.name || 'Card',
    w: o.w === undefined ? 200 : o.w,
    h: o.h === undefined ? 80 : o.h,
    dir: o.dir || 'v',
    gap: o.gap === undefined ? 10 : o.gap,
    pad: o.pad === undefined ? 14 : o.pad,
    cross: o.cross,
    main: o.main,
    fill: o.fill || INK.paper,
    stroke: INK.line,
    r: R.card
  });
}

function listItem(o) {
  o = o || {};
  var b = card({ name: 'List item', h: o.height || 72, dir: 'h', gap: 12, pad: [12, 14], cross: 'CENTER' });
  if (o.leading === 'avatar') put(b, avatar(40), 'FIXED', 'FIXED');
  else if (o.leading === 'image') put(b, imageBox(48, 48, { label: '' }), 'FIXED', 'FIXED');
  else if (o.leading) put(b, iconTile(o.leading), 'FIXED', 'FIXED');

  var mid = box({ name: 'Text', dir: 'v', gap: 5 });
  put(mid, txt(o.title || 'Item title', { size: TYPE.body, style: FONT.semi, truncate: true }), 'FILL', 'HUG');
  if (o.subtitle !== null) put(mid, copy(o.subtitle || 'Supporting line of detail', { size: TYPE.label, color: INK.textMuted, maxW: 180, truncate: true }), 'FILL', 'HUG');
  put(b, mid, 'FILL', 'HUG');

  if (o.trailing === 'check') put(b, checkbox(o.checked), 'FIXED', 'FIXED');
  else if (o.trailing === 'switch') put(b, toggle(o.on), 'FIXED', 'FIXED');
  else if (o.trailing === 'meta') put(b, txt(o.meta || '12:30', { size: TYPE.caption, color: INK.textMuted }), 'HUG', 'HUG');
  else if (o.trailing) put(b, icon(o.trailing, 20, INK.textMuted), 'FIXED', 'FIXED');
  return b;
}

// A rounded square holding an icon — the leading slot on most cards.
function iconTile(name, o) {
  o = o || {};
  var s = o.size || 40;
  var b = box({ name: 'Icon tile / ' + name, w: s, h: s, dir: 'h', main: 'CENTER', cross: 'CENTER', r: R.chip, fill: o.fill || INK.block });
  put(b, icon(name, Math.round(s * 0.5), o.color || INK.text), 'FIXED', 'FIXED');
  return b;
}

function checkbox(checked) {
  var b = box({
    name: checked ? 'Checkbox (checked)' : 'Checkbox', w: 44, h: 44,
    dir: 'h', main: 'CENTER', cross: 'CENTER'
  });
  var inner = box({
    name: 'Target', w: 26, h: 26, dir: 'h', main: 'CENTER', cross: 'CENTER',
    r: R.pill, stroke: INK.line, fill: checked ? INK.solid : undefined
  });
  if (checked) put(inner, icon('check', 16, INK.onSolid), 'FIXED', 'FIXED');
  put(b, inner, 'FIXED', 'FIXED');
  return b;
}

// The switch graphic is 28dp tall; the wrapper keeps the tap target at the 44dp
// accessible minimum without overflowing a 68dp row that has 12dp padding.
function toggle(on) {
  var wrap = box({ name: on ? 'Switch (on)' : 'Switch (off)', w: 52, h: 44, dir: 'h', main: 'CENTER', cross: 'CENTER' });
  var track = box({
    name: 'Track', w: 48, h: 28, dir: 'h', pad: [0, 3], gap: 0,
    main: on ? 'MAX' : 'MIN', cross: 'CENTER',
    r: R.pill, fill: on ? INK.solid : INK.block, stroke: on ? undefined : INK.line
  });
  put(track, box({ name: 'Knob', w: 20, h: 20, r: R.pill, fill: on ? INK.onSolid : INK.paper, stroke: on ? undefined : INK.line }), 'FIXED', 'FIXED');
  put(wrap, track, 'FIXED', 'FIXED');
  return wrap;
}

function chip(label, o) {
  o = o || {};
  var b = box({
    name: 'Chip / ' + label, w: 10, h: 34, dir: 'h', pad: [0, 12], gap: 6,
    main: 'CENTER', cross: 'CENTER', r: R.chip,
    fill: o.selected ? INK.solid : undefined, stroke: o.selected ? undefined : INK.line
  });
  if (o.icon) put(b, icon(o.icon, 14, o.selected ? INK.onSolid : INK.text), 'FIXED', 'FIXED');
  put(b, txt(label, { size: TYPE.label, style: FONT.medium, color: o.selected ? INK.onSolid : INK.text }), 'HUG', 'HUG');
  b.layoutMode = 'HORIZONTAL';
  b.primaryAxisSizingMode = 'AUTO';
  return b;
}

function segmented(labels, selected) {
  var b = box({
    name: 'Segmented control', w: 200, h: 44, dir: 'h', pad: 3, gap: 3,
    cross: 'CENTER', r: R.chip, fill: INK.page, stroke: INK.line
  });
  for (var i = 0; i < labels.length; i++) {
    var on = i === selected;
    var seg = box({
      name: 'Segment / ' + labels[i], dir: 'h', gap: 6, main: 'CENTER', cross: 'CENTER',
      r: R.chip - 1 > 0 ? R.chip - 1 : 1, fill: on ? INK.solid : undefined
    });
    put(seg, txt(labels[i], { size: TYPE.label, style: on ? FONT.semi : FONT.regular, color: on ? INK.onSolid : INK.text, align: 'CENTER' }), 'HUG', 'HUG');
    put(b, seg, 'FILL', 'FILL');
  }
  return b;
}

function progressBar(pct, o) {
  o = o || {};
  var h = o.height || 10;
  var track = box({ name: 'Progress track', w: 200, h: h, dir: 'h', gap: 0, r: R.pill, fill: INK.block, clip: true });
  var barW = Math.max(2, Math.round(200 * Math.min(Math.max(pct, 0), 1)));
  put(track, box({ name: 'Progress value (' + Math.round(pct * 100) + '%)', w: barW, h: h, r: R.pill, fill: INK.solid }), 'FIXED', 'FILL');
  return track;
}

function sectionHeader(label, iconName) {
  var b = box({ name: 'Section header / ' + label, w: 200, h: 28, dir: 'h', gap: 8, cross: 'CENTER' });
  if (iconName) put(b, icon(iconName, 18, INK.textMuted), 'FIXED', 'FIXED');
  put(b, txt(label, { size: TYPE.label, style: FONT.bold, color: INK.textMuted }), 'FILL', 'HUG');
  return b;
}

function skeletonRow(o) {
  o = o || {};
  var b = box({ name: 'Skeleton row', w: 200, h: 64, dir: 'h', gap: 12, cross: 'CENTER' });
  put(b, box({ name: 'Block', w: 44, h: 44, r: R.chip, fill: INK.block }), 'FIXED', 'FIXED');
  var lines = box({ name: 'Lines', dir: 'v', gap: 8 });
  put(lines, bar(10, 10), 'FILL', 'FIXED');
  put(lines, bar(10, 10), 'FILL', 'FIXED');
  put(b, lines, 'FILL', 'HUG');
  lines.children[1].resize(clampSize(90), 10);
  return b;
}

function emptyState(o) {
  o = o || {};
  var b = box({ name: 'Empty state', w: 200, h: 10, dir: 'v', gap: 14, pad: [24, 24], main: 'CENTER', cross: 'CENTER' });
  var ring = box({ name: 'Glyph', w: 88, h: 88, dir: 'h', main: 'CENTER', cross: 'CENTER', r: R.pill, fill: INK.page, stroke: INK.line, dashed: true });
  put(ring, icon(o.icon || 'doc', 34, INK.textMuted), 'FIXED', 'FIXED');
  put(b, ring, 'FIXED', 'FIXED');
  put(b, txt(o.title || 'Nothing here yet', { size: TYPE.title, style: FONT.semi, align: 'CENTER' }), 'FILL', 'HUG');
  put(b, copy(o.body || 'A short line explaining what appears here and why it is empty.', { size: TYPE.body, color: INK.textMuted, align: 'CENTER', maxW: 220 }), 'FILL', 'HUG');
  if (o.cta) put(b, button(o.cta, { icon: o.ctaIcon }), 'HUG', 'FIXED');
  return b;
}

// Grey wash behind a dialog or sheet. Greyscale on purpose — a black scrim at
// 50% reads as a finished modal, which is the wrong signal in a wireframe.
function scrim(w, h) {
  return box({ name: 'Scrim', w: w, h: h, fill: INK.scrim, fillOpacity: 0.28 });
}

function dialog(o) {
  o = o || {};
  var d = box({
    name: 'Dialog / ' + (o.title || 'Untitled'), w: o.w || 280, h: 10, dir: 'v', gap: 12,
    pad: [22, 22, 14, 22], fill: INK.paper, stroke: INK.line, r: Math.max(R.card, 8)
  });
  d.layoutMode = 'VERTICAL';
  d.primaryAxisSizingMode = 'AUTO';
  put(d, txt(o.title || 'Are you sure?', { size: TYPE.title, style: FONT.bold }), 'FILL', 'HUG');
  put(d, copy(o.body || 'Explain the consequence in one plain sentence.', { size: TYPE.body, color: INK.textMuted, maxW: (o.w || 280) - 44 }), 'FILL', 'HUG');
  var acts = box({ name: 'Actions', dir: 'h', gap: 8, main: 'MAX', cross: 'CENTER' });
  var list = o.actions || ['Cancel', 'Confirm'];
  for (var i = 0; i < list.length; i++) {
    put(acts, button(list[i], { variant: i === list.length - 1 ? 'primary' : 'text', height: 42 }), 'HUG', 'FIXED');
  }
  put(d, acts, 'FILL', 'HUG');
  return d;
}

function bottomSheet(o) {
  o = o || {};
  var s = box({
    name: 'Bottom sheet / ' + (o.title || 'Untitled'), w: o.w || 300, h: 10, dir: 'v', gap: 12,
    pad: [12, 0, 20, 0], fill: INK.paper, stroke: INK.line, r: Math.max(R.sheet, 8)
  });
  s.layoutMode = 'VERTICAL';
  s.primaryAxisSizingMode = 'AUTO';
  var grab = box({ name: 'Grabber row', w: 10, h: 20, dir: 'h', main: 'CENTER', cross: 'CENTER' });
  put(grab, box({ name: 'Grabber', w: 36, h: 4, r: R.pill, fill: INK.blockMid }), 'FIXED', 'FIXED');
  put(s, grab, 'FILL', 'FIXED');
  var head = box({ name: 'Header', dir: 'h', pad: [0, 18], gap: 8, cross: 'CENTER' });
  put(head, txt(o.title || 'Sheet title', { size: TYPE.title, style: FONT.bold, truncate: true }), 'FILL', 'HUG');
  put(head, iconButton('close'), 'FIXED', 'FIXED');
  put(s, head, 'FILL', 'HUG');
  var rows = o.rows || ['Option one', 'Option two', 'Option three'];
  var list = box({ name: 'Options', dir: 'v', gap: 0 });
  for (var i = 0; i < rows.length; i++) {
    var row = box({ name: 'Row / ' + rows[i], dir: 'h', pad: [0, 18], gap: 14, h: 52, cross: 'CENTER' });
    put(row, icon(o.icon || 'circle', 20, INK.textMuted), 'FIXED', 'FIXED');
    put(row, txt(rows[i], { size: TYPE.body, truncate: true }), 'FILL', 'HUG');
    put(list, row, 'FILL', 'FIXED');
  }
  put(s, list, 'FILL', 'HUG');
  return s;
}

// Dashed callout for design notes. Kept visually distinct from real UI so it is
// never mistaken for a component.
function annotation(n, text, w) {
  var b = box({
    name: 'Note ' + n, w: w || 200, h: 10, dir: 'h', gap: 8, pad: [8, 10],
    fill: INK.page, stroke: INK.line, dashed: true, r: 2
  });
  b.layoutMode = 'HORIZONTAL';
  b.counterAxisSizingMode = 'AUTO';
  var badge = box({ name: 'Number', w: 18, h: 18, dir: 'h', main: 'CENTER', cross: 'CENTER', r: R.pill, fill: INK.solid });
  put(badge, txt(String(n), { size: 9, style: FONT.bold, color: INK.onSolid }), 'HUG', 'HUG');
  put(b, badge, 'FIXED', 'FIXED');
  put(b, txt(text, { size: TYPE.caption, color: INK.text }), 'FILL', 'HUG');
  return b;
}

/* --------------------------------------------- 5. composite atoms & shell */

function dayCell(n, o) {
  o = o || {};
  var s = o.size || 40;
  var c = box({
    name: 'Day ' + n + (o.selected ? ' (selected)' : ''),
    w: s, h: o.height || s, dir: 'v', gap: 2, main: 'CENTER', cross: 'CENTER',
    r: R.chip, fill: o.selected ? INK.solid : (o.muted ? undefined : undefined),
    stroke: o.today && !o.selected ? INK.line : undefined
  });
  put(c, txt(String(n), {
    size: TYPE.label,
    style: o.selected || o.today ? FONT.semi : FONT.regular,
    color: o.selected ? INK.onSolid : (o.muted ? INK.blockMid : INK.text),
    align: 'CENTER'
  }), 'HUG', 'HUG');
  if (o.dots) {
    var strip = box({ name: 'Event dots', dir: 'h', gap: 2, main: 'CENTER', cross: 'CENTER' });
    for (var i = 0; i < o.dots; i++) {
      put(strip, box({ name: 'Dot', w: 4, h: 4, r: R.pill, fill: o.selected ? INK.onSolid : INK.solid }), 'FIXED', 'FIXED');
    }
    put(c, strip, 'HUG', 'HUG');
  }
  return c;
}

/**
 * 7 x 6 month grid. Cells are sized from the width so the grid never spills
 * sideways on a narrower device, and cell height is separately capped so a
 * month view can share a screen with an agenda list.
 */
function monthGrid(o) {
  o = o || {};
  var w = o.w || 360;
  var sp = o.spacing === undefined ? 4 : o.spacing;
  var cell = Math.floor((w - sp * 6) / 7);
  var cellH = Math.min(o.cellHeight || cell, cell);
  var g = box({ name: 'Month grid', w: w, h: 10, dir: 'v', gap: sp });
  g.layoutMode = 'VERTICAL';
  g.primaryAxisSizingMode = 'AUTO';

  var names = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  var head = box({ name: 'Weekday labels', dir: 'h', gap: sp, h: 20 });
  for (var d = 0; d < 7; d++) {
    var hc = box({ name: 'Weekday', w: cell, h: 20, dir: 'h', main: 'CENTER', cross: 'CENTER' });
    put(hc, txt(names[d], { size: TYPE.caption, style: FONT.semi, color: INK.textMuted, align: 'CENTER' }), 'HUG', 'HUG');
    put(head, hc, 'FIXED', 'FIXED');
  }
  put(g, head, 'FILL', 'FIXED');

  // A representative month: starts on Wednesday, 31 days, a handful of events.
  var offset = o.startOffset === undefined ? 3 : o.startOffset;
  var days = o.days || 31;
  var eventDays = { 4: 1, 9: 2, 12: 1, 18: 3, 23: 1, 27: 2 };
  var selected = o.selected || 18;
  var today = o.today || 12;
  var n = 1;
  for (var r = 0; r < 6; r++) {
    var row = box({ name: 'Week ' + (r + 1), dir: 'h', gap: sp, h: cellH });
    for (var c = 0; c < 7; c++) {
      var idx = r * 7 + c;
      if (idx < offset) {
        put(row, dayCell(28 + idx, { size: cell, height: cellH, muted: true }), 'FIXED', 'FIXED');
      } else if (n <= days) {
        put(row, dayCell(n, {
          size: cell, height: cellH,
          selected: n === selected,
          today: n === today,
          dots: eventDays[n] || 0
        }), 'FIXED', 'FIXED');
        n++;
      } else {
        put(row, dayCell(n - days, { size: cell, height: cellH, muted: true }), 'FIXED', 'FIXED');
        n++;
      }
    }
    put(g, row, 'FILL', 'FIXED');
  }
  return g;
}

/**
 * Keypad matrix. Widths are computed rather than left to FILL so a label that
 * spans columns (the '=' key in scientific mode) lands on the column grid
 * instead of stretching its row out of alignment — the exact bug this repo's
 * Flutter calculator had.
 */
function keypad(rows, o) {
  o = o || {};
  var w = o.w || 360;
  var cols = o.cols || 4;
  var sp = o.spacing === undefined ? 8 : o.spacing;
  var colW = (w - sp * (cols - 1)) / cols;
  var rowH = o.rowHeight || 56;
  var pad_ = box({ name: 'Keypad', w: w, h: 10, dir: 'v', gap: sp });
  pad_.layoutMode = 'VERTICAL';
  pad_.primaryAxisSizingMode = 'AUTO';

  for (var r = 0; r < rows.length; r++) {
    var row = box({ name: 'Keypad row ' + (r + 1), dir: 'h', gap: sp, h: rowH });
    var labels = rows[r];
    for (var c = 0; c < labels.length; c++) {
      var label = labels[c];
      // Short rows let their last key absorb the leftover columns.
      var span = (c === labels.length - 1 && labels.length < cols) ? cols - (labels.length - 1) : 1;
      var kw = colW * span + sp * (span - 1);
      var emphasis = o.emphasis && o.emphasis.indexOf(label) !== -1;
      var key = box({
        name: 'Key / ' + label, w: kw, h: rowH, dir: 'h', main: 'CENTER', cross: 'CENTER',
        r: R.button, fill: emphasis ? INK.solid : INK.page, stroke: emphasis ? undefined : INK.line
      });
      if (label === 'del') {
        put(key, icon('backspace', 20, emphasis ? INK.onSolid : INK.text), 'FIXED', 'FIXED');
      } else {
        put(key, txt(label, {
          size: o.keySize || TYPE.title,
          style: FONT.medium,
          color: emphasis ? INK.onSolid : INK.text,
          align: 'CENTER'
        }), 'HUG', 'HUG');
      }
      put(row, key, 'FIXED', 'FIXED');
    }
    put(pad_, row, 'FILL', 'FIXED');
  }
  return pad_;
}

function metricTile(o) {
  o = o || {};
  var t = card({ name: 'Metric / ' + (o.title || 'Metric'), h: o.height || 78, dir: 'h', gap: 10, pad: [12, 12], cross: 'CENTER' });
  put(t, iconTile(o.icon || 'clock', { size: 34 }), 'FIXED', 'FIXED');
  var col = box({ name: 'Value', dir: 'v', gap: 3 });
  if (OPT.greek) put(col, bar(58, 15), 'FIXED', 'FIXED');
  else put(col, txt(o.value || '00,000', { size: TYPE.title, style: FONT.bold, truncate: true }), 'FILL', 'HUG');
  put(col, txt(o.title || 'Metric', { size: TYPE.caption, color: INK.textMuted, truncate: true }), 'FILL', 'HUG');
  put(t, col, 'FILL', 'HUG');
  return t;
}

// Two-column tile grid, laid out with explicit widths (Figma auto layout has no
// wrap-with-equal-columns that behaves predictably across versions).
function tileGrid(items, o) {
  o = o || {};
  var w = o.w || 360;
  var cols = o.cols || 2;
  var sp = o.spacing === undefined ? 10 : o.spacing;
  var tileW = (w - sp * (cols - 1)) / cols;
  var g = box({ name: 'Tile grid', w: w, h: 10, dir: 'v', gap: sp });
  g.layoutMode = 'VERTICAL';
  g.primaryAxisSizingMode = 'AUTO';
  for (var i = 0; i < items.length; i += cols) {
    var row = box({ name: 'Tile row', dir: 'h', gap: sp, h: o.height || 78 });
    for (var c = 0; c < cols; c++) {
      var item = items[i + c];
      if (item) {
        var tile = metricTile({ title: item.title, value: item.value, icon: item.icon, height: o.height });
        tile.resize(clampSize(tileW), tile.height);
        put(row, tile, 'FIXED', 'FILL');
      } else {
        put(row, box({ name: 'Empty slot', w: tileW, h: o.height || 78 }), 'FIXED', 'FIXED');
      }
    }
    put(g, row, 'FILL', 'FIXED');
  }
  return g;
}

/**
 * Does everything in this auto-layout stack still fit inside it?
 * Figma resolves auto layout synchronously, so heights read back correctly the
 * moment a child is appended.
 */
function stackFits(stack) {
  var need = stack.paddingTop + stack.paddingBottom;
  var flow = 0;
  for (var i = 0; i < stack.children.length; i++) {
    var c = stack.children[i];
    if (c.layoutPositioning === 'ABSOLUTE') continue;
    need += c.height;
    flow++;
  }
  if (flow > 1) need += (flow - 1) * stack.itemSpacing;
  return need <= stack.height + 0.5;
}

/**
 * Drop optional content, in the order given, until the stack fits its device.
 * This is how one template serves a 320dp phone and an 834dp tablet without a
 * hand-written variant per size: the small screen loses the least important
 * things first instead of clipping the important ones.
 */
function trimToFit(stack, optional) {
  if (!optional) return;
  for (var i = 0; i < optional.length; i++) {
    if (stackFits(stack)) return;
    var node = optional[i];
    if (node && node.parent === stack && node.remove) node.remove();
  }
}

function fitCount(avail, itemH, spacing, min, max) {
  var n = Math.floor((avail + spacing) / (itemH + spacing));
  return Math.max(min === undefined ? 1 : min, Math.min(max === undefined ? 99 : max, n));
}

var CHROME = { status: 44, appBar: 56, nav: 76 };

/**
 * The screen shell every template is built on: device frame, optional status
 * bar / app bar / bottom nav, a FILL body, and absolutely-pinned FAB and
 * overlays. `o.body(body, ctx)` receives the measured space it actually has,
 * so templates size their own content to the device instead of overflowing it.
 */
function screen(o) {
  var root = box({ name: o.name || 'Screen', w: o.w, h: o.h, dir: 'v', gap: 0, fill: o.fill || INK.paper, clip: true });
  var used = 0;

  var showStatus = OPT.statusBar && o.status !== false;
  if (showStatus) {
    put(root, statusBar(o.w), 'FILL', 'FIXED');
    used += CHROME.status;
  }
  if (o.appBar) {
    put(root, appBar(o.appBar, o.w), 'FILL', 'FIXED');
    used += o.appBar.height || CHROME.appBar;
  }

  var showNav = OPT.nav && !!o.nav;
  var navH = showNav ? CHROME.nav : 0;
  var p = pad(o.pad === undefined ? 16 : o.pad);
  var bodyGap = o.gap === undefined ? 12 : o.gap;

  var body = box({
    name: 'Body', w: o.w, h: 10, dir: 'v', gap: bodyGap, pad: p,
    fill: o.bodyFill, main: o.bodyMain, cross: o.bodyCross
  });
  put(root, body, 'FILL', 'FILL');

  var ctx = {
    w: o.w,
    h: o.h,
    innerW: o.w - p[1] - p[3],
    avail: o.h - used - navH - p[0] - p[2],
    gap: bodyGap,
    navH: navH
  };
  // The nav goes in before the body is filled: templates measure the body to
  // decide what fits, and that measurement is only true once the nav exists.
  if (showNav) put(root, bottomNav(o.nav.items, o.nav.selected, o.w), 'FILL', 'FIXED');

  if (o.body) o.body(body, ctx);

  if (o.fab) {
    var f = fab(o.fab);
    pin(root, f, 0, 0);
    f.x = o.w - f.width - 16;
    f.y = o.h - navH - f.height - 16;
  }
  if (o.overlay) o.overlay(root, ctx);
  return root;
}

// Full-bleed scrim plus a centred dialog.
function withDialog(root, ctx, opts) {
  pin(root, scrim(ctx.w, ctx.h), 0, 0);
  var d = dialog({ w: Math.min(300, ctx.w - 48), title: opts.title, body: opts.body, actions: opts.actions });
  pin(root, d, 0, 0);
  d.x = Math.round((ctx.w - d.width) / 2);
  d.y = Math.round((ctx.h - d.height) / 2);
}

// Full-bleed scrim plus a sheet docked to the bottom edge.
function withSheet(root, ctx, opts) {
  pin(root, scrim(ctx.w, ctx.h), 0, 0);
  var s = bottomSheet({ w: ctx.w, title: opts.title, rows: opts.rows, icon: opts.icon });
  pin(root, s, 0, 0);
  s.x = 0;
  s.y = ctx.h - s.height;
}

/* ------------------------------------------------- 6. app-specific fragments */

function stepper(value) {
  var b = box({ name: 'Stepper', w: 10, h: 44, dir: 'h', gap: 2, cross: 'CENTER', r: R.chip, stroke: INK.line });
  b.layoutMode = 'HORIZONTAL';
  b.primaryAxisSizingMode = 'AUTO';
  put(b, iconButton('minus', { size: 16 }), 'FIXED', 'FIXED');
  put(b, txt(value === undefined ? '3' : String(value), { size: TYPE.body, style: FONT.bold, align: 'CENTER' }), 'HUG', 'HUG');
  put(b, iconButton('plus', { size: 16 }), 'FIXED', 'FIXED');
  return b;
}

function noteCard(o) {
  o = o || {};
  var c = card({ name: 'Note card', h: 10, dir: 'v', gap: 8, pad: 14 });
  c.layoutMode = 'VERTICAL';
  c.primaryAxisSizingMode = 'AUTO';
  var head = box({ name: 'Header', dir: 'h', gap: 8, cross: 'CENTER' });
  put(head, txt(o.title || 'Note title', { size: TYPE.body, style: FONT.bold, truncate: true }), 'FILL', 'HUG');
  if (o.pinned) put(head, icon('star', 16, INK.textMuted), 'FIXED', 'FIXED');
  put(c, head, 'FILL', 'HUG');
  put(c, paragraph(2, { size: TYPE.label, w: o.w }), 'FILL', 'HUG');
  var foot = box({ name: 'Meta', dir: 'h', gap: 8, cross: 'CENTER' });
  put(foot, txt(o.date || 'Updated 2 hrs ago', { size: TYPE.caption, color: INK.textMuted }), 'FILL', 'HUG');
  put(foot, icon('more', 16, INK.textMuted), 'FIXED', 'FIXED');
  put(c, foot, 'FILL', 'HUG');
  return c;
}

function habitCard(o) {
  o = o || {};
  var c = card({ name: 'Habit card', h: 76, dir: 'h', gap: 12, pad: [12, 14], cross: 'CENTER' });
  put(c, iconTile(o.icon || 'star', { size: 42 }), 'FIXED', 'FIXED');
  var mid = box({ name: 'Text', dir: 'v', gap: 5 });
  put(mid, txt(o.name || 'Habit name', { size: TYPE.body, style: FONT.semi, truncate: true }), 'FILL', 'HUG');
  var meta = box({ name: 'Meta', dir: 'h', gap: 6, cross: 'CENTER' });
  put(meta, icon('flame', 13, INK.textMuted), 'FIXED', 'FIXED');
  // One truncating line, the way the app ellipsizes it, so a narrow phone
  // shortens the text instead of pushing it off the card.
  var metaText = (o.streak === undefined ? 12 : o.streak) + ' day streak';
  if (o.target) metaText += ' \u00b7 ' + o.target;
  put(meta, txt(metaText, { size: TYPE.caption, color: INK.textMuted, truncate: true }), 'FILL', 'HUG');
  put(mid, meta, 'FILL', 'HUG');
  put(c, mid, 'FILL', 'HUG');
  if (o.counted) put(c, stepper(o.count), 'HUG', 'FIXED');
  else put(c, checkbox(o.done), 'FIXED', 'FIXED');
  return c;
}

function eventRow(o) {
  o = o || {};
  var c = card({ name: 'Event row', h: 64, dir: 'h', gap: 12, pad: [10, 12], cross: 'CENTER' });
  var time = box({ name: 'Time', w: 46, h: 40, dir: 'v', gap: 1, main: 'CENTER', cross: 'CENTER' });
  put(time, txt(o.time || '09:00', { size: TYPE.label, style: FONT.bold, align: 'CENTER' }), 'HUG', 'HUG');
  put(time, txt(o.meridiem || 'AM', { size: 9, color: INK.textMuted, align: 'CENTER' }), 'HUG', 'HUG');
  put(c, time, 'FIXED', 'FIXED');
  put(c, box({ name: 'Category bar', w: 3, h: 34, r: R.pill, fill: INK.solid }), 'FIXED', 'FIXED');
  var mid = box({ name: 'Text', dir: 'v', gap: 4 });
  put(mid, txt(o.title || 'Event title', { size: TYPE.body, style: FONT.semi, truncate: true }), 'FILL', 'HUG');
  put(mid, txt(o.category || 'Category', { size: TYPE.caption, color: INK.textMuted, truncate: true }), 'FILL', 'HUG');
  put(c, mid, 'FILL', 'HUG');
  put(c, icon('right', 18, INK.textMuted), 'FIXED', 'FIXED');
  return c;
}

/* ------------------------------------------------------------ 7. templates */

var APP_TABS = [
  { icon: 'doc', label: 'Notes' },
  { icon: 'checkCircle', label: 'Habits' },
  { icon: 'calendar', label: 'Calendar' },
  { icon: 'calculator', label: 'Calc' },
  { icon: 'hourglass', label: 'Life' },
  { icon: 'gear', label: 'Settings' }
];

var GEN_TABS = [
  { icon: 'square', label: 'Home' },
  { icon: 'search', label: 'Search' },
  { icon: 'star', label: 'Saved' },
  { icon: 'user', label: 'Profile' }
];

function appNav(i) {
  return { items: APP_TABS, selected: i };
}

var TEMPLATES = {};

function template(id, label, group, notes, build) {
  TEMPLATES[id] = { id: id, label: label, group: group, notes: notes || [], build: build };
}

/* ---- generic screens ---- */

template('login', 'Sign in', 'Screens',
  ['Single primary action: everything else on the screen is secondary to it.',
   'Password field needs a reveal toggle and an error state before hand-off.'],
  function (d) {
    return screen({
      name: 'Sign in', w: d.w, h: d.h, pad: [24, 24], gap: 16,
      body: function (b, ctx) {
        var topSpace = put(b, gap(Math.max(8, Math.round(ctx.avail * 0.07))), 'FILL', 'FIXED');
        var logo = box({ name: 'Logo', w: 64, h: 64, dir: 'h', main: 'CENTER', cross: 'CENTER', r: R.box, fill: INK.block, stroke: INK.line });
        put(logo, txt('LOGO', { size: TYPE.caption, style: FONT.bold, color: INK.textMuted }), 'HUG', 'HUG');
        put(b, logo, 'FIXED', 'FIXED');
        put(b, txt('Welcome back', { size: TYPE.headline, style: FONT.bold }), 'FILL', 'HUG');
        put(b, copy('Sign in to pick up where you left off.', { color: INK.textMuted, maxW: ctx.innerW }), 'FILL', 'HUG');
        put(b, gap(8), 'FILL', 'FIXED');
        put(b, textInput({ label: 'Email', placeholder: 'you@example.com' }), 'FILL', 'HUG');
        put(b, textInput({ label: 'Password', placeholder: '••••••••', trailing: 'lock' }), 'FILL', 'HUG');
        var rowf = box({ name: 'Row', dir: 'h', gap: 8, cross: 'CENTER' });
        put(rowf, txt('Forgot password?', { size: TYPE.label, style: FONT.medium, color: INK.text }), 'FILL', 'HUG');
        put(b, rowf, 'FILL', 'HUG');
        put(b, button('Sign in'), 'FILL', 'FIXED');
        var alt = put(b, button('Continue with email link', { variant: 'secondary', icon: 'mail' }), 'FILL', 'FIXED');
        var foot = box({ name: 'Footer', dir: 'h', gap: 6, main: 'CENTER' });
        put(foot, txt('New here?', { size: TYPE.label, color: INK.textMuted }), 'HUG', 'HUG');
        put(foot, txt('Create an account', { size: TYPE.label, style: FONT.semi }), 'HUG', 'HUG');
        put(b, foot, 'FILL', 'HUG');
        trimToFit(b, [topSpace, alt, foot]);
      }
    });
  });

template('signup', 'Sign up', 'Screens',
  ['Ask for the fewest fields that let the account exist.'],
  function (d) {
    return screen({
      name: 'Sign up', w: d.w, h: d.h, pad: [20, 24], gap: 14,
      appBar: { title: 'Create account', leading: 'back' },
      body: function (b, ctx) {
        put(b, copy('Three fields now, the rest later in settings.', { color: INK.textMuted, maxW: ctx.innerW }), 'FILL', 'HUG');
        put(b, textInput({ label: 'Full name', placeholder: 'Your name' }), 'FILL', 'HUG');
        put(b, textInput({ label: 'Email', placeholder: 'you@example.com' }), 'FILL', 'HUG');
        put(b, textInput({ label: 'Password', placeholder: 'At least 8 characters', helper: 'Use 8+ characters with a number.' }), 'FILL', 'HUG');
        var terms = box({ name: 'Terms', dir: 'h', gap: 6, cross: 'CENTER' });
        put(terms, checkbox(true), 'FIXED', 'FIXED');
        put(terms, copy('I agree to the terms and privacy policy.', { size: TYPE.label, color: INK.textMuted, maxW: ctx.innerW - 60 }), 'FILL', 'HUG');
        put(b, terms, 'FILL', 'HUG');
        put(b, button('Create account'), 'FILL', 'FIXED');
      }
    });
  });

template('onboarding', 'Onboarding slide', 'Screens',
  ['Three slides maximum; each one earns its place or gets cut.',
   'Skip must be reachable on every slide.'],
  function (d) {
    return screen({
      name: 'Onboarding', w: d.w, h: d.h, pad: [16, 24, 24, 24], gap: 18,
      body: function (b, ctx) {
        var top = box({ name: 'Skip row', dir: 'h', main: 'MAX' });
        put(top, txt('Skip', { size: TYPE.label, style: FONT.semi, color: INK.textMuted }), 'HUG', 'HUG');
        put(b, top, 'FILL', 'HUG');
        var art = Math.max(120, Math.round(ctx.avail * 0.42));
        put(b, imageBox(ctx.innerW, art, { label: 'ILLUSTRATION' }), 'FIXED', 'FIXED');
        put(b, txt('Everything in one place', { size: TYPE.headline, style: FONT.bold, align: 'CENTER' }), 'FILL', 'HUG');
        put(b, copy('One sentence on the benefit, not the feature list.', { color: INK.textMuted, align: 'CENTER', maxW: ctx.innerW }), 'FILL', 'HUG');
        var dots = box({ name: 'Page dots', dir: 'h', gap: 6, main: 'CENTER', cross: 'CENTER', h: 20 });
        for (var i = 0; i < 3; i++) {
          put(dots, box({ name: 'Dot', w: i === 0 ? 20 : 8, h: 8, r: R.pill, fill: i === 0 ? INK.solid : INK.block }), 'FIXED', 'FIXED');
        }
        put(b, dots, 'FILL', 'FIXED');
        put(b, gap(2), 'FILL', 'FILL');
        put(b, button('Next', { icon: 'right' }), 'FILL', 'FIXED');
      }
    });
  });

template('home', 'Home / dashboard', 'Screens',
  ['The greeting block is the only decorative element; cut it if space gets tight.',
   'Cards are tappable — state the destination for each before hand-off.'],
  function (d) {
    return screen({
      name: 'Home', w: d.w, h: d.h, pad: [12, 16, 8, 16], gap: 14,
      nav: { items: GEN_TABS, selected: 0 },
      appBar: { title: 'Home', centered: false, actions: ['bell', 'more'] },
      body: function (b, ctx) {
        var hero = card({ name: 'Greeting', h: 10, dir: 'h', gap: 12, pad: 14, cross: 'CENTER' });
        hero.layoutMode = 'HORIZONTAL';
        hero.counterAxisSizingMode = 'AUTO';
        put(hero, avatar(44), 'FIXED', 'FIXED');
        var hv = box({ name: 'Text', dir: 'v', gap: 4 });
        put(hv, txt('Good morning', { size: TYPE.label, color: INK.textMuted }), 'FILL', 'HUG');
        put(hv, txt('Here is today', { size: TYPE.title, style: FONT.bold, truncate: true }), 'FILL', 'HUG');
        put(hero, hv, 'FILL', 'HUG');
        put(b, hero, 'FILL', 'HUG');

        put(b, tileGrid([
          { title: 'Open tasks', value: '12', icon: 'checkCircle' },
          { title: 'This week', value: '4', icon: 'calendar' },
          { title: 'Streak', value: '9', icon: 'flame' },
          { title: 'Minutes', value: '340', icon: 'clock' }
        ], { w: ctx.innerW, cols: 2, height: 74 }), 'FILL', 'HUG');

        put(b, sectionHeader('RECENT', 'history'), 'FILL', 'HUG');
        var used = 70 + 74 * 2 + 10 + 28 + ctx.gap * 3;
        var n = fitCount(ctx.avail - used, 72, ctx.gap, 1, 4);
        for (var i = 0; i < n; i++) put(b, listItem({ title: 'Recent item ' + (i + 1), leading: 'square', trailing: 'right' }), 'FILL', 'FIXED');
      }
    });
  });

template('list', 'List + search', 'Screens',
  ['Search filters in place — no results screen of its own.',
   'Row height is 72dp so the whole row is one tap target.'],
  function (d) {
    return screen({
      name: 'List', w: d.w, h: d.h, pad: [12, 16, 8, 16], gap: 10,
      nav: { items: GEN_TABS, selected: 0 },
      appBar: { title: 'Items', actions: ['sort', 'more'] },
      fab: { icon: 'plus' },
      body: function (b, ctx) {
        put(b, searchField('Search items'), 'FILL', 'FIXED');
        var chips = box({ name: 'Filters', dir: 'h', gap: 8, h: 34 });
        put(chips, chip('All', { selected: true }), 'HUG', 'FIXED');
        put(chips, chip('Recent'), 'HUG', 'FIXED');
        put(chips, chip('Starred', { icon: 'star' }), 'HUG', 'FIXED');
        put(b, chips, 'FILL', 'FIXED');
        var n = fitCount(ctx.avail - 48 - 34 - ctx.gap * 2, 72, ctx.gap, 2, 9);
        for (var i = 0; i < n; i++) {
          put(b, listItem({ title: 'Item ' + (i + 1), leading: i % 3 === 0 ? 'avatar' : 'square', trailing: 'right' }), 'FILL', 'FIXED');
        }
      }
    });
  });

template('detail', 'Detail', 'Screens',
  ['Primary action is pinned so it survives a long scroll.'],
  function (d) {
    return screen({
      name: 'Detail', w: d.w, h: d.h, pad: 0, gap: 0,
      appBar: { title: 'Detail', leading: 'back', actions: ['share', 'more'] },
      body: function (b, ctx) {
        put(b, imageBox(ctx.w, Math.max(140, Math.round(ctx.avail * 0.3)), { label: 'HERO' }), 'FIXED', 'FIXED');
        var inner = box({ name: 'Content', dir: 'v', gap: 12, pad: 16 });
        put(b, inner, 'FILL', 'FILL');
        put(inner, txt('Item title goes here', { size: TYPE.headline, style: FONT.bold }), 'FILL', 'HUG');
        var meta = box({ name: 'Meta', dir: 'h', gap: 8, cross: 'CENTER' });
        put(meta, chip('Category'), 'HUG', 'FIXED');
        put(meta, txt('12 min read', { size: TYPE.label, color: INK.textMuted }), 'HUG', 'HUG');
        put(inner, meta, 'FILL', 'HUG');
        var para = put(inner, paragraph(5, { w: ctx.innerW }), 'FILL', 'HUG');
        var rule = put(inner, divider(), 'FILL', 'FIXED');
        var related = put(inner, listItem({ title: 'Related item', leading: 'image', trailing: 'right' }), 'FILL', 'FIXED');
        var spring = put(inner, gap(2), 'FILL', 'FILL');
        var actions = box({ name: 'Actions', dir: 'h', gap: 10 });
        put(actions, button('Save', { variant: 'secondary', icon: 'star' }), 'FILL', 'FIXED');
        put(actions, button('Continue'), 'FILL', 'FIXED');
        put(inner, actions, 'FILL', 'FIXED');
        trimToFit(inner, [spring, related, rule, para]);
      }
    });
  });

template('form', 'Form', 'Screens',
  ['One column, labels above fields, error text reserved under each field.',
   'Save is disabled until the required fields validate.'],
  function (d) {
    return screen({
      name: 'Form', w: d.w, h: d.h, pad: [14, 16], gap: 14,
      appBar: { title: 'New entry', leading: 'close', actions: ['check'] },
      body: function (b, ctx) {
        put(b, textInput({ label: 'Title *', placeholder: 'Add a title' }), 'FILL', 'HUG');
        var rowf = box({ name: 'Row', dir: 'h', gap: 10 });
        put(rowf, textInput({ label: 'Date', placeholder: 'Mar 18, 2026', trailing: 'calendar' }), 'FILL', 'HUG');
        put(rowf, textInput({ label: 'Time', placeholder: '09:00', trailing: 'clock' }), 'FILL', 'HUG');
        put(b, rowf, 'FILL', 'HUG');
        put(b, textInput({ label: 'Category', placeholder: 'Choose one', trailing: 'down' }), 'FILL', 'HUG');
        var notesField = box({ name: 'Input / Notes', dir: 'v', gap: 6 });
        put(notesField, txt('Notes', { size: TYPE.label, style: FONT.medium, color: INK.textMuted }), 'HUG', 'HUG');
        var ta = box({ name: 'Textarea', h: Math.max(70, Math.round(ctx.avail * 0.18)), dir: 'v', pad: 12, stroke: INK.line, r: R.input });
        put(ta, txt('Add description or notes...', { size: TYPE.body, color: INK.textMuted }), 'FILL', 'HUG');
        put(notesField, ta, 'FILL', 'FIXED');
        put(b, notesField, 'FILL', 'HUG');
        var remind = put(b, listItem({ title: 'Remind me', subtitle: '30 minutes before', leading: 'bell', trailing: 'switch', on: true, height: 68 }), 'FILL', 'FIXED');
        var spring = put(b, gap(2), 'FILL', 'FILL');
        put(b, button('Save entry'), 'FILL', 'FIXED');
        trimToFit(b, [spring, remind, notesField]);
      }
    });
  });

template('settingsGeneric', 'Settings list', 'Screens',
  ['Group by what the user is trying to change, not by which module owns it.',
   'Destructive rows sit alone at the bottom.'],
  function (d) {
    return screen({
      name: 'Settings (generic)', w: d.w, h: d.h, pad: [12, 16, 8, 16], gap: 10,
      nav: { items: GEN_TABS, selected: 3 },
      appBar: { title: 'Settings' },
      body: function (b, ctx) {
        put(b, sectionHeader('ACCOUNT', 'user'), 'FILL', 'HUG');
        put(b, listItem({ title: 'Profile', subtitle: 'Name, photo, email', leading: 'user', trailing: 'right' }), 'FILL', 'FIXED');
        put(b, listItem({ title: 'Notifications', subtitle: 'Push and email', leading: 'bell', trailing: 'switch', on: true }), 'FILL', 'FIXED');
        put(b, sectionHeader('APPEARANCE', 'palette'), 'FILL', 'HUG');
        put(b, segmented(['Light', 'Dark', 'System'], 0), 'FILL', 'FIXED');
        var textSize = put(b, listItem({ title: 'Text size', subtitle: 'Default', leading: 'square', trailing: 'right' }), 'FILL', 'FIXED');
        var dangerHead = put(b, sectionHeader('DANGER ZONE', 'trash'), 'FILL', 'HUG');
        var dangerRow = put(b, listItem({ title: 'Delete account', subtitle: 'This cannot be undone', leading: 'trash', trailing: 'right' }), 'FILL', 'FIXED');
        trimToFit(b, [textSize, dangerRow, dangerHead]);
      }
    });
  });

template('profile', 'Profile', 'Screens',
  ['Stats row is three items maximum so it survives narrow phones.'],
  function (d) {
    return screen({
      name: 'Profile', w: d.w, h: d.h, pad: [16, 16, 8, 16], gap: 14,
      nav: { items: GEN_TABS, selected: 3 },
      appBar: { title: 'Profile', actions: ['gear'] },
      body: function (b, ctx) {
        var head = box({ name: 'Identity', dir: 'v', gap: 8, cross: 'CENTER' });
        put(head, avatar(80), 'FIXED', 'FIXED');
        put(head, txt('Display name', { size: TYPE.title, style: FONT.bold, align: 'CENTER' }), 'FILL', 'HUG');
        put(head, txt('@handle', { size: TYPE.label, color: INK.textMuted, align: 'CENTER' }), 'FILL', 'HUG');
        put(b, head, 'FILL', 'HUG');
        var stats = box({ name: 'Stats', dir: 'h', gap: 0, h: 56, cross: 'CENTER' });
        var labels = ['Entries', 'Streak', 'Badges'];
        for (var i = 0; i < 3; i++) {
          var col = box({ name: 'Stat', dir: 'v', gap: 2, main: 'CENTER', cross: 'CENTER' });
          put(col, txt(['128', '9', '4'][i], { size: TYPE.title, style: FONT.bold, align: 'CENTER' }), 'FILL', 'HUG');
          put(col, txt(labels[i], { size: TYPE.caption, color: INK.textMuted, align: 'CENTER' }), 'FILL', 'HUG');
          put(stats, col, 'FILL', 'HUG');
          if (i < 2) put(stats, box({ name: 'Rule', w: 1, h: 32, fill: INK.lineSoft }), 'FIXED', 'FIXED');
        }
        put(b, stats, 'FILL', 'FIXED');
        put(b, button('Edit profile', { variant: 'secondary' }), 'FILL', 'FIXED');
        put(b, divider(), 'FILL', 'FIXED');
        var n = fitCount(ctx.avail - 190 - 56 - 48 - ctx.gap * 5, 68, ctx.gap, 1, 4);
        for (var j = 0; j < n; j++) put(b, listItem({ title: 'Activity ' + (j + 1), leading: 'square', trailing: 'meta', height: 68 }), 'FILL', 'FIXED');
      }
    });
  });

template('searchResults', 'Search + results', 'Screens',
  ['Result count is the confirmation that the query ran.'],
  function (d) {
    return screen({
      name: 'Search', w: d.w, h: d.h, pad: [12, 16, 8, 16], gap: 10,
      nav: { items: GEN_TABS, selected: 1 },
      appBar: { title: 'Search', leading: 'back' },
      body: function (b, ctx) {
        put(b, searchField('habit tracker', { trailing: 'close' }), 'FILL', 'FIXED');
        put(b, txt('24 results', { size: TYPE.label, color: INK.textMuted }), 'FILL', 'HUG');
        var n = fitCount(ctx.avail - 48 - 20 - ctx.gap * 2, 72, ctx.gap, 2, 8);
        for (var i = 0; i < n; i++) put(b, listItem({ title: 'Result ' + (i + 1), leading: 'image', trailing: 'right' }), 'FILL', 'FIXED');
      }
    });
  });

template('emptyGeneric', 'Empty state', 'Screens',
  ['Empty is a state to design, not an accident. Name the next action.'],
  function (d) {
    return screen({
      name: 'Empty state', w: d.w, h: d.h, pad: [12, 16, 8, 16], gap: 10,
      nav: { items: GEN_TABS, selected: 0 },
      appBar: { title: 'Items', actions: ['more'] },
      fab: { icon: 'plus' },
      body: function (b, ctx) {
        put(b, emptyState({
          icon: 'doc',
          title: 'No items yet',
          body: 'Anything you add shows up here, newest first.',
          cta: 'Add the first item', ctaIcon: 'plus'
        }), 'FILL', 'FILL');
      }
    });
  });

template('feed', 'Card feed', 'Screens',
  ['One card = one idea. If a card needs a scrollbar it is a detail screen.'],
  function (d) {
    return screen({
      name: 'Feed', w: d.w, h: d.h, pad: [12, 16, 8, 16], gap: 12,
      nav: { items: GEN_TABS, selected: 0 },
      appBar: { title: 'Feed', actions: ['filter'] },
      body: function (b, ctx) {
        var cardH = Math.max(150, Math.min(180, Math.round(ctx.avail / 2.6)));
        var imgH = Math.round(cardH * 0.5);
        var n = fitCount(ctx.avail, cardH, ctx.gap, 1, 4);
        for (var i = 0; i < n; i++) {
          var c = card({ name: 'Feed card', h: cardH, dir: 'v', gap: 8, pad: 0 });
          put(c, imageBox(ctx.innerW, imgH, { label: '' }), 'FIXED', 'FIXED');
          var inner = box({ name: 'Text', dir: 'v', gap: 6, pad: [0, 12, 12, 12] });
          put(c, inner, 'FILL', 'FILL');
          put(inner, txt('Card headline ' + (i + 1), { size: TYPE.body, style: FONT.bold, truncate: true }), 'FILL', 'HUG');
          put(inner, paragraph(2, { size: TYPE.label, w: ctx.innerW - 24 }), 'FILL', 'HUG');
          put(b, c, 'FILL', 'FIXED');
        }
      }
    });
  });

template('calendarGeneric', 'Calendar month', 'Screens',
  ['Dots, not labels, in the grid — labels never fit seven across.'],
  function (d) {
    return screen({
      name: 'Calendar (generic)', w: d.w, h: d.h, pad: [10, 12, 8, 12], gap: 10,
      nav: { items: GEN_TABS, selected: 0 },
      appBar: { title: 'Calendar', actions: ['today', 'more'] },
      fab: { icon: 'plus', label: 'Add' },
      body: function (b, ctx) {
        var head = box({ name: 'Month header', dir: 'h', gap: 4, cross: 'CENTER', h: 44 });
        put(head, txt('March 2026', { size: TYPE.title, style: FONT.bold }), 'FILL', 'HUG');
        put(head, iconButton('left'), 'FIXED', 'FIXED');
        put(head, iconButton('right'), 'FIXED', 'FIXED');
        put(b, head, 'FILL', 'FIXED');
        var gridH = Math.min(ctx.avail - 44 - ctx.gap, Math.round(ctx.avail * 0.62));
        put(b, monthGrid({ w: ctx.innerW, cellHeight: Math.floor((gridH - 20 - 4 * 6) / 6) }), 'FILL', 'HUG');
        put(b, eventRow({ title: 'Event on the selected day' }), 'FILL', 'FIXED');
      }
    });
  });

template('chat', 'Chat thread', 'Screens',
  ['Composer is pinned to the bottom; the thread scrolls under it.'],
  function (d) {
    return screen({
      name: 'Chat', w: d.w, h: d.h, pad: [12, 14, 10, 14], gap: 10,
      appBar: { title: 'Conversation', leading: 'back', actions: ['more'] },
      body: function (b, ctx) {
        var bubbles = [[false, 2], [true, 1], [false, 3], [true, 2]];
        for (var i = 0; i < bubbles.length; i++) {
          var mine = bubbles[i][0];
          var rowf = box({ name: mine ? 'Message (me)' : 'Message (them)', dir: 'h', gap: 8, main: mine ? 'MAX' : 'MIN' });
          if (!mine) put(rowf, avatar(28), 'FIXED', 'FIXED');
          var bub = box({
            name: 'Bubble', w: Math.round(ctx.innerW * 0.68), h: 10, dir: 'v', gap: 6, pad: 10,
            r: Math.max(R.card - 6, 2), fill: mine ? INK.blockMid : INK.page, stroke: mine ? undefined : INK.line
          });
          bub.layoutMode = 'VERTICAL';
          bub.primaryAxisSizingMode = 'AUTO';
          put(bub, paragraph(bubbles[i][1], { size: TYPE.label, w: Math.round(ctx.innerW * 0.68) - 20 }), 'FILL', 'HUG');
          put(rowf, bub, 'FIXED', 'HUG');
          put(b, rowf, 'FILL', 'HUG');
        }
        put(b, gap(2), 'FILL', 'FILL');
        var composer = box({ name: 'Composer', dir: 'h', gap: 8, cross: 'CENTER', h: 52 });
        var field = box({ name: 'Field', h: 48, dir: 'h', pad: [0, 14], cross: 'CENTER', r: R.pill, stroke: INK.line, fill: INK.page });
        put(field, txt('Message', { size: TYPE.body, color: INK.textMuted }), 'FILL', 'HUG');
        put(composer, field, 'FILL', 'FIXED');
        var send = box({ name: 'Send', w: 48, h: 48, dir: 'h', main: 'CENTER', cross: 'CENTER', r: R.pill, fill: INK.solid });
        put(send, icon('send', 20, INK.onSolid), 'FIXED', 'FIXED');
        put(composer, send, 'FIXED', 'FIXED');
        put(b, composer, 'FILL', 'FIXED');
      }
    });
  });

template('checkout', 'Checkout', 'Screens',
  ['Total is the largest number on the screen and never moves off it.'],
  function (d) {
    return screen({
      name: 'Checkout', w: d.w, h: d.h, pad: [14, 16], gap: 12,
      appBar: { title: 'Checkout', leading: 'back' },
      body: function (b, ctx) {
        put(b, sectionHeader('ORDER', 'archive'), 'FILL', 'HUG');
        for (var i = 0; i < 2; i++) put(b, listItem({ title: 'Line item ' + (i + 1), subtitle: 'Qty 1', leading: 'image', trailing: 'meta', meta: '£19.00' }), 'FILL', 'FIXED');
        put(b, sectionHeader('PAYMENT', 'lock'), 'FILL', 'HUG');
        put(b, listItem({ title: 'Card ending 4242', subtitle: 'Expires 09/29', leading: 'square', trailing: 'right' }), 'FILL', 'FIXED');
        put(b, gap(2), 'FILL', 'FILL');
        var totals = card({ name: 'Totals', h: 10, dir: 'v', gap: 8, pad: 14 });
        totals.layoutMode = 'VERTICAL';
        totals.primaryAxisSizingMode = 'AUTO';
        var rows = [['Subtotal', '£38.00'], ['Delivery', '£2.50'], ['Total', '£40.50']];
        for (var j = 0; j < rows.length; j++) {
          var rowf = box({ name: 'Row', dir: 'h', gap: 8, cross: 'CENTER' });
          var strong = j === rows.length - 1;
          put(rowf, txt(rows[j][0], { size: strong ? TYPE.body : TYPE.label, style: strong ? FONT.bold : FONT.regular, color: strong ? INK.text : INK.textMuted }), 'FILL', 'HUG');
          put(rowf, txt(rows[j][1], { size: strong ? TYPE.title : TYPE.label, style: strong ? FONT.bold : FONT.medium }), 'HUG', 'HUG');
          put(totals, rowf, 'FILL', 'HUG');
        }
        put(b, totals, 'FILL', 'HUG');
        put(b, button('Pay £40.50', { icon: 'lock' }), 'FILL', 'FIXED');
      }
    });
  });

template('loading', 'Loading / skeleton', 'Screens',
  ['Skeletons mirror the real layout, otherwise the page jumps when data lands.'],
  function (d) {
    return screen({
      name: 'Loading', w: d.w, h: d.h, pad: [12, 16, 8, 16], gap: 14,
      nav: { items: GEN_TABS, selected: 0 },
      appBar: { title: 'Items' },
      body: function (b, ctx) {
        var n = fitCount(ctx.avail, 64, 14, 3, 8);
        for (var i = 0; i < n; i++) put(b, skeletonRow(), 'FILL', 'FIXED');
      }
    });
  });

template('dialogDemo', 'Confirm dialog', 'Flows',
  ['Title states the consequence; the confirm label repeats the verb.'],
  function (d) {
    return screen({
      name: 'Dialog state', w: d.w, h: d.h, pad: [12, 16, 8, 16], gap: 10,
      nav: { items: GEN_TABS, selected: 0 },
      appBar: { title: 'Items', actions: ['more'] },
      body: function (b, ctx) {
        var n = fitCount(ctx.avail, 72, ctx.gap, 2, 7);
        for (var i = 0; i < n; i++) put(b, listItem({ title: 'Item ' + (i + 1), leading: 'square', trailing: 'right' }), 'FILL', 'FIXED');
      },
      overlay: function (root, ctx) {
        withDialog(root, ctx, {
          title: 'Move to trash?',
          body: 'You can restore it from Trash for 30 days.',
          actions: ['Cancel', 'Move to trash']
        });
      }
    });
  });

template('sheetDemo', 'Bottom sheet', 'Flows',
  ['A sheet keeps the context visible; a full screen throws it away.'],
  function (d) {
    return screen({
      name: 'Bottom sheet state', w: d.w, h: d.h, pad: [12, 16, 8, 16], gap: 10,
      nav: { items: GEN_TABS, selected: 0 },
      appBar: { title: 'Items', actions: ['sort'] },
      body: function (b, ctx) {
        var n = fitCount(ctx.avail, 72, ctx.gap, 2, 7);
        for (var i = 0; i < n; i++) put(b, listItem({ title: 'Item ' + (i + 1), leading: 'square', trailing: 'right' }), 'FILL', 'FIXED');
      },
      overlay: function (root, ctx) {
        withSheet(root, ctx, {
          title: 'Sort by',
          rows: ['Updated', 'Created', 'Title'],
          icon: 'circle'
        });
      }
    });
  });

/* ---- presets mirroring this repo's Flutter app (lib/features/*.dart) ---- */

template('appNotes', 'Notes', 'This app',
  ['Search filters the list in place; the clear button empties the field.',
   'Cards hug their content, so a long title pushes the preview down instead of clipping.'],
  function (d) {
    return screen({
      name: 'App / Notes', w: d.w, h: d.h, pad: [10, 16, 8, 16], gap: 10,
      nav: appNav(0),
      appBar: { title: 'Notes', actions: ['sort', 'more'] },
      fab: { icon: 'plus' },
      body: function (b, ctx) {
        put(b, searchField('Search notes by title or content...'), 'FILL', 'FIXED');
        var n = fitCount(ctx.avail - 48 - ctx.gap, 116, ctx.gap, 1, 5);
        for (var i = 0; i < n; i++) {
          put(b, noteCard({
            title: ['Shopping list', 'Lecture notes — week 7', 'Ideas for the project', 'Recipe: dal'][i % 4],
            date: 'Updated ' + (i + 1) + ' hr ago',
            pinned: i === 0,
            w: ctx.innerW
          }), 'FILL', 'HUG');
        }
      }
    });
  });

template('appNotesEmpty', 'Notes — empty', 'This app',
  ['The empty state carries the only call to action, so the FAB is not the only way in.'],
  function (d) {
    return screen({
      name: 'App / Notes (empty)', w: d.w, h: d.h, pad: [10, 16, 8, 16], gap: 10,
      nav: appNav(0),
      appBar: { title: 'Notes', actions: ['sort', 'more'] },
      fab: { icon: 'plus' },
      body: function (b, ctx) {
        put(b, searchField('Search notes by title or content...'), 'FILL', 'FIXED');
        put(b, emptyState({
          icon: 'doc',
          title: 'No notes yet',
          body: 'Write the first one and it will appear here, newest first.',
          cta: 'Create First Note', ctaIcon: 'plus'
        }), 'FILL', 'FILL');
      }
    });
  });

template('appHabits', 'Habits', 'This app',
  ['Progress header is the answer to "am I done today?" — it stays above the list.',
   'Counted habits get a stepper, yes/no habits get a checkbox. Both tap targets are 44dp+.'],
  function (d) {
    return screen({
      name: 'App / Habits', w: d.w, h: d.h, pad: [10, 16, 8, 16], gap: 10,
      nav: appNav(1),
      appBar: { title: 'Habit Tracker', actions: ['search', 'more'] },
      fab: { icon: 'plus' },
      body: function (b, ctx) {
        var head = card({ name: 'Progress header', h: 10, dir: 'h', gap: 14, pad: 14, cross: 'CENTER' });
        head.layoutMode = 'HORIZONTAL';
        head.counterAxisSizingMode = 'AUTO';
        var ring = box({ name: 'Ring', w: 52, h: 52, dir: 'h', main: 'CENTER', cross: 'CENTER', r: R.pill, fill: INK.block, stroke: INK.line });
        put(ring, txt('80%', { size: TYPE.label, style: FONT.bold, align: 'CENTER' }), 'HUG', 'HUG');
        put(head, ring, 'FIXED', 'FIXED');
        var col = box({ name: 'Text', dir: 'v', gap: 8 });
        var topRow = box({ name: 'Row', dir: 'h', gap: 8, cross: 'CENTER' });
        put(topRow, txt('4 of 5 Habits Done', { size: TYPE.body, style: FONT.bold, truncate: true }), 'FILL', 'HUG');
        put(topRow, txt('80%', { size: TYPE.label, style: FONT.semi, color: INK.textMuted }), 'HUG', 'HUG');
        put(col, topRow, 'FILL', 'HUG');
        put(col, progressBar(0.8, { height: 8 }), 'FILL', 'FIXED');
        put(col, txt('Keep going — one habit left today.', { size: TYPE.caption, color: INK.textMuted, truncate: true }), 'FILL', 'HUG');
        put(head, col, 'FILL', 'HUG');
        put(b, head, 'FILL', 'HUG');

        var habits = [
          { name: 'Drink water', icon: 'square', streak: 12, counted: true, count: 6, target: 'Target 8' },
          { name: 'Read 20 pages', icon: 'doc', streak: 5, done: true },
          { name: 'Workout', icon: 'flame', streak: 21, done: true },
          { name: 'Meditate', icon: 'star', streak: 3, done: false },
          { name: 'Sleep by 11', icon: 'clock', streak: 8, done: true }
        ];
        var n = fitCount(ctx.avail - 92 - ctx.gap, 76, ctx.gap, 1, habits.length);
        for (var i = 0; i < n; i++) put(b, habitCard(habits[i]), 'FILL', 'FIXED');
      }
    });
  });

template('appCalendar', 'Calendar', 'This app',
  ['Month / Week / Agenda is one segmented control, not three screens.',
   'Grid cells shrink to fit; event count shows as dots because labels never fit seven across.',
   'List padding leaves 96dp at the bottom so the extended FAB never covers the last row.'],
  function (d) {
    return screen({
      name: 'App / Calendar', w: d.w, h: d.h, pad: [10, 12, 8, 12], gap: 10,
      nav: appNav(2),
      appBar: { title: 'Calendar', actions: ['search', 'today'] },
      fab: { icon: 'plus', label: 'Add Event' },
      body: function (b, ctx) {
        put(b, segmented(['Month', 'Week', 'Agenda'], 0), 'FILL', 'FIXED');
        var head = box({ name: 'Month header', dir: 'h', gap: 2, cross: 'CENTER', h: 44 });
        put(head, txt('March 2026', { size: TYPE.title, style: FONT.bold, truncate: true }), 'FILL', 'HUG');
        put(head, iconButton('left'), 'FIXED', 'FIXED');
        put(head, iconButton('right'), 'FIXED', 'FIXED');
        put(b, head, 'FILL', 'FIXED');

        var spent = 44 + 44 + ctx.gap * 2;
        var left = ctx.avail - spent;
        // Give the grid at most 58% of what is left so the agenda below it is
        // never reduced to a sliver.
        var gridBudget = Math.round(left * 0.58);
        var cellH = Math.max(26, Math.floor((gridBudget - 20 - 4 * 6) / 6));
        put(b, monthGrid({ w: ctx.innerW, cellHeight: cellH }), 'FILL', 'HUG');
        put(b, sectionHeader('WED 18 MARCH · 3 EVENTS', 'calendar'), 'FILL', 'HUG');
        var gridH = 20 + (cellH + 4) * 6;
        var n = fitCount(left - gridH - 28 - 96 - ctx.gap * 2, 64, ctx.gap, 1, 3);
        var events = [
          { time: '09:00', meridiem: 'AM', title: 'Lecture — Interaction Design', category: 'University' },
          { time: '13:30', meridiem: 'PM', title: 'Gym session', category: 'Health' },
          { time: '18:00', meridiem: 'PM', title: 'Call home', category: 'Personal' }
        ];
        for (var i = 0; i < n; i++) put(b, eventRow(events[i]), 'FILL', 'FIXED');
      }
    });
  });

template('appCalc', 'Calculator — basic', 'This app',
  ['The display is bottom-anchored and keeps the expression above the answer, so the result is never the thing that gets clipped.',
   'Keypad is a strict 4-column grid: the bottom row has four keys, so nothing stretches out of line.'],
  function (d) {
    return screen({
      name: 'App / Calculator (basic)', w: d.w, h: d.h, pad: [8, 10, 8, 10], gap: 10,
      nav: appNav(3),
      appBar: { title: 'Calculator', actions: ['history'] },
      body: function (b, ctx) {
        var display = card({ name: 'Display', h: 10, dir: 'v', gap: 6, pad: [16, 16], main: 'MAX', cross: 'MAX', fill: INK.page });
        put(b, display, 'FILL', 'FILL');
        put(display, txt('125 × 4 +', { size: TYPE.title, color: INK.textMuted, align: 'RIGHT' }), 'FILL', 'HUG');
        put(display, txt('500', { size: TYPE.display, style: FONT.bold, align: 'RIGHT' }), 'FILL', 'HUG');

        var toggle_ = box({ name: 'Scientific toggle', h: 44, dir: 'h', gap: 10, pad: [0, 14], cross: 'CENTER', r: R.chip, stroke: INK.line });
        put(toggle_, icon('calculator', 18, INK.textMuted), 'FIXED', 'FIXED');
        put(toggle_, txt('Scientific OFF', { size: TYPE.label, style: FONT.semi, truncate: true }), 'FILL', 'HUG');
        put(toggle_, toggle(false), 'FIXED', 'FIXED');
        put(b, toggle_, 'FILL', 'FIXED');

        var rows = [
          ['C', 'CE', 'del', '÷'],
          ['7', '8', '9', '×'],
          ['4', '5', '6', '−'],
          ['1', '2', '3', '+'],
          ['±', '0', '.', '=']
        ];
        var rowH = Math.max(44, Math.min(62, Math.floor((ctx.avail * 0.52 - 8 * 4) / 5)));
        put(b, keypad(rows, { w: ctx.innerW, cols: 4, rowHeight: rowH, emphasis: ['='] }), 'FILL', 'HUG');
      }
    });
  });

template('appCalcSci', 'Calculator — scientific', 'This app',
  ['Scientific mode is 5 columns x 8 rows. The last row has two keys, so "=" absorbs the four spare columns and still lands on the column grid.',
   'Rows get shorter, never narrower — the display keeps its minimum height so the answer stays visible.'],
  function (d) {
    return screen({
      name: 'App / Calculator (scientific)', w: d.w, h: d.h, pad: [8, 10, 8, 10], gap: 8,
      nav: appNav(3),
      appBar: { title: 'Calculator', actions: ['history'] },
      body: function (b, ctx) {
        var display = card({ name: 'Display', h: 10, dir: 'v', gap: 4, pad: [12, 14], main: 'MAX', cross: 'MAX', fill: INK.page });
        put(b, display, 'FILL', 'FILL');
        put(display, txt('sin(30) + √16 ×', { size: TYPE.body, color: INK.textMuted, align: 'RIGHT' }), 'FILL', 'HUG');
        put(display, txt('4.5', { size: TYPE.headline, style: FONT.bold, align: 'RIGHT' }), 'FILL', 'HUG');

        var toggle_ = box({ name: 'Scientific toggle', h: 46, dir: 'h', gap: 10, pad: [0, 14], cross: 'CENTER', r: R.chip, fill: INK.blockMid });
        put(toggle_, icon('calculator', 18, INK.text), 'FIXED', 'FIXED');
        put(toggle_, txt('Scientific ON', { size: TYPE.label, style: FONT.semi, truncate: true }), 'FILL', 'HUG');
        put(toggle_, toggle(true), 'FIXED', 'FIXED');
        put(b, toggle_, 'FILL', 'FIXED');

        var rows = [
          ['MC', 'MR', 'M+', 'M-', 'del'],
          ['sin', 'cos', 'tan', 'log', 'ln'],
          ['(', ')', '^', 'x²', '%'],
          ['C', 'CE', '√', 'π', '÷'],
          ['7', '8', '9', 'e', '×'],
          ['4', '5', '6', '±', '−'],
          ['1', '2', '3', '0', '+'],
          ['.', '=']
        ];
        var rowH = Math.max(34, Math.min(48, Math.floor((ctx.avail * 0.62 - 6 * 7) / 8)));
        put(b, keypad(rows, { w: ctx.innerW, cols: 5, rowHeight: rowH, spacing: 6, keySize: TYPE.body, emphasis: ['='] }), 'FILL', 'HUG');
      }
    });
  });

template('appLife', 'Life Journey', 'This app',
  ['One live-updating screen: the meter, the remaining split and the totals all tick from the same date of birth.',
   'Metric tiles are content-sized, not a fixed aspect ratio, so large numbers and big text settings do not clip.'],
  function (d) {
    return screen({
      name: 'App / Life Journey', w: d.w, h: d.h, pad: [10, 16, 8, 16], gap: 10,
      nav: appNav(4),
      appBar: { title: 'Life Journey', actions: ['more'] },
      body: function (b, ctx) {
        var meter = card({ name: 'Life progress meter', h: 10, dir: 'v', gap: 10, pad: 14 });
        meter.layoutMode = 'VERTICAL';
        meter.primaryAxisSizingMode = 'AUTO';
        var mh = box({ name: 'Row', dir: 'h', gap: 8, cross: 'CENTER' });
        put(mh, txt('Life Progress Meter', { size: TYPE.body, style: FONT.bold, truncate: true }), 'FILL', 'HUG');
        put(mh, txt('27.4%', { size: TYPE.title, style: FONT.bold }), 'HUG', 'HUG');
        put(meter, mh, 'FILL', 'HUG');
        put(meter, progressBar(0.274, { height: 10 }), 'FILL', 'FIXED');
        put(meter, txt('Based on a life expectancy of 80 years — tap to adjust', { size: TYPE.caption, color: INK.textMuted, truncate: true }), 'FILL', 'HUG');
        put(b, meter, 'FILL', 'HUG');

        var rem = card({ name: 'Remaining', h: 82, dir: 'h', gap: 0, pad: [12, 8], cross: 'CENTER' });
        var units = [['58', 'YEARS'], ['4', 'MONTHS'], ['11', 'DAYS']];
        for (var i = 0; i < 3; i++) {
          var col = box({ name: 'Unit / ' + units[i][1], dir: 'v', gap: 3, main: 'CENTER', cross: 'CENTER' });
          put(col, txt(units[i][0], { size: TYPE.headline, style: FONT.bold, align: 'CENTER' }), 'FILL', 'HUG');
          put(col, txt(units[i][1], { size: 9, style: FONT.medium, color: INK.textMuted, align: 'CENTER' }), 'FILL', 'HUG');
          put(rem, col, 'FILL', 'HUG');
          if (i < 2) put(rem, box({ name: 'Rule', w: 1, h: 36, fill: INK.lineSoft }), 'FIXED', 'FIXED');
        }
        put(b, rem, 'FILL', 'FIXED');

        var tiles = [
          { title: 'Total Days', value: '7,980', icon: 'today' },
          { title: 'Total Weeks', value: '1,140', icon: 'calendar' },
          { title: 'Total Hours', value: '191,520', icon: 'clock' },
          { title: 'Total Minutes', value: '11.5M', icon: 'history' }
        ];
        var used = 96 + 82 + ctx.gap * 2;
        var rowsFit = fitCount(ctx.avail - used, 78, 10, 1, 2);
        put(b, tileGrid(tiles.slice(0, rowsFit * 2), { w: ctx.innerW, cols: 2, height: 78 }), 'FILL', 'HUG');
      }
    });
  });

template('appLifeEmpty', 'Life Journey — no DOB', 'This app',
  ['Nothing on this screen can be computed without a date of birth, so the whole body is the prompt.'],
  function (d) {
    return screen({
      name: 'App / Life Journey (no DOB)', w: d.w, h: d.h, pad: [10, 16, 8, 16], gap: 10,
      nav: appNav(4),
      appBar: { title: 'Life Journey' },
      body: function (b, ctx) {
        put(b, emptyState({
          icon: 'hourglass',
          title: 'Set your date of birth',
          body: 'Everything on this screen is calculated from it. Nothing is sent anywhere.',
          cta: 'Set Date of Birth', ctaIcon: 'calendar'
        }), 'FILL', 'FILL');
      }
    });
  });

template('appSettings', 'Settings', 'This app',
  ['Four sections in a fixed order: Appearance, Notifications, Data, About.',
   'The accent row wraps rather than scrolling sideways, and each swatch is an announced button.',
   'Data Management holds the only destructive actions and sits below everything else.'],
  function (d) {
    return screen({
      name: 'App / Settings', w: d.w, h: d.h, pad: [10, 16, 8, 16], gap: 10,
      nav: appNav(5),
      appBar: { title: 'Settings' },
      body: function (b, ctx) {
        put(b, sectionHeader('APPEARANCE', 'palette'), 'FILL', 'HUG');
        var app = card({ name: 'Appearance', h: 10, dir: 'v', gap: 12, pad: 14 });
        app.layoutMode = 'VERTICAL';
        app.primaryAxisSizingMode = 'AUTO';
        put(app, segmented(['Light', 'Dark', 'System'], 2), 'FILL', 'FIXED');
        var accRow = box({ name: 'Accent row', dir: 'h', gap: 8, cross: 'CENTER' });
        put(accRow, txt('Accent colour', { size: TYPE.label, style: FONT.medium, truncate: true }), 'FILL', 'HUG');
        put(accRow, txt('More', { size: TYPE.caption, style: FONT.semi, color: INK.textMuted }), 'HUG', 'HUG');
        put(app, accRow, 'FILL', 'HUG');
        // Six swatches must fit the card even on a 320dp phone, so the gap comes
        // from the available width rather than being fixed.
        var swatchSize = 36;
        var swatchGap = Math.max(4, Math.min(10, Math.floor((ctx.innerW - 28 - 6 * swatchSize) / 5)));
        var sw = box({ name: 'Swatches', dir: 'h', gap: swatchGap, cross: 'CENTER', h: 44 });
        for (var i = 0; i < 6; i++) {
          var s = box({
            name: 'Swatch ' + (i + 1) + (i === 0 ? ' (selected)' : ''),
            w: swatchSize, h: swatchSize, dir: 'h', main: 'CENTER', cross: 'CENTER', r: R.pill,
            fill: i === 0 ? INK.solid : INK.block, stroke: i === 0 ? undefined : INK.line
          });
          if (i === 0) put(s, icon('check', 18, INK.onSolid), 'FIXED', 'FIXED');
          put(sw, s, 'FIXED', 'FIXED');
        }
        put(app, sw, 'FILL', 'FIXED');
        put(b, app, 'FILL', 'HUG');

        put(b, sectionHeader('NOTIFICATIONS', 'bell'), 'FILL', 'HUG');
        put(b, listItem({ title: 'Enable Notifications', subtitle: 'Reminders for habits and events', leading: 'bell', trailing: 'switch', on: true, height: 68 }), 'FILL', 'FIXED');

        put(b, sectionHeader('DATA MANAGEMENT', 'archive'), 'FILL', 'HUG');
        var left = ctx.avail - (28 + 150 + 28 + 68 + 28 + ctx.gap * 5);
        var rows = [
          { title: 'Export All Data', subtitle: 'Save a backup file', leading: 'share' },
          { title: 'Import Data', subtitle: 'Restore from a backup file', leading: 'archive' },
          { title: 'Clear All Data', subtitle: 'This cannot be undone', leading: 'trash' }
        ];
        var n = fitCount(left, 68, ctx.gap, 1, 3);
        for (var j = 0; j < n; j++) {
          put(b, listItem({ title: rows[j].title, subtitle: rows[j].subtitle, leading: rows[j].leading, trailing: 'right', height: 68 }), 'FILL', 'FIXED');
        }
      }
    });
  });

/* ---------------------------------------------------------- 8. kit board */

/**
 * A specimen board of every atom, so the file has a visible vocabulary rather
 * than a pile of one-off frames. Each specimen is promoted to a real component
 * where the editor allows it, so swapping one updates every instance.
 */
function buildKit(w) {
  var width = w || 720;
  var board = box({
    name: 'Wireframe kit', w: width, h: 10, dir: 'v', gap: 22, pad: 28,
    fill: INK.paper, stroke: INK.line, r: 4
  });
  board.layoutMode = 'VERTICAL';
  board.primaryAxisSizingMode = 'AUTO';

  put(board, txt('LO-FI WIREFRAME KIT', { size: TYPE.title, style: FONT.bold }), 'FILL', 'HUG');
  put(board, txt('Greyscale only. Every part is editable; nothing here implies a final visual design.', { size: TYPE.label, color: INK.textMuted }), 'FILL', 'HUG');
  put(board, divider(), 'FILL', 'FIXED');

  var inner = width - 56;
  var specimens = [
    ['Status bar', function () { return statusBar(inner); }, 'FILL'],
    ['App bar', function () { return appBar({ title: 'Screen title', leading: 'back', actions: ['search', 'more'] }, inner); }, 'FILL'],
    ['Bottom navigation', function () { return bottomNav(GEN_TABS, 0, inner); }, 'FILL'],
    ['Search field', function () { return searchField('Search'); }, 'FILL'],
    ['Text input', function () { return textInput({ label: 'Label', placeholder: 'Placeholder', helper: 'Helper text' }); }, 'FILL'],
    ['Button / primary', function () { return button('Primary action'); }, 'HUG'],
    ['Button / secondary', function () { return button('Secondary', { variant: 'secondary' }); }, 'HUG'],
    ['FAB', function () { return fab({ icon: 'plus' }); }, 'FIXED'],
    ['FAB / extended', function () { return fab({ icon: 'plus', label: 'Add item' }); }, 'HUG'],
    ['List item', function () { return listItem({ title: 'List item title', leading: 'avatar', trailing: 'right' }); }, 'FILL'],
    ['List item / switch', function () { return listItem({ title: 'Setting name', subtitle: 'What it changes', leading: 'bell', trailing: 'switch', on: true }); }, 'FILL'],
    ['Card', function () { var c = card({ h: 10, dir: 'v', gap: 8, pad: 14 }); c.primaryAxisSizingMode = 'AUTO'; put(c, txt('Card title', { size: TYPE.body, style: FONT.bold }), 'FILL', 'HUG'); put(c, paragraph(2, { size: TYPE.label, w: inner }), 'FILL', 'HUG'); return c; }, 'FILL'],
    ['Segmented control', function () { return segmented(['One', 'Two', 'Three'], 0); }, 'FILL'],
    ['Chips', function () { var r2 = box({ name: 'Chips', dir: 'h', gap: 8, h: 34 }); put(r2, chip('Selected', { selected: true }), 'HUG', 'FIXED'); put(r2, chip('Default'), 'HUG', 'FIXED'); put(r2, chip('With icon', { icon: 'star' }), 'HUG', 'FIXED'); return r2; }, 'FILL'],
    ['Checkbox', function () { var r3 = box({ name: 'Checkboxes', dir: 'h', gap: 8, h: 44, cross: 'CENTER' }); put(r3, checkbox(false), 'FIXED', 'FIXED'); put(r3, checkbox(true), 'FIXED', 'FIXED'); return r3; }, 'HUG'],
    ['Switch', function () { var r4 = box({ name: 'Switches', dir: 'h', gap: 8, h: 48, cross: 'CENTER' }); put(r4, toggle(false), 'FIXED', 'FIXED'); put(r4, toggle(true), 'FIXED', 'FIXED'); return r4; }, 'HUG'],
    ['Stepper', function () { return stepper(3); }, 'HUG'],
    ['Progress bar', function () { return progressBar(0.65); }, 'FILL'],
    ['Section header', function () { return sectionHeader('SECTION LABEL', 'archive'); }, 'FILL'],
    ['Divider', function () { return divider(); }, 'FILL'],
    ['Avatar', function () { return avatar(48); }, 'FIXED'],
    ['Image placeholder', function () { return imageBox(inner, 110); }, 'FIXED'],
    ['Skeleton row', function () { return skeletonRow(); }, 'FILL'],
    ['Metric tile', function () { return metricTile({ title: 'Total days', value: '7,980', icon: 'today' }); }, 'FILL'],
    ['Empty state', function () { return emptyState({ title: 'Nothing here yet', body: 'Say what appears here and how to start.', cta: 'Primary action' }); }, 'FILL'],
    ['Dialog', function () { return dialog({ w: Math.min(300, inner) }); }, 'FIXED'],
    ['Bottom sheet', function () { return bottomSheet({ w: inner }); }, 'FIXED'],
    ['Month grid', function () { return monthGrid({ w: inner, cellHeight: 34 }); }, 'FILL'],
    ['Keypad', function () { return keypad([['7', '8', '9', '÷'], ['4', '5', '6', '×'], ['1', '2', '3', '−'], ['±', '0', '.', '=']], { w: inner, cols: 4, rowHeight: 48, emphasis: ['='] }); }, 'FILL'],
    ['Annotation', function () { return annotation(1, 'A design note. Never mistaken for a component.', inner); }, 'FILL']
  ];

  for (var i = 0; i < specimens.length; i++) {
    var group = box({ name: specimens[i][0], dir: 'v', gap: 8 });
    put(group, txt(specimens[i][0].toUpperCase(), { size: 9, style: FONT.bold, color: INK.textMuted }), 'FILL', 'HUG');
    var node = specimens[i][1]();
    put(group, node, specimens[i][2] === 'FILL' ? 'FILL' : (specimens[i][2] === 'HUG' ? 'HUG' : 'FIXED'), 'HUG');
    put(board, group, 'FILL', 'HUG');
    try {
      // Promote to a component so edits propagate. Harmless if unsupported.
      if (figma.createComponentFromNode) figma.createComponentFromNode(node);
    } catch (e) { /* stays a frame */ }
  }
  return board;
}

/* --------------------------------------------------------- 9. placement */

// Drop new work to the right of whatever is already on the page, so repeated
// runs never land on top of each other.
function nextOrigin() {
  var kids = figma.currentPage.children;
  if (!kids || kids.length === 0) return { x: 0, y: 0 };
  var maxX = -Infinity;
  var minY = Infinity;
  for (var i = 0; i < kids.length; i++) {
    var k = kids[i];
    if (typeof k.x !== 'number') continue;
    maxX = Math.max(maxX, k.x + (k.width || 0));
    minY = Math.min(minY, k.y);
  }
  if (maxX === -Infinity) return { x: 0, y: 0 };
  return { x: Math.round(maxX + 140), y: Math.round(minY) };
}

function notesPanel(list, w) {
  var p = box({ name: 'Notes', w: w, h: 10, dir: 'v', gap: 6 });
  p.layoutMode = 'VERTICAL';
  p.primaryAxisSizingMode = 'AUTO';
  for (var i = 0; i < list.length; i++) put(p, annotation(i + 1, list[i], w), 'FILL', 'HUG');
  return p;
}

async function ensureFonts() {
  var candidates = [
    { family: 'Inter', regular: 'Regular', medium: 'Medium', semi: 'Semi Bold', bold: 'Bold' },
    { family: 'Roboto', regular: 'Regular', medium: 'Medium', semi: 'Medium', bold: 'Bold' },
    { family: 'Helvetica', regular: 'Regular', medium: 'Regular', semi: 'Bold', bold: 'Bold' },
    { family: 'Arial', regular: 'Regular', medium: 'Regular', semi: 'Bold', bold: 'Bold' }
  ];
  for (var i = 0; i < candidates.length; i++) {
    var c = candidates[i];
    try {
      await figma.loadFontAsync({ family: c.family, style: c.regular });
      await figma.loadFontAsync({ family: c.family, style: c.medium });
      await figma.loadFontAsync({ family: c.family, style: c.semi });
      await figma.loadFontAsync({ family: c.family, style: c.bold });
      FONT = c;
      return c;
    } catch (e) { /* try the next family */ }
  }
  throw new Error('Could not load a wireframe font (tried Inter, Roboto, Helvetica, Arial).');
}

function applyOptions(o) {
  o = o || {};
  OPT.greek = !!o.greek;
  OPT.statusBar = o.statusBar !== false;
  OPT.nav = o.nav !== false;
  OPT.annotate = !!o.annotate;
  OPT.roundness = o.roundness === 'app' ? 'app' : 'sharp';
  setRoundness(OPT.roundness);
}

/**
 * Build the requested templates and lay them out in rows.
 * Returns the created top-level nodes.
 */
function generate(ids, device, options) {
  applyOptions(options);
  var made = [];
  var origin = nextOrigin();
  var perRow = Math.max(1, Math.min(6, ids.length));
  var colGap = 64;
  var rowGap = 120;
  var rowHeight = device.h + (OPT.annotate ? 190 : 0);

  for (var i = 0; i < ids.length; i++) {
    var t = TEMPLATES[ids[i]];
    if (!t) continue;
    var frame = t.build(device);
    frame.name = t.label + ' — ' + device.w + '×' + device.h;
    figma.currentPage.appendChild(frame);
    var col = i % perRow;
    var row = Math.floor(i / perRow);
    frame.x = origin.x + col * (device.w + colGap);
    frame.y = origin.y + row * (rowHeight + rowGap);
    made.push(frame);

    if (OPT.annotate && t.notes && t.notes.length) {
      var panel = notesPanel(t.notes, device.w);
      figma.currentPage.appendChild(panel);
      panel.x = frame.x;
      panel.y = frame.y + device.h + 16;
      made.push(panel);
    }
  }
  return made;
}

/* ----------------------------------------------------- 10. plugin wiring */

function removeAddedSince(before) {
  figma.currentPage.children.slice().forEach(function (n) {
    if (!before[n.id]) {
      try { n.remove(); } catch (e) { /* already gone */ }
    }
  });
}

function templateIndex() {
  var out = [];
  for (var id in TEMPLATES) {
    if (Object.prototype.hasOwnProperty.call(TEMPLATES, id)) {
      out.push({ id: id, label: TEMPLATES[id].label, group: TEMPLATES[id].group });
    }
  }
  return out;
}

// Exposed for the headless test harness in test/. Unused inside Figma.
if (typeof globalThis !== 'undefined') {
  globalThis.__LOFI__ = {
    TEMPLATES: TEMPLATES,
    generate: generate,
    buildKit: buildKit,
    applyOptions: applyOptions,
    ensureFonts: ensureFonts,
    templateIndex: templateIndex,
    INK: INK,
    OPT: OPT
  };
}

if (typeof figma !== 'undefined' && figma.showUI) {
  figma.showUI(__html__, { width: 360, height: 640, themeColors: true });

  figma.ui.onmessage = async function (msg) {
    // Anything on the page before this run. If the run fails part-way, every
    // node it added (including half-built frames) is removed again, so a
    // failure never leaves debris on the canvas.
    var before = {};
    figma.currentPage.children.forEach(function (n) { before[n.id] = true; });
    try {
      if (!msg || !msg.type) return;

      if (msg.type === 'ready') {
        figma.ui.postMessage({ type: 'index', templates: templateIndex() });
        return;
      }

      if (msg.type === 'close') {
        figma.closePlugin();
        return;
      }

      await ensureFonts();

      if (msg.type === 'kit') {
        applyOptions(msg.options);
        var board = buildKit(720);
        figma.currentPage.appendChild(board);
        var o = nextOrigin();
        board.x = o.x;
        board.y = o.y;
        figma.currentPage.selection = [board];
        figma.viewport.scrollAndZoomIntoView([board]);
        figma.ui.postMessage({ type: 'done', count: 1 });
        figma.notify('Wireframe kit added.');
        return;
      }

      if (msg.type === 'generate') {
        var ids = msg.ids || [];
        if (!ids.length) {
          figma.ui.postMessage({ type: 'error', message: 'Pick at least one screen.' });
          return;
        }
        var device = msg.device || { w: 393, h: 852 };
        var made = generate(ids, device, msg.options);
        if (!made.length) {
          figma.ui.postMessage({ type: 'error', message: 'Nothing matched that selection.' });
          return;
        }
        figma.currentPage.selection = made;
        figma.viewport.scrollAndZoomIntoView(made);
        figma.ui.postMessage({ type: 'done', count: ids.length });
        figma.notify(ids.length + (ids.length === 1 ? ' wireframe added.' : ' wireframes added.'));
        return;
      }
    } catch (err) {
      removeAddedSince(before);
      var message = (err && err.message) ? err.message : String(err);
      figma.ui.postMessage({ type: 'error', message: message });
      figma.notify('Lo-Fi Wireframer: ' + message, { error: true });
    }
  };
}
