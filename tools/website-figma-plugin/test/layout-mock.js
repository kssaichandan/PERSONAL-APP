'use strict';
/* ===========================================================================
 * Copied from ../../mobile-lofi-figma-plugin/test/figma-mock.js and adapted:
 * honours the legacy layoutGrow / layoutAlign sizing this plugin uses, and
 * offers Roboto Black. Used by test/overflow.js, which needs real text
 * wrapping (figma-stub.js keeps every text on one line).
 *
 * A headless stand-in for the Figma plugin API.
 *
 * Purpose: run code.js outside Figma so every template can be checked for
 * crashes, invalid API use and layout overflow, and rendered to SVG for a
 * visual look.
 *
 * It is an APPROXIMATION, not Figma. It implements only the subset code.js
 * uses: vertical/horizontal auto layout with spacing, padding, FIXED/HUG/FILL
 * sizing, MIN/CENTER/MAX/SPACE_BETWEEN alignment, STRETCH on the counter axis,
 * and absolutely-positioned children. Text is measured from average glyph
 * advances, so text widths are close but not exact. Treat a pass as "the
 * structure is sound", not "pixel-identical to Figma".
 * =========================================================================== */

var uid = 0;

/* ------------------------------------------------------------ text metrics */

// Average advance per character as a fraction of font size, bucketed by glyph
// class. Calibrated roughly to Inter; good enough to catch layout overflow.
var ADVANCE = { narrow: 0.30, digit: 0.58, lower: 0.52, upper: 0.66, wide: 0.86, space: 0.27 };

function charWidth(ch, size) {
  if (ch === ' ') return ADVANCE.space * size;
  if ('.,:;\'!|iljtfrI()[]'.indexOf(ch) !== -1) return ADVANCE.narrow * size;
  if (ch >= '0' && ch <= '9') return ADVANCE.digit * size;
  if (ch >= 'a' && ch <= 'z') return ADVANCE.lower * size;
  if (ch >= 'A' && ch <= 'Z') return ADVANCE.upper * size;
  if ('mwMW@'.indexOf(ch) !== -1) return ADVANCE.wide * size;
  return ADVANCE.lower * size; // punctuation, symbols, non-ASCII
}

function measureLine(s, size, weight) {
  var w = 0;
  for (var i = 0; i < s.length; i++) w += charWidth(s[i], size);
  // Bold faces run a little wider.
  return w * (weight >= 600 ? 1.045 : 1);
}

function weightOf(style) {
  if (style === 'Extra Bold') return 800;
  if (style === 'Bold') return 700;
  if (style === 'Semi Bold') return 600;
  if (style === 'Medium') return 500;
  return 400;
}

/* ------------------------------------------------------------- node model */

function BaseNode(type) {
  this.id = type + ':' + (++uid);
  this.type = type;
  this.name = type;
  this._x = 0;
  this._y = 0;
  this._w = 100;
  this._h = 100;
  this.parent = null;
  this.fills = [];
  this.strokes = [];
  this.strokeWeight = 1;
  this.strokeAlign = 'INSIDE';
  this.strokeTopWeight = undefined;
  this.strokeBottomWeight = undefined;
  this.strokeLeftWeight = undefined;
  this.strokeRightWeight = undefined;
  this.dashPattern = [];
  this.cornerRadius = 0;
  this.opacity = 1;
  this.visible = true;
  this.rotation = 0;
  this.layoutPositioning = 'AUTO';
  this.layoutAlign = 'INHERIT';
  this.layoutGrow = 0;
  this._hSizing = null; // explicit layoutSizingHorizontal
  this._vSizing = null;
}

Object.defineProperty(BaseNode.prototype, 'width', {
  get: function () { rootOf(this)._solve(); return this._w; }
});
Object.defineProperty(BaseNode.prototype, 'height', {
  get: function () { rootOf(this)._solve(); return this._h; }
});
Object.defineProperty(BaseNode.prototype, 'x', {
  get: function () { rootOf(this)._solve(); return this._x; },
  set: function (v) { this._x = v; }
});
Object.defineProperty(BaseNode.prototype, 'y', {
  get: function () { rootOf(this)._solve(); return this._y; },
  set: function (v) { this._y = v; }
});

BaseNode.prototype.resize = function (w, h) {
  if (!(w > 0) || !(h > 0)) {
    throw new Error('resize() needs positive dimensions, got ' + w + ' x ' + h + ' on "' + this.name + '"');
  }
  this._w = w;
  this._h = h;
  dirty(this);
};

Object.defineProperty(BaseNode.prototype, 'layoutSizingHorizontal', {
  get: function () { return this._hSizing || 'FIXED'; },
  set: function (v) {
    if (['FIXED', 'HUG', 'FILL'].indexOf(v) === -1) throw new Error('bad layoutSizingHorizontal: ' + v);
    var p = this.parent;
    var auto = p && p.layoutMode && p.layoutMode !== 'NONE';
    if (v === 'FILL' && !auto) {
      throw new Error('layoutSizingHorizontal=FILL needs an auto-layout parent ("' + this.name + '")');
    }
    if (v === 'HUG' && this.type === 'TEXT' && this.textAutoResize === 'NONE') {
      throw new Error('layoutSizingHorizontal=HUG on a text node with textAutoResize NONE ("' + this.name + '")');
    }
    if (v === 'HUG' && (this.type === 'FRAME' || this.type === 'COMPONENT') && (!this.layoutMode || this.layoutMode === 'NONE')) {
      throw new Error('layoutSizingHorizontal=HUG needs auto layout on "' + this.name + '"');
    }
    this._hSizing = v;
    dirty(this);
  }
});

Object.defineProperty(BaseNode.prototype, 'layoutSizingVertical', {
  get: function () { return this._vSizing || 'FIXED'; },
  set: function (v) {
    if (['FIXED', 'HUG', 'FILL'].indexOf(v) === -1) throw new Error('bad layoutSizingVertical: ' + v);
    var p = this.parent;
    var auto = p && p.layoutMode && p.layoutMode !== 'NONE';
    if (v === 'FILL' && !auto) {
      throw new Error('layoutSizingVertical=FILL needs an auto-layout parent ("' + this.name + '")');
    }
    if (v === 'HUG' && this.type === 'TEXT' && this.textAutoResize === 'NONE') {
      throw new Error('layoutSizingVertical=HUG on a text node with textAutoResize NONE ("' + this.name + '")');
    }
    if (v === 'HUG' && (this.type === 'FRAME' || this.type === 'COMPONENT') && (!this.layoutMode || this.layoutMode === 'NONE')) {
      throw new Error('layoutSizingVertical=HUG needs auto layout on "' + this.name + '"');
    }
    this._vSizing = v;
    dirty(this);
  }
});

Object.defineProperty(BaseNode.prototype, 'layoutPositioningChecked', { get: function () { return this.layoutPositioning; } });

// Each top-level frame is its own layout root; the page is only a container.
function rootOf(n) {
  while (n.parent && n.parent.type !== 'PAGE') n = n.parent;
  return n;
}
function dirty(n) {
  var r = rootOf(n);
  r._needsLayout = true;
}

/* ------------------------------------------------------------------ frame */

function FrameNode(type) {
  BaseNode.call(this, type || 'FRAME');
  this.children = [];
  this.layoutMode = 'NONE';
  this.itemSpacing = 0;
  this.paddingTop = 0;
  this.paddingRight = 0;
  this.paddingBottom = 0;
  this.paddingLeft = 0;
  this.primaryAxisSizingMode = 'FIXED';
  this.counterAxisSizingMode = 'FIXED';
  this.primaryAxisAlignItems = 'MIN';
  this.counterAxisAlignItems = 'MIN';
  this.clipsContent = false;
  this._needsLayout = true;
  this._svg = null;
}
FrameNode.prototype = Object.create(BaseNode.prototype);
FrameNode.prototype.constructor = FrameNode;

FrameNode.prototype.appendChild = function (child) {
  if (child.parent) {
    var i = child.parent.children.indexOf(child);
    if (i !== -1) child.parent.children.splice(i, 1);
  }
  child.parent = this;
  this.children.push(child);
  dirty(this);
  return child;
};
FrameNode.prototype.insertChild = function (index, child) {
  this.appendChild(child);
  this.children.pop();
  this.children.splice(index, 0, child);
};
BaseNode.prototype.remove = function () {
  if (this.parent) {
    var i = this.parent.children.indexOf(this);
    if (i !== -1) this.parent.children.splice(i, 1);
    dirty(this.parent);
    this.parent = null;
  }
  this.removed = true;
};

FrameNode.prototype.findAll = function (fn) {
  var out = [];
  (function walk(n) {
    for (var i = 0; i < (n.children || []).length; i++) {
      var c = n.children[i];
      if (!fn || fn(c)) out.push(c);
      walk(c);
    }
  })(this);
  return out;
};

/* ------------------------------------------------------------------- text */

function TextNode() {
  BaseNode.call(this, 'TEXT');
  this._chars = '';
  this._fontName = { family: 'Inter', style: 'Regular' };
  this.fontSize = 12;
  this.textAutoResize = 'NONE';
  this.textAlignHorizontal = 'LEFT';
  this.textAlignVertical = 'TOP';
  this.textTruncation = 'DISABLED';
  this.maxLines = null;
  this.lineHeight = { unit: 'AUTO' };
  this._w = 100;
  this._h = 14;
}
TextNode.prototype = Object.create(BaseNode.prototype);
TextNode.prototype.constructor = TextNode;

Object.defineProperty(TextNode.prototype, 'fontName', {
  get: function () { return this._fontName; },
  set: function (f) {
    if (!LOADED[f.family + '|' + f.style]) {
      throw new Error('Font not loaded before use: ' + f.family + ' ' + f.style);
    }
    this._fontName = f;
    dirty(this);
  }
});
Object.defineProperty(TextNode.prototype, 'characters', {
  get: function () { return this._chars; },
  set: function (s) {
    if (!LOADED[this._fontName.family + '|' + this._fontName.style]) {
      throw new Error('characters set before loadFontAsync for ' + this._fontName.family + ' ' + this._fontName.style);
    }
    this._chars = String(s);
    dirty(this);
  }
});
Object.defineProperty(TextNode.prototype, 'textTruncationChecked', { get: function () { return this.textTruncation; } });

// Figma's resize() on text behaves like dragging its handles: changing only the
// width keeps the box growing with its text (an auto-width box becomes
// auto-height), but setting a different height locks the box at that height,
// and lines that do not fit spill out. Observed in real Figma: dialog text
// resized to (w, current height) wrapped and grew; note text resized to
// (w, 60) stayed 60 tall and ran over the row below.
TextNode.prototype.resize = function (w, h) {
  if (!(w > 0) || !(h > 0)) {
    throw new Error('resize() needs positive dimensions, got ' + w + ' x ' + h + ' on "' + this.name + '"');
  }
  var heightChanged = Math.abs(h - this._h) > 0.01;
  if (heightChanged) this.textAutoResize = 'NONE';
  else if (this.textAutoResize === 'WIDTH_AND_HEIGHT') this.textAutoResize = 'HEIGHT';
  this._w = w;
  this._h = h;
  dirty(this);
};

TextNode.prototype.lineHeightPx = function () {
  if (this.lineHeight && this.lineHeight.unit === 'PIXELS') return this.lineHeight.value;
  return Math.round(this.fontSize * 1.26);
};

// Greedy word wrap at a given width; a newline always starts a new line.
TextNode.prototype.wrap = function (width) {
  var weight = weightOf(this._fontName.style);
  var size = this.fontSize;
  var lines = [];
  this._chars.split('\n').forEach(function (para) {
    var words = para.split(' ');
    var cur = '';
    for (var i = 0; i < words.length; i++) {
      var trial = cur ? cur + ' ' + words[i] : words[i];
      if (cur && measureLine(trial, size, weight) > width) {
        lines.push(cur);
        cur = words[i];
      } else {
        cur = trial;
      }
    }
    lines.push(cur);
  });
  if (!lines.length) lines = [''];
  if (this.textTruncation === 'ENDING' && this.maxLines) lines = lines.slice(0, this.maxLines);
  return lines;
};
TextNode.prototype.naturalWidth = function () {
  var self = this;
  return Math.max.apply(null, this._chars.split('\n').map(function (l) {
    return measureLine(l, self.fontSize, weightOf(self._fontName.style));
  }));
};

/* --------------------------------------------------------- layout solver */

function sizingOf(node, axis) {
  var explicit = axis === 'h' ? node._hSizing : node._vSizing;
  if (explicit) return explicit;
  var p = node.parent;
  if (p && p.layoutMode && p.layoutMode !== 'NONE' && node.layoutPositioning !== 'ABSOLUTE') {
    var pPrimary = p.layoutMode === 'HORIZONTAL' ? 'h' : 'v';
    if (axis === pPrimary && node.layoutGrow === 1) return 'FILL';
    if (axis !== pPrimary && node.layoutAlign === 'STRETCH') return 'FILL';
  }
  if (node.type === 'TEXT') {
    if (node.textAutoResize === 'WIDTH_AND_HEIGHT') return 'HUG';
    if (node.textAutoResize === 'HEIGHT') return axis === 'h' ? 'FIXED' : 'HUG';
    return 'FIXED';
  }
  if (node.children) {
    if (!node.layoutMode || node.layoutMode === 'NONE') return 'FIXED';
    var primary = node.layoutMode === 'HORIZONTAL' ? 'h' : 'v';
    var mode = axis === primary ? node.primaryAxisSizingMode : node.counterAxisSizingMode;
    return mode === 'AUTO' ? 'HUG' : 'FIXED';
  }
  return 'FIXED';
}

FrameNode.prototype._solve = function () {
  var isRoot = !this.parent || this.parent.type === 'PAGE';
  if (isRoot && this._needsLayout) {
    this._needsLayout = false;
    layoutNode(this);
  } else if (!isRoot) {
    rootOf(this)._solve();
  }
};
BaseNode.prototype._solve = function () {
  var r = rootOf(this);
  if (r !== this && r._solve) r._solve();
};

function raw(n, axis) { return axis === 'h' ? n._w : n._h; }
function setRaw(n, axis, v) { if (axis === 'h') n._w = Math.max(v, 0.01); else n._h = Math.max(v, 0.01); }

function layoutNode(node) {
  if (node.type === 'TEXT') {
    var hS = sizingOf(node, 'h');
    var vS = sizingOf(node, 'v');
    if (hS === 'HUG') node._w = Math.max(node.naturalWidth(), 0.01);
    var lines = node.wrap(node._w);
    if (vS === 'HUG') node._h = Math.max(lines.length * node.lineHeightPx(), 0.01);
    node._lines = lines;
    return;
  }
  if (!node.children) return;

  var flow = [];
  var abs = [];
  for (var i = 0; i < node.children.length; i++) {
    (node.children[i].layoutPositioning === 'ABSOLUTE' ? abs : flow).push(node.children[i]);
  }

  if (!node.layoutMode || node.layoutMode === 'NONE') {
    for (var j = 0; j < node.children.length; j++) layoutNode(node.children[j]);
    return;
  }

  var primary = node.layoutMode === 'HORIZONTAL' ? 'h' : 'v';
  var counter = primary === 'h' ? 'v' : 'h';
  var padPrimary = primary === 'h' ? node.paddingLeft + node.paddingRight : node.paddingTop + node.paddingBottom;
  var padCounter = counter === 'h' ? node.paddingLeft + node.paddingRight : node.paddingTop + node.paddingBottom;
  var gapTotal = Math.max(0, flow.length - 1) * node.itemSpacing;

  // Pass 1: lay out every flow child at its natural size.
  for (var k = 0; k < flow.length; k++) layoutNode(flow[k]);

  // Counter axis first: a FILL/STRETCH child needs the parent's inner size,
  // which changes how its own text wraps and therefore how tall it is.
  var counterInner;
  if (sizingOf(node, counter) === 'HUG') {
    var maxC = 0;
    for (var m = 0; m < flow.length; m++) maxC = Math.max(maxC, raw(flow[m], counter));
    counterInner = maxC;
    setRaw(node, counter, counterInner + padCounter);
  } else {
    counterInner = Math.max(raw(node, counter) - padCounter, 0.01);
  }

  for (var n2 = 0; n2 < flow.length; n2++) {
    var ch = flow[n2];
    var cS = sizingOf(ch, counter);
    if (cS === 'FILL') {
      setRaw(ch, counter, counterInner);
      layoutNode(ch); // re-flow at the new counter size
    }
  }

  // Primary axis.
  var fixedSum = 0;
  var fillKids = [];
  for (var p = 0; p < flow.length; p++) {
    var c2 = flow[p];
    if (sizingOf(c2, primary) === 'FILL') fillKids.push(c2);
    else fixedSum += raw(c2, primary);
  }

  var primaryInner;
  if (sizingOf(node, primary) === 'HUG') {
    // FILL children inside a HUG parent collapse to their natural size.
    for (var q = 0; q < fillKids.length; q++) fixedSum += raw(fillKids[q], primary);
    primaryInner = fixedSum + gapTotal;
    setRaw(node, primary, primaryInner + padPrimary);
    fillKids = [];
  } else {
    primaryInner = Math.max(raw(node, primary) - padPrimary, 0.01);
    if (fillKids.length) {
      var free = primaryInner - gapTotal - fixedSum;
      var share = free / fillKids.length;
      for (var r2 = 0; r2 < fillKids.length; r2++) {
        setRaw(fillKids[r2], primary, Math.max(share, 0.01));
        layoutNode(fillKids[r2]);
      }
    }
  }

  // Positions.
  var contentPrimary = gapTotal;
  for (var s = 0; s < flow.length; s++) contentPrimary += raw(flow[s], primary);
  var startPad = primary === 'h' ? node.paddingLeft : node.paddingTop;
  var cursor = startPad;
  var spacing = node.itemSpacing;
  var slack = primaryInner - contentPrimary;
  if (node.primaryAxisAlignItems === 'CENTER') cursor += slack / 2;
  else if (node.primaryAxisAlignItems === 'MAX') cursor += slack;
  else if (node.primaryAxisAlignItems === 'SPACE_BETWEEN' && flow.length > 1) {
    spacing = node.itemSpacing + slack / (flow.length - 1);
  }

  var counterStartPad = counter === 'h' ? node.paddingLeft : node.paddingTop;
  for (var t = 0; t < flow.length; t++) {
    var kid = flow[t];
    if (primary === 'h') kid._x = cursor; else kid._y = cursor;
    var cSlack = counterInner - raw(kid, counter);
    var off = counterStartPad;
    if (node.counterAxisAlignItems === 'CENTER') off += cSlack / 2;
    else if (node.counterAxisAlignItems === 'MAX') off += cSlack;
    if (counter === 'h') kid._x = off; else kid._y = off;
    cursor += raw(kid, primary) + spacing;
  }

  for (var u = 0; u < abs.length; u++) layoutNode(abs[u]);
  node._contentPrimary = contentPrimary;
  node._primaryInner = primaryInner;
  node._counterInner = counterInner;
  node._primaryAxis = primary;
}

/* ----------------------------------------------------------- SVG renderer */

function paintHex(paints) {
  if (!paints || !paints.length) return null;
  var p = paints[0];
  if (!p || p.type !== 'SOLID') return null;
  var to = function (v) {
    var s = Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16);
    return s.length === 1 ? '0' + s : s;
  };
  return { hex: '#' + to(p.color.r) + to(p.color.g) + to(p.color.b), opacity: p.opacity === undefined ? 1 : p.opacity };
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function renderSVG(root) {
  root._solve();
  var out = [];
  out.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + Math.ceil(root.width) + '" height="' + Math.ceil(root.height) +
    '" viewBox="0 0 ' + Math.ceil(root.width) + ' ' + Math.ceil(root.height) + '" font-family="Inter, Helvetica, Arial, sans-serif">');
  out.push('<rect width="100%" height="100%" fill="#ffffff"/>');

  (function walk(node, ox, oy) {
    var x = ox + node._x;
    var y = oy + node._y;
    if (node.visible === false) return;

    if (node.type === 'TEXT') {
      var c = paintHex(node.fills) || { hex: '#000000', opacity: 1 };
      var lines = node._lines || node.wrap(node._w);
      var lh = node.lineHeightPx();
      var weight = weightOf(node._fontName.style);
      for (var i = 0; i < lines.length; i++) {
        var tx = x;
        var anchor = 'start';
        if (node.textAlignHorizontal === 'CENTER') { tx = x + node._w / 2; anchor = 'middle'; }
        else if (node.textAlignHorizontal === 'RIGHT') { tx = x + node._w; anchor = 'end'; }
        out.push('<text x="' + tx.toFixed(1) + '" y="' + (y + lh * i + lh * 0.76).toFixed(1) +
          '" font-size="' + node.fontSize + '" font-weight="' + weight + '" fill="' + c.hex +
          '" text-anchor="' + anchor + '">' + esc(lines[i]) + '</text>');
      }
      return;
    }

    if (node._svg) {
      // Inline the original SVG so icons and crossed image boxes render as drawn.
      // Keep the original <svg> element (it carries fill="none" and the stroke
      // settings the icon paths inherit) and just position it.
      out.push(node._svg.replace(/^<svg /, '<svg x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" overflow="visible" '));
      return;
    }

    var f = paintHex(node.fills);
    var s = paintHex(node.strokes);
    var r = Math.min(node.cornerRadius || 0, Math.min(node._w, node._h) / 2);
    if (f || s) {
      out.push('<rect x="' + (x + 0.5).toFixed(1) + '" y="' + (y + 0.5).toFixed(1) +
        '" width="' + Math.max(node._w - 1, 0.5).toFixed(1) + '" height="' + Math.max(node._h - 1, 0.5).toFixed(1) +
        '" rx="' + r.toFixed(1) + '"' +
        ' fill="' + (f ? f.hex : 'none') + '"' + (f && f.opacity < 1 ? ' fill-opacity="' + f.opacity + '"' : '') +
        ' stroke="' + (s ? s.hex : 'none') + '" stroke-width="' + (s ? node.strokeWeight : 0) + '"' +
        (node.dashPattern && node.dashPattern.length ? ' stroke-dasharray="' + node.dashPattern.join(' ') + '"' : '') +
        '/>');
    }
    for (var j = 0; j < (node.children || []).length; j++) walk(node.children[j], x, y);
  })(root, -root._x, -root._y);

  out.push('</svg>');
  return out.join('\n');
}

/* --------------------------------------------------------- enum checking */

// The values the real plugin API accepts. Anything else throws, exactly as it
// does in Figma ("Invalid enum value"), so a bad value fails here first.
var ENUMS = {
  layoutMode: ['NONE', 'HORIZONTAL', 'VERTICAL', 'GRID'],
  primaryAxisAlignItems: ['MIN', 'MAX', 'CENTER', 'SPACE_BETWEEN'],
  counterAxisAlignItems: ['MIN', 'MAX', 'CENTER', 'BASELINE'],
  primaryAxisSizingMode: ['FIXED', 'AUTO'],
  counterAxisSizingMode: ['FIXED', 'AUTO'],
  layoutWrap: ['NO_WRAP', 'WRAP'],
  strokeAlign: ['CENTER', 'INSIDE', 'OUTSIDE'],
  layoutPositioning: ['AUTO', 'ABSOLUTE'],
  layoutAlign: ['MIN', 'CENTER', 'MAX', 'STRETCH', 'INHERIT'],
  textAutoResize: ['NONE', 'WIDTH_AND_HEIGHT', 'HEIGHT', 'TRUNCATE'],
  textAlignHorizontal: ['LEFT', 'CENTER', 'RIGHT', 'JUSTIFIED'],
  textAlignVertical: ['TOP', 'CENTER', 'BOTTOM'],
  textTruncation: ['DISABLED', 'ENDING']
};

function guardEnums(proto, names) {
  names.forEach(function (name) {
    var slot = '_enum_' + name;
    Object.defineProperty(proto, name, {
      configurable: true,
      get: function () { return this[slot]; },
      set: function (v) {
        if (ENUMS[name].indexOf(v) === -1) {
          throw new Error('in set_' + name + ': Property "' + name + '" failed validation: Invalid enum value. ' +
            'Expected ' + ENUMS[name].map(function (e) { return "'" + e + "'"; }).join(' | ') + ", received '" + v + "' (on \"" + this.name + '")');
        }
        this[slot] = v;
        if (typeof dirty === 'function' && this.parent !== undefined) dirty(this);
      }
    });
  });
}

guardEnums(BaseNode.prototype, ['strokeAlign', 'layoutPositioning', 'layoutAlign']);
guardEnums(FrameNode.prototype, ['layoutMode', 'primaryAxisAlignItems', 'counterAxisAlignItems',
  'primaryAxisSizingMode', 'counterAxisSizingMode', 'layoutWrap']);
guardEnums(TextNode.prototype, ['textAutoResize', 'textAlignHorizontal', 'textAlignVertical', 'textTruncation']);

/* ------------------------------------------------------------- figma API */

var LOADED = {};

function makeFigma() {
  var page = new FrameNode('PAGE');
  page.name = 'Page 1';
  page._w = 0;
  page._h = 0;
  page.selection = [];

  var api = {
    createFrame: function () {
      var f = new FrameNode('FRAME'); api.currentPage.appendChild(f);
      f.name = 'Frame';
      f.fills = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 }, opacity: 1 }];
      return f;
    },
    createText: function () { var t = new TextNode(); api.currentPage.appendChild(t); return t; },
    createRectangle: function () {
      var n = new BaseNode('RECTANGLE'); api.currentPage.appendChild(n);
      n.resize(100, 100);
      return n;
    },
    createEllipse: function () {
      var n = new BaseNode('ELLIPSE'); api.currentPage.appendChild(n);
      n.resize(100, 100);
      return n;
    },
    createNodeFromSvg: function (svg) {
      if (typeof svg !== 'string' || svg.indexOf('<svg') !== 0) throw new Error('createNodeFromSvg: not an svg string');
      var w = /width="([\d.]+)"/.exec(svg);
      var h = /height="([\d.]+)"/.exec(svg);
      if (!w || !h) throw new Error('createNodeFromSvg: svg needs width and height attributes');
      var f = new FrameNode('FRAME');
      f.name = 'svg'; api.currentPage.appendChild(f);
      f.fills = [];
      f._svg = svg;
      f.resize(parseFloat(w[1]), parseFloat(h[1]));
      // Like Figma, the paths arrive as a VECTOR child carrying the SVG colour,
      // so a fidelity pass can recolour or replace it.
      var fill = /fill="(#[0-9a-fA-F]{6})"/.exec(svg);
      if (fill) {
        var v = new BaseNode('VECTOR');
        v.name = 'Vector';
        v.fills = [{ type: 'SOLID', color: { r: parseInt(fill[1].slice(1, 3), 16) / 255, g: parseInt(fill[1].slice(3, 5), 16) / 255, b: parseInt(fill[1].slice(5, 7), 16) / 255 } }];
        v._w = f._w; v._h = f._h;
        f.appendChild(v);
      }
      return f;
    },
    createComponentFromNode: function (node) {
      node.type = 'COMPONENT';
      return node;
    },
    createPage: function () {
      var p = new FrameNode('PAGE');
      p.selection = [];
      return p;
    },
    loadFontAsync: function (f) {
      // Only the families Figma ships are claimed to exist.
      var known = { Inter: 1, Roboto: 1, Helvetica: 1, Arial: 1 };
      var styles = { Regular: 1, Medium: 1, 'Semi Bold': 1, Bold: 1, 'Extra Bold': 1, Italic: 1, Black: 1 };
      if (!known[f.family] || !styles[f.style]) {
        return Promise.reject(new Error('font not available: ' + f.family + ' ' + f.style));
      }
      if (f.family !== 'Inter' && (f.style === 'Semi Bold' || f.style === 'Extra Bold')) {
        return Promise.reject(new Error('font not available: ' + f.family + ' Semi Bold'));
      }
      LOADED[f.family + '|' + f.style] = true;
      return Promise.resolve();
    },
    currentPage: page,
    root: { children: [page] },
    setCurrentPageAsync: function (p) { api.currentPage = p; return Promise.resolve(); },
    viewport: { scrollAndZoomIntoView: function () {} },
    notify: function (m, o) { api._notices.push({ message: m, error: !!(o && o.error) }); return { cancel: function () {} }; },
    closePlugin: function () { api._closed = true; },
    showUI: function () { api._uiShown = true; },
    ui: {
      postMessage: function (m) { api._toUI.push(m); },
      onmessage: null
    },
    _notices: [],
    _toUI: [],
    _uiShown: false,
    _closed: false
  };
  return api;
}

module.exports = {
  makeFigma: makeFigma,
  renderSVG: renderSVG,
  LOADED: LOADED,
  measureLine: measureLine,
  sizingOf: sizingOf
};
