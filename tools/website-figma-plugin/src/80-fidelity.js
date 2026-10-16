// =============================================================================
// Fidelity levels
// -----------------------------------------------------------------------------
// The screen builders draw High fidelity. Medium and Low are derived from a
// finished High board by a single pass over its node tree, not by a second set
// of builders. That guarantees all three levels share exactly the same layout,
// which is the whole point of showing them side by side, and it means High
// fidelity output is not touched at all.
//
//   Medium  Greyscale and flat: real text, real icons, real type scale and
//           spacing, but no colour, gradients or shadows. Each colour becomes
//           the grey with the same relative luminance, so every contrast ratio
//           on the board (which WCAG defines purely from luminance) survives.
//
//   Low     A five-step grey ramp, no effects, tight corners, icons reduced to
//           placeholder dots and body copy drawn as grey lines. Titles,
//           labels, numbers and button text stay readable, because a
//           wireframe whose navigation cannot be read cannot be reviewed.
// =============================================================================

var FIDELITY_LEVELS = ['low', 'medium', 'high'];
var FIDELITY_LABEL = { low: 'Low fidelity', medium: 'Medium fidelity', high: 'High fidelity' };
var FIDELITY_SUFFIX = { low: 'Low', medium: 'Medium', high: 'High' };

// Luminance thresholds (linear, 0..1) for Low fidelity's grey ramp.
var LOW_RAMP = [
  { min: 0.93, hex: '#FFFFFF' },
  { min: 0.75, hex: '#F0F0F0' },
  { min: 0.45, hex: '#DADADA' },
  { min: 0.15, hex: '#A8A8A8' },
  { min: 0,    hex: '#4A4A4A' },
];

// Body copy is greeked in Low fidelity; labels, titles and large text are not.
// Bold text is a heading or label by convention here, so it greeks only when it
// is long enough to be a sentence.
var GREEK_MIN_CHARS = 24;
var GREEK_MIN_CHARS_BOLD = 48;
var GREEK_MAX_SIZE = 16;
var LOW_MAX_RADIUS = 4;

function srgbToLinear(c) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c) {
  var v = c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  return Math.max(0, Math.min(1, v));
}

// WCAG relative luminance of an { r, g, b } colour in 0..1 sRGB.
function relativeLuminance(c) {
  return 0.2126 * srgbToLinear(c.r) + 0.7152 * srgbToLinear(c.g) + 0.0722 * srgbToLinear(c.b);
}

function greyForLuminance(y) {
  var v = linearToSrgb(y);
  return { r: v, g: v, b: v };
}

function lowRampColor(y) {
  for (var i = 0; i < LOW_RAMP.length; i++) {
    if (y >= LOW_RAMP[i].min) return hexToRgb(LOW_RAMP[i].hex);
  }
  return hexToRgb(LOW_RAMP[LOW_RAMP.length - 1].hex);
}

function convertColor(c, level) {
  var y = relativeLuminance(c);
  return level === 'low' ? lowRampColor(y) : greyForLuminance(y);
}

// Returns the converted paint, or null to drop it.
function convertPaint(paint, level) {
  if (!paint || paint.visible === false) return paint;
  if (paint.type === 'SOLID') {
    return {
      type: 'SOLID',
      color: convertColor(paint.color, level),
      opacity: paint.opacity === undefined ? 1 : paint.opacity,
    };
  }
  if (paint.type === 'GRADIENT_LINEAR' || paint.type === 'GRADIENT_RADIAL' ||
      paint.type === 'GRADIENT_ANGULAR' || paint.type === 'GRADIENT_DIAMOND') {
    // A gradient is a high-fidelity flourish: flatten it to one grey at the
    // average luminance and alpha of its stops.
    var stops = paint.gradientStops || [];
    if (!stops.length) return null;
    var y = 0, a = 0;
    stops.forEach(function (s) {
      y += relativeLuminance(s.color);
      a += s.color.a === undefined ? 1 : s.color.a;
    });
    y /= stops.length;
    a /= stops.length;
    var opacity = (paint.opacity === undefined ? 1 : paint.opacity) * a;
    return {
      type: 'SOLID',
      color: level === 'low' ? lowRampColor(y) : greyForLuminance(y),
      opacity: Math.max(0, Math.min(1, opacity)),
    };
  }
  // Image and video paints do not occur in this plugin; drop them rather than
  // leave colour behind.
  return null;
}

function convertPaints(paints, level) {
  var out = [];
  for (var i = 0; i < paints.length; i++) {
    var p = convertPaint(paints[i], level);
    if (p) out.push(p);
  }
  return out;
}

function isIconNode(node) {
  return node.type === 'FRAME' && typeof node.name === 'string' && node.name.indexOf('icon/') === 0;
}

function isAutoLayout(node) {
  return !!(node && node.layoutMode && node.layoutMode !== 'NONE');
}

// The first visible stroke or fill colour inside an icon, so its placeholder
// can stay light on a dark button and dark on a light surface.
function iconInkLuminance(node) {
  var found = null;
  (function walk(n) {
    if (found !== null) return;
    var paints = [];
    if (Array.isArray(n.strokes)) paints = paints.concat(n.strokes);
    if (Array.isArray(n.fills)) paints = paints.concat(n.fills);
    for (var i = 0; i < paints.length; i++) {
      if (paints[i] && paints[i].type === 'SOLID') { found = relativeLuminance(paints[i].color); return; }
    }
    (n.children || []).forEach(walk);
  })(node);
  return found === null ? 0 : found;
}

function lowIconPlaceholder(icon) {
  var light = iconInkLuminance(icon) > 0.5;
  var size = Math.min(icon.width, icon.height);
  while (icon.children.length) icon.children[0].remove();
  icon.fills = [];
  icon.strokes = [];
  var dot = Circle({
    name: 'Icon placeholder',
    size: Math.max(4, Math.round(size * 0.7)),
    fill: light ? '#FFFFFF' : '#BDBDBD',
    fillOpacity: light ? 0.7 : 1,
  });
  icon.appendChild(dot);
  dot.x = Math.round((icon.width - dot.width) / 2);
  dot.y = Math.round((icon.height - dot.height) / 2);
}

function clampRadiusForLow(node) {
  var w = node.width, h = node.height;
  var pill = Math.min(w, h) / 2 - 0.5;
  function clamp(r) {
    if (typeof r !== 'number' || r <= LOW_MAX_RADIUS) return r;
    return r >= pill ? r : LOW_MAX_RADIUS; // pills and circles keep their shape
  }
  // Only write when the value changes: re-assigning an untouched radius on a
  // vector or ellipse is needless work and some node types are strict about it.
  if (typeof node.cornerRadius === 'number') {
    var r = clamp(node.cornerRadius);
    if (r !== node.cornerRadius) node.cornerRadius = r;
  } else if ('topLeftRadius' in node) {
    // Mixed corners (bottom sheets round only the top).
    ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius'].forEach(function (k) {
      if (typeof node[k] === 'number') {
        var c = clamp(node[k]);
        if (c !== node[k]) node[k] = c;
      }
    });
  }
}

function shouldGreek(t) {
  var chars = String(t.characters || '').trim();
  var size = typeof t.fontSize === 'number' ? t.fontSize : 14;
  if (size > GREEK_MAX_SIZE) return false;
  var style = (t.fontName && t.fontName.style) || '';
  var bold = /Bold|Black|Semi/.test(style);
  return chars.length >= (bold ? GREEK_MIN_CHARS_BOLD : GREEK_MIN_CHARS);
}

// Replace a text node with grey lines of the same footprint, so the layout
// around it does not move by a single pixel.
function greekText(t) {
  var parent = t.parent;
  if (!parent) return;
  var w = t.width, h = t.height;
  var size = typeof t.fontSize === 'number' ? t.fontSize : 14;
  var lineH = (t.lineHeight && t.lineHeight.unit === 'PIXELS') ? t.lineHeight.value : size * 1.35;
  // Whole lines only: rounding up would draw a line the box cannot hold.
  var lines = Math.max(1, Math.floor(h / lineH + 0.001));
  var barH = Math.max(4, Math.round(size * 0.55));
  var spacing = Math.max(0, lineH - barH);

  var ink = { r: 0.29, g: 0.29, b: 0.29 };
  if (Array.isArray(t.fills) && t.fills[0] && t.fills[0].type === 'SOLID') ink = t.fills[0].color;
  var light = relativeLuminance(ink) > 0.5;

  // Single-line text that does not fill its box gets a bar of roughly its own
  // length, so short and long strings still read differently.
  var natural = Math.min(w, Math.max(barH * 3, String(t.characters).length * size * 0.5));

  var align = t.textAlignHorizontal === 'CENTER' ? 'CENTER'
    : (t.textAlignHorizontal === 'RIGHT' ? 'MAX' : 'MIN');
  var bars = [];
  for (var i = 0; i < lines; i++) {
    var last = i === lines - 1;
    var bw = lines === 1 ? natural : (last ? Math.max(barH * 3, Math.round(w * 0.6)) : w);
    bars.push(Rect({
      name: 'Line', w: Math.max(1, Math.round(bw)), h: barH, radius: barH / 2,
      fill: light ? '#FFFFFF' : '#C8C8C8', fillOpacity: light ? 0.55 : 1,
    }));
  }
  var block = Frame({
    name: 'Text placeholder', w: Math.max(1, w), h: Math.max(1, h), layout: 'V', gap: spacing,
    pt: Math.max(0, Math.floor((lineH - barH) / 2)), align: align, children: bars,
  });
  block.fills = [];

  var index = parent.children.indexOf(t);
  parent.insertChild(index, block);
  if (isAutoLayout(parent)) {
    if (t.layoutPositioning === 'ABSOLUTE') {
      block.layoutPositioning = 'ABSOLUTE';
      block.x = t.x;
      block.y = t.y;
    } else {
      if (t.layoutAlign && t.layoutAlign !== 'INHERIT') block.layoutAlign = t.layoutAlign;
      if (t.layoutGrow) block.layoutGrow = t.layoutGrow;
    }
  } else {
    block.x = t.x;
    block.y = t.y;
  }
  t.remove();
}

/**
 * Convert a finished High-fidelity board, in place, to `level`.
 * 'high' is a no-op.
 */
function applyFidelity(root, level) {
  if (level !== 'low' && level !== 'medium') return;
  var low = level === 'low';
  var toGreek = [];
  var icons = [];

  (function walk(node) {
    if (Array.isArray(node.fills) && node.fills.length) node.fills = convertPaints(node.fills, level);
    if (Array.isArray(node.strokes) && node.strokes.length) node.strokes = convertPaints(node.strokes, level);
    if (Array.isArray(node.effects) && node.effects.length) node.effects = [];

    if (low) {
      if (node !== root && node.type !== 'TEXT') clampRadiusForLow(node);
      if (isIconNode(node)) { icons.push(node); return; }
      if (node.type === 'TEXT' && shouldGreek(node)) toGreek.push(node);
    }
    var kids = node.children ? node.children.slice() : [];
    for (var i = 0; i < kids.length; i++) walk(kids[i]);
  })(root);

  // Structural edits happen after the walk so it never visits a removed node.
  icons.forEach(lowIconPlaceholder);
  toGreek.forEach(greekText);
}
