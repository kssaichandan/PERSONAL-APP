// =============================================================================
// Figma scene helpers (shared with ../figma-plugin)
// -----------------------------------------------------------------------------
// Thin wrappers over the scene API so the screen builders below read like the
// widget trees they mirror. Auto Layout is used throughout, so the generated
// file stays editable by hand rather than being a grid of frozen coordinates.
// =============================================================================

var FONT = null; // resolved in resolveFonts()

// The website renders in the visitor's system UI font. Figma draws it in
// Inter, which ships with every weight the stylesheet uses (400-800); Roboto
// is the fallback if Inter cannot be loaded.
function resolveFonts() {
  var families = [
    { family: 'Inter',  map: { 400: 'Regular', 500: 'Medium', 600: 'Semi Bold', 700: 'Bold', 800: 'Extra Bold' } },
    { family: 'Roboto', map: { 400: 'Regular', 500: 'Medium', 600: 'Medium', 700: 'Bold', 800: 'Black' } },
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
  var w = WEIGHT_MAP[weight || 400] || 400;
  var style = FONT.map[w] || FONT.map[400];
  return { family: FONT.family, style: style };
}

function hexToRgb(hex) {
  var h = String(hex).replace('#', '');
  if (h.length === 8) h = h.slice(2);
  return {
    r: parseInt(h.slice(0, 2), 16) / 255,
    g: parseInt(h.slice(2, 4), 16) / 255,
    b: parseInt(h.slice(4, 6), 16) / 255,
  };
}

function solid(hex, opacity) {
  return { type: 'SOLID', color: hexToRgb(hex), opacity: opacity === undefined ? 1 : opacity };
}

// Alpha-aware variant, for scrims and the colour picker's value shade.
function gradientA(fromHex, toHex, fromA, toA, diagonal) {
  var transform = diagonal
    ? [[0.7, 0.7, 0], [-0.7, 0.7, 0.5]]
    : [[0, 1, 0], [-1, 0, 1]];
  return {
    type: 'GRADIENT_LINEAR',
    gradientTransform: transform,
    gradientStops: [
      { position: 0, color: Object.assign({}, hexToRgb(fromHex), { a: fromA }) },
      { position: 1, color: Object.assign({}, hexToRgb(toHex), { a: toA }) },
    ],
  };
}

function gradient(fromHex, toHex, diagonal) {
  // Figma expresses gradients as a transform; this is the topLeft -> bottomRight
  // and top -> bottom pair the app uses via LinearGradient.
  var transform = diagonal
    ? [[0.7, 0.7, 0], [-0.7, 0.7, 0.5]]
    : [[0, 1, 0], [-1, 0, 1]];
  return {
    type: 'GRADIENT_LINEAR',
    gradientTransform: transform,
    gradientStops: [
      { position: 0, color: Object.assign({}, hexToRgb(fromHex), { a: 1 }) },
      { position: 1, color: Object.assign({}, hexToRgb(toHex), { a: 1 }) },
    ],
  };
}

function shadow(hex, alpha, blur, dy, spread) {
  return {
    type: 'DROP_SHADOW',
    color: Object.assign({}, hexToRgb(hex), { a: alpha }),
    offset: { x: 0, y: dy === undefined ? 2 : dy },
    radius: blur === undefined ? 8 : blur,
    spread: spread || 0,
    visible: true,
    blendMode: 'NORMAL',
  };
}

// --- child sizing descriptors ------------------------------------------------
// Applied after appendChild, because Figma rejects layout sizing on a node that
// is not yet inside an Auto Layout parent.

function FILL(node) { return { __desc: true, node: node, stretch: true }; }
function GROW(node) { return { __desc: true, node: node, grow: true }; }
function BOTH(node) { return { __desc: true, node: node, stretch: true, grow: true }; }

function appendChildren(parent, children) {
  (children || []).forEach(function (child) {
    if (!child) return;
    var node = child.__desc ? child.node : child;
    if (node && node.__desc) throw new Error('Nested sizing descriptor: use BOTH() instead of GROW(FILL())');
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
  f.fills = o.fill ? [typeof o.fill === 'string' ? solid(o.fill, o.fillOpacity) : o.fill] : [];

  if (o.layout) {
    f.layoutMode = o.layout === 'H' ? 'HORIZONTAL' : 'VERTICAL';
    f.itemSpacing = o.gap || 0;
    var p = pad(o);
    f.paddingLeft = p.l; f.paddingRight = p.r; f.paddingTop = p.t; f.paddingBottom = p.b;
    f.primaryAxisSizingMode = o.w && o.layout === 'H' ? 'FIXED' : (o.h && o.layout === 'V' ? 'FIXED' : 'AUTO');
    f.counterAxisSizingMode = o.layout === 'H' ? (o.h ? 'FIXED' : 'AUTO') : (o.w ? 'FIXED' : 'AUTO');
    if (o.justify) f.primaryAxisAlignItems = o.justify;
    if (o.align) f.counterAxisAlignItems = o.align;
    if (o.wrap) { f.layoutWrap = 'WRAP'; f.counterAxisSpacing = o.gap || 0; }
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
  if (o.radiusLeft !== undefined) {
    f.topLeftRadius = o.radiusLeft; f.bottomLeftRadius = o.radiusLeft;
    f.topRightRadius = 0; f.bottomRightRadius = 0;
  }
  if (o.stroke) {
    f.strokes = [solid(o.stroke, o.strokeOpacity)];
    f.strokeWeight = o.strokeWeight || 1;
    f.strokeAlign = 'INSIDE';
  }
  // One-sided borders (CSS border-top / -right / -bottom / -left).
  if (o.side) {
    f.strokes = [solid(o.side.color, o.side.opacity)];
    f.strokeAlign = 'INSIDE';
    f.strokeTopWeight = o.side.t || 0;
    f.strokeRightWeight = o.side.r || 0;
    f.strokeBottomWeight = o.side.b || 0;
    f.strokeLeftWeight = o.side.l || 0;
  }
  if (o.effects) f.effects = o.effects;
  f.clipsContent = o.clip !== false;
  if (o.opacity !== undefined) f.opacity = o.opacity;
  return f;
}

function Text(chars, o) {
  o = o || {};
  var size = o.size !== undefined ? o.size : 15;
  var weight = o.weight !== undefined ? o.weight : 400;

  var t = figma.createText();
  t.fontName = fontFor(weight);
  t.characters = String(chars);
  t.fontSize = size;

  // CSS line-height 1.45 is the body default in app.css.
  var line = o.line !== undefined ? o.line : Math.round(size * 1.45 * 10) / 10;
  if (line) t.lineHeight = { value: line, unit: 'PIXELS' };

  var tracking = o.tracking || 0;
  if (tracking) t.letterSpacing = { value: tracking, unit: 'PIXELS' };

  t.fills = [solid(o.color || '#000000', o.opacity)];
  if (o.align) t.textAlignHorizontal = o.align;
  if (o.w !== undefined) {
    // The resize mode is set *after* the width, so the final state never
    // depends on how resize() treats the mode it found:
    //  - a fixed height (or a single line) is a fixed box that truncates with
    //    an ellipsis, like the app's maxLines + TextOverflow.ellipsis. Figma
    //    never grows a fixed box, so untruncated extra lines would spill over
    //    whatever sits below it (the overlap seen on Notes / Grid);
    //  - otherwise the box keeps its width and grows to fit the wrapped text.
    var lineH = line || size * 1.35;
    var fixed = o.h !== undefined || o.maxLines === 1;
    var limit = o.maxLines || (o.h !== undefined ? Math.max(1, Math.floor(o.h / lineH + 0.001)) : 0);
    t.resize(o.w, t.height);
    t.textAutoResize = fixed ? 'NONE' : 'HEIGHT';
    if (fixed) t.resize(o.w, o.h !== undefined ? o.h : lineH * limit);
    if (limit) {
      t.textTruncation = 'ENDING';
      t.maxLines = limit;
    }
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
  r.fills = o.fill ? [typeof o.fill === 'string' ? solid(o.fill, o.fillOpacity) : o.fill] : [];
  if (o.radius !== undefined) r.cornerRadius = o.radius;
  if (o.stroke) {
    r.strokes = [solid(o.stroke, o.strokeOpacity)];
    r.strokeWeight = o.strokeWeight || 1;
    r.strokeAlign = 'INSIDE';
  }
  if (o.effects) r.effects = o.effects;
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
  if (o.effects) e.effects = o.effects;
  return e;
}

// A fixed-size spacer; auto-layout gaps cover most cases, this covers the rest.
function Gap(size, horizontal) {
  var f = Frame({ name: 'Gap', w: horizontal ? size : 1, h: horizontal ? 1 : size });
  f.fills = [];
  return f;
}

// Pushes siblings apart inside a horizontal Auto Layout row (Flutter's Spacer).
function Spacer() {
  var f = Frame({ name: 'Spacer', w: 1, h: 1 });
  f.fills = [];
  return GROW(f);
}

// A determinate ring, drawn as an arc, for the habits gauge and life meter.
function Ring(o) {
  var e = figma.createEllipse();
  e.name = o.name || 'Ring';
  e.resize(o.size, o.size);
  e.fills = [];
  e.strokes = [solid(o.color)];
  e.strokeWeight = o.thickness || 6;
  e.arcData = { startingAngle: -Math.PI / 2, endingAngle: -Math.PI / 2 + Math.PI * 2 * o.value, innerRadius: 0 };
  return e;
}

// --- colour arithmetic (CSS color-mix and rgba over a surface) ----------------

function rgbToHex(c) {
  function to(v) { var s = Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16); return s.length === 1 ? '0' + s : s; }
  return '#' + to(c.r) + to(c.g) + to(c.b);
}

// color-mix(in srgb, a p%, b)
function mix(a, p, b) {
  var x = hexToRgb(a), y = hexToRgb(b);
  return rgbToHex({ r: x.r * p + y.r * (1 - p), g: x.g * p + y.g * (1 - p), b: x.b * p + y.b * (1 - p) });
}

// Place a node at fixed coordinates inside its parent (CSS position: absolute).
function place(parent, node, x, y) {
  parent.appendChild(node);
  if (parent.layoutMode && parent.layoutMode !== 'NONE') node.layoutPositioning = 'ABSOLUTE';
  node.x = x;
  node.y = y;
  return node;
}
