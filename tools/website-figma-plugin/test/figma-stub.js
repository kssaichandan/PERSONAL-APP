// A minimal stand-in for the Figma scene API, enough to execute every builder
// headlessly and surface real errors (bad enums, unsupported properties,
// missing nodes) without opening Figma.

const VALID_PRIMARY = ['MIN', 'MAX', 'CENTER', 'SPACE_BETWEEN'];
const VALID_COUNTER = ['MIN', 'MAX', 'CENTER', 'BASELINE'];
const VALID_AUTORESIZE = ['NONE', 'WIDTH_AND_HEIGHT', 'HEIGHT', 'TRUNCATE'];
const VALID_ALIGN_H = ['LEFT', 'CENTER', 'RIGHT', 'JUSTIFIED'];
const VALID_SIZING = ['FIXED', 'AUTO'];
const VALID_STROKE_ALIGN = ['CENTER', 'INSIDE', 'OUTSIDE'];
const VALID_WRAP = ['NO_WRAP', 'WRAP'];

const LOADED_FONTS = new Set();
const AVAILABLE = {
  Roboto: ['Regular', 'Medium', 'Bold', 'Black'],
  Inter: ['Regular', 'Medium', 'Semi Bold', 'Bold', 'Extra Bold', 'Black'],
};

let idCounter = 0;
const stats = { nodes: 0, byType: {}, warnings: [] };

function warn(message) { stats.warnings.push(message); }

class Node {
  constructor(type) {
    this.id = `${type}:${++idCounter}`;
    this.type = type;
    this.name = type;
    this.children = [];
    this.parent = null;
    this.width = 100;
    this.height = 100;
    this.x = 0;
    this.y = 0;
    this._fills = [];
    this._strokes = [];
    this.strokeWeight = 1;
    this.opacity = 1;
    this.effects = [];
    stats.nodes++;
    stats.byType[type] = (stats.byType[type] || 0) + 1;
  }

  set fills(v) {
    if (!Array.isArray(v)) throw new Error(`${this.name}: fills must be an array`);
    v.forEach((paint) => {
      if (!paint || typeof paint !== 'object') throw new Error(`${this.name}: bad paint`);
      if (paint.type === 'SOLID') {
        const c = paint.color;
        if (!c || [c.r, c.g, c.b].some((n) => typeof n !== 'number' || Number.isNaN(n) || n < 0 || n > 1)) {
          throw new Error(`${this.name}: SOLID paint has an out-of-range colour: ${JSON.stringify(c)}`);
        }
        if (paint.opacity !== undefined && (paint.opacity < 0 || paint.opacity > 1 || Number.isNaN(paint.opacity))) {
          throw new Error(`${this.name}: paint opacity out of range: ${paint.opacity}`);
        }
      } else if (paint.type === 'GRADIENT_LINEAR') {
        if (!Array.isArray(paint.gradientStops) || paint.gradientStops.length < 2) {
          throw new Error(`${this.name}: gradient needs at least two stops`);
        }
        paint.gradientStops.forEach((s) => {
          const c = s.color;
          if (!c || [c.r, c.g, c.b, c.a].some((n) => typeof n !== 'number' || Number.isNaN(n))) {
            throw new Error(`${this.name}: gradient stop has a bad colour`);
          }
        });
      } else {
        throw new Error(`${this.name}: unsupported paint type ${paint.type}`);
      }
    });
    this._fills = v;
  }
  get fills() { return this._fills; }

  set strokes(v) {
    if (!Array.isArray(v)) throw new Error(`${this.name}: strokes must be an array`);
    v.forEach((p) => {
      if (p.type !== 'SOLID') throw new Error(`${this.name}: stroke must be SOLID`);
      const c = p.color;
      if (!c || [c.r, c.g, c.b].some((n) => typeof n !== 'number' || Number.isNaN(n))) {
        throw new Error(`${this.name}: stroke colour is invalid`);
      }
    });
    this._strokes = v;
  }
  get strokes() { return this._strokes; }

  appendChild(child) {
    if (!child) throw new Error(`${this.name}: appendChild(null)`);
    if (child === this) throw new Error(`${this.name}: cannot append to itself`);
    if (child.parent) child.parent.children = child.parent.children.filter((c) => c !== child);
    child.parent = this;
    this.children.push(child);
    if (this.layoutMode && this.layoutMode !== 'NONE') this._reflow();
  }

  insertChild(index, child) {
    if (!child) throw new Error(`${this.name}: insertChild(null)`);
    if (typeof index !== 'number' || index < 0 || index > this.children.length) {
      throw new Error(`${this.name}: insertChild index ${index} out of range 0..${this.children.length}`);
    }
    if (child.parent) child.parent.children = child.parent.children.filter((c) => c !== child);
    child.parent = this;
    this.children.splice(index, 0, child);
    if (this.layoutMode && this.layoutMode !== 'NONE') this._reflow();
  }

  remove() {
    if (this.removed) throw new Error(`${this.name}: removed twice`);
    const parent = this.parent;
    if (parent) {
      parent.children = parent.children.filter((c) => c !== this);
      if (parent.layoutMode && parent.layoutMode !== 'NONE') parent._reflow();
    }
    this.parent = null;
    this.removed = true;
  }

  resize(w, h) {
    if (typeof w !== 'number' || typeof h !== 'number' || Number.isNaN(w) || Number.isNaN(h)) {
      throw new Error(`${this.name}: resize(${w}, ${h}) is not numeric`);
    }
    if (w < 0.01 || h < 0.01) throw new Error(`${this.name}: resize below the 0.01 minimum (${w}x${h})`);
    this.width = w;
    this.height = h;
  }

  // Approximates Auto Layout well enough that positions and intrinsic sizes
  // in the generated file are sane.
  _reflow() {
    if (!this.layoutMode || this.layoutMode === 'NONE') return;
    const horizontal = this.layoutMode === 'HORIZONTAL';
    const gap = this.itemSpacing || 0;
    const pl = this.paddingLeft || 0, pr = this.paddingRight || 0;
    const pt = this.paddingTop || 0, pb = this.paddingBottom || 0;
    const laid = this.children.filter((c) => c.layoutPositioning !== 'ABSOLUTE');

    let main = 0, cross = 0;
    if (this.layoutWrap === 'WRAP' && horizontal && this.counterAxisSizingMode === 'FIXED') {
      // Wrapped rows: flow children into lines no wider than the content box.
      const limit = this.width - pl - pr;
      let lineW = 0, lineH = 0, totalH = 0, lines = 1;
      laid.forEach((c) => {
        const next = lineW === 0 ? c.width : lineW + gap + c.width;
        if (next > limit && lineW > 0) {
          totalH += lineH + (this.counterAxisSpacing || gap);
          lines++; lineW = c.width; lineH = c.height;
        } else {
          lineW = next; lineH = Math.max(lineH, c.height);
        }
      });
      totalH += lineH;
      main = Math.min(limit, Math.max(lineW, 0));
      cross = totalH;
      this.height = totalH + pt + pb;
      this._wrapLines = lines;
      return;
    }
    laid.forEach((c, i) => {
      main += horizontal ? c.width : c.height;
      if (i > 0) main += gap;
      cross = Math.max(cross, horizontal ? c.height : c.width);
    });

    if (this.primaryAxisSizingMode !== 'FIXED') {
      if (horizontal) this.width = main + pl + pr; else this.height = main + pt + pb;
    }
    if (this.counterAxisSizingMode !== 'FIXED') {
      if (horizontal) this.height = cross + pt + pb; else this.width = cross + pl + pr;
    }
  }

  set layoutWrap(v) {
    if (!VALID_WRAP.includes(v)) throw new Error(`${this.name}: bad layoutWrap "${v}"`);
    this._layoutWrap = v;
  }
  get layoutWrap() { return this._layoutWrap; }

  set layoutPositioning(v) {
    if (!['AUTO', 'ABSOLUTE'].includes(v)) throw new Error(`${this.name}: bad layoutPositioning "${v}"`);
    this._layoutPositioning = v;
    if (this.parent && this.parent.layoutMode && this.parent.layoutMode !== 'NONE') this.parent._reflow();
  }
  get layoutPositioning() { return this._layoutPositioning; }

  set layoutMode(v) {
    if (v && !['NONE', 'HORIZONTAL', 'VERTICAL'].includes(v)) throw new Error(`bad layoutMode ${v}`);
    this._layoutMode = v;
  }
  get layoutMode() { return this._layoutMode; }

  set primaryAxisAlignItems(v) {
    if (!VALID_PRIMARY.includes(v)) throw new Error(`${this.name}: bad primaryAxisAlignItems "${v}"`);
    this._primaryAxisAlignItems = v;
  }
  get primaryAxisAlignItems() { return this._primaryAxisAlignItems; }

  set counterAxisAlignItems(v) {
    if (!VALID_COUNTER.includes(v)) throw new Error(`${this.name}: bad counterAxisAlignItems "${v}"`);
    this._counterAxisAlignItems = v;
  }
  get counterAxisAlignItems() { return this._counterAxisAlignItems; }

  set layoutAlign(v) {
    if (!this.parent || !this.parent.layoutMode || this.parent.layoutMode === 'NONE') {
      warn(`${this.name}: layoutAlign set outside an Auto Layout parent`);
    }
    this._layoutAlign = v;
    if (v === 'STRETCH' && this.parent) {
      const p = this.parent;
      if (p.layoutMode === 'VERTICAL') this.width = p.width - (p.paddingLeft || 0) - (p.paddingRight || 0);
      else this.height = p.height - (p.paddingTop || 0) - (p.paddingBottom || 0);
    }
  }
  get layoutAlign() { return this._layoutAlign; }

  set layoutGrow(v) {
    if (!this.parent || !this.parent.layoutMode || this.parent.layoutMode === 'NONE') {
      warn(`${this.name}: layoutGrow set outside an Auto Layout parent`);
    }
    this._layoutGrow = v;
  }
  get layoutGrow() { return this._layoutGrow; }

  set arcData(v) {
    if (!v || typeof v.startingAngle !== 'number' || typeof v.endingAngle !== 'number') {
      throw new Error(`${this.name}: bad arcData`);
    }
    this._arcData = v;
  }
  get arcData() { return this._arcData; }
}

class TextNode extends Node {
  constructor() {
    super('TEXT');
    this._characters = '';
    this.fontSize = 12;
  }
  set fontName(v) {
    if (!v || !v.family || !v.style) throw new Error('fontName needs {family, style}');
    if (!LOADED_FONTS.has(`${v.family}|${v.style}`)) {
      throw new Error(`Font not loaded before use: ${v.family} ${v.style}`);
    }
    this._fontName = v;
  }
  get fontName() { return this._fontName; }

  set characters(v) {
    if (!this._fontName) throw new Error('characters set before fontName');
    if (typeof v !== 'string') throw new Error('characters must be a string');
    this._characters = v;
    this._measure();
  }
  get characters() { return this._characters; }

  set fontSize(v) {
    if (typeof v !== 'number' || Number.isNaN(v) || v <= 0) throw new Error(`bad fontSize ${v}`);
    this._fontSize = v;
    this._measure();
  }
  get fontSize() { return this._fontSize; }

  set textAutoResize(v) {
    if (!VALID_AUTORESIZE.includes(v)) throw new Error(`bad textAutoResize "${v}"`);
    this._textAutoResize = v;
    this._measure();
  }
  get textAutoResize() { return this._textAutoResize; }

  set textAlignHorizontal(v) {
    if (!VALID_ALIGN_H.includes(v)) throw new Error(`bad textAlignHorizontal "${v}"`);
    this._textAlignHorizontal = v;
  }
  get textAlignHorizontal() { return this._textAlignHorizontal; }

  set lineHeight(v) {
    if (!v || v.unit !== 'PIXELS' || typeof v.value !== 'number') throw new Error('bad lineHeight');
    this._lineHeight = v;
    this._measure();
  }
  get lineHeight() { return this._lineHeight; }

  set letterSpacing(v) {
    if (!v || v.unit !== 'PIXELS' || typeof v.value !== 'number') throw new Error('bad letterSpacing');
    this._letterSpacing = v;
  }
  get letterSpacing() { return this._letterSpacing; }

  _measure() {
    if (this._textAutoResize === 'NONE' || this._textAutoResize === 'HEIGHT') return;
    const size = this._fontSize || 12;
    this.width = Math.max(1, (this._characters || '').length * size * 0.55);
    this.height = this._lineHeight ? this._lineHeight.value : size * 1.35;
  }
}

class FrameNode extends Node {
  constructor() {
    super('FRAME');
    this.clipsContent = true;
    this.cornerRadius = 0;
  }
}

// Remaining enum-typed properties, validated the way the real API does.
function guardEnum(proto, name, valid) {
  const slot = '_' + name;
  Object.defineProperty(proto, name, {
    configurable: true,
    get() { return this[slot]; },
    set(v) {
      if (!valid.includes(v)) throw new Error(`${this.name}: bad ${name} "${v}"`);
      this[slot] = v;
    },
  });
}
guardEnum(Node.prototype, 'strokeAlign', VALID_STROKE_ALIGN);
guardEnum(Node.prototype, 'primaryAxisSizingMode', VALID_SIZING);
guardEnum(Node.prototype, 'counterAxisSizingMode', VALID_SIZING);

function makeFigma() {
  const page = new Node('PAGE');
  page.name = 'Page 1';

  return {
    currentPage: page,
    root: { children: [page] },
    createFrame() { const f = new FrameNode(); page.appendChild(f); return f; },
    createText() { const t = new TextNode(); page.appendChild(t); return t; },
    createRectangle() { const r = new Node('RECTANGLE'); page.appendChild(r); return r; },
    createEllipse() { const e = new Node('ELLIPSE'); page.appendChild(e); return e; },
    createNodeFromSvg(svg) {
      if (typeof svg !== 'string' || svg.indexOf('<svg') !== 0) throw new Error('createNodeFromSvg needs an <svg> string');
      if (/undefined|NaN/.test(svg)) throw new Error(`SVG contains undefined/NaN: ${svg.slice(0, 140)}`);
      const m = svg.match(/width="([0-9.]+)" height="([0-9.]+)"/);
      const f = new FrameNode();
      f.type = 'FRAME';
      if (m) { f.width = parseFloat(m[1]); f.height = parseFloat(m[2]); }
      f._svg = svg;
      page.appendChild(f);
      // Real Figma imports the paths as VECTOR children carrying the SVG's
      // stroke and fill colours. Mirror that so colour passes can be checked.
      const stroke = svg.match(/stroke="(#[0-9a-fA-F]{6})"/);
      const fill = svg.match(/fill="(#[0-9a-fA-F]{6})"/);
      if (stroke || fill) {
        const v = new Node('VECTOR');
        v.name = 'Vector';
        const paint = (hex) => ({ type: 'SOLID', color: {
          r: parseInt(hex.slice(1, 3), 16) / 255, g: parseInt(hex.slice(3, 5), 16) / 255, b: parseInt(hex.slice(5, 7), 16) / 255 } });
        if (stroke) v.strokes = [paint(stroke[1])];
        if (fill) v.fills = [paint(fill[1])];
        v.width = f.width; v.height = f.height;
        f.appendChild(v);
      }
      return f;
    },
    loadFontAsync(font) {
      const styles = AVAILABLE[font.family];
      if (!styles || !styles.includes(font.style)) {
        return Promise.reject(new Error(`Font unavailable: ${font.family} ${font.style}`));
      }
      LOADED_FONTS.add(`${font.family}|${font.style}`);
      return Promise.resolve();
    },
    showUI() {},
    ui: { onmessage: null, postMessage() {} },
    notify(msg) { stats.lastNotify = msg; },
    closePlugin() {},
    viewport: { scrollAndZoomIntoView() {} },
  };
}

module.exports = { makeFigma, stats, AVAILABLE, LOADED_FONTS };
