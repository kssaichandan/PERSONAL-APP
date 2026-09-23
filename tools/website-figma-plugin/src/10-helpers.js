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
