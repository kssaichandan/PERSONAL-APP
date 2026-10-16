// Renders boards to SVG files for a visual check, using layout-mock.js (an
// approximation of Figma's layout and text metrics, not Figma itself).
//
//   node test/render.js <outDir> [group,group] [low,medium,high] [light|dark|both]
//
// Open the SVGs in a browser, or rasterise them, and compare them with the
// real website side by side.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const mock = require('./layout-mock');

const outDir = process.argv[2] || path.join(__dirname, 'out');
const groups = process.argv[3] ? process.argv[3].split(',') : undefined;
const levels = process.argv[4] ? process.argv[4].split(',') : ['high'];
const mode = process.argv[5] || 'light';

function hexOf(c) {
  const to = (v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0');
  return '#' + to(c.r) + to(c.g) + to(c.b);
}
function paint(paints) {
  if (!Array.isArray(paints)) return null;
  const p = paints.find((x) => x && x.visible !== false);
  if (!p) return null;
  if (p.type === 'SOLID') return { hex: hexOf(p.color), a: p.opacity === undefined ? 1 : p.opacity };
  if (p.gradientStops) {
    const s = p.gradientStops[0];
    return { hex: hexOf(s.color), a: s.color.a === undefined ? 1 : s.color.a };
  }
  return null;
}
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const WEIGHT = { Regular: 400, Medium: 500, 'Semi Bold': 600, Bold: 700, 'Extra Bold': 800, Black: 900 };

function roundedPath(x, y, w, h, tl, tr, br, bl) {
  const m = Math.min(w, h) / 2;
  [tl, tr, br, bl] = [tl, tr, br, bl].map((r) => Math.max(0, Math.min(r || 0, m)));
  return `M${x + tl},${y}H${x + w - tr}Q${x + w},${y} ${x + w},${y + tr}V${y + h - br}Q${x + w},${y + h} ${x + w - br},${y + h}` +
    `H${x + bl}Q${x},${y + h} ${x},${y + h - bl}V${y + tl}Q${x},${y} ${x + tl},${y}Z`;
}

function render(root) {
  root._solve();
  const W = Math.ceil(root._w), H = Math.ceil(root._h);
  const defs = [];
  const out = [];
  let clipId = 0;

  (function walk(node, ox, oy) {
    if (node.visible === false) return;
    const x = ox + node._x, y = oy + node._y, w = node._w, h = node._h;
    const op = node.opacity !== undefined && node.opacity < 1 ? node.opacity : 1;
    if (op < 1) out.push(`<g opacity="${op}">`);

    if (node.type === 'TEXT') {
      const c = paint(node.fills) || { hex: '#000', a: 1 };
      const lines = node.wrap(node._w);
      const lh = node.lineHeightPx();
      const weight = WEIGHT[node._fontName.style] || 400;
      const deco = node.textDecoration === 'STRIKETHROUGH' ? 'line-through' : node.textDecoration === 'UNDERLINE' ? 'underline' : '';
      const ls = node.letterSpacing && node.letterSpacing.value ? ` letter-spacing="${node.letterSpacing.value}"` : '';
      lines.forEach((line, i) => {
        let tx = x, anchor = 'start';
        if (node.textAlignHorizontal === 'CENTER') { tx = x + w / 2; anchor = 'middle'; }
        else if (node.textAlignHorizontal === 'RIGHT') { tx = x + w; anchor = 'end'; }
        const ty = y + lh * i + lh / 2 + node.fontSize * 0.35;
        out.push(`<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" font-size="${node.fontSize}" font-weight="${weight}" fill="${c.hex}"` +
          `${c.a < 1 ? ` fill-opacity="${c.a}"` : ''} text-anchor="${anchor}"${ls}${deco ? ` text-decoration="${deco}"` : ''}>${esc(line)}</text>`);
      });
      if (op < 1) out.push('</g>');
      return;
    }

    const vec = node._svg && (node.children || []).find((k) => k.type === 'VECTOR');
    if (node._svg && vec) {
      // Draw the glyph in its vector's current colour (fidelity passes recolour it).
      const vp = paint(vec.fills);
      out.push(node._svg.replace(/^<svg /, `<svg x="${x.toFixed(1)}" y="${y.toFixed(1)}" `)
        .replace(/fill="#[0-9a-fA-F]{6}"/, `fill="${vp ? vp.hex : '#000'}"${vp && vp.a < 1 ? ` fill-opacity="${vp.a}"` : ''}`));
      if (op < 1) out.push('</g>');
      return;
    }

    const f = paint(node.fills), s = paint(node.strokes);
    const sw = node.strokeWeight || 1;
    const shadowed = Array.isArray(node.effects) && node.effects.some((e) => e.type === 'DROP_SHADOW');
    const filter = shadowed ? ' filter="url(#shadow)"' : '';
    if (node.type === 'ELLIPSE') {
      if (node.arcData && node.arcData.endingAngle - node.arcData.startingAngle < Math.PI * 2 - 0.01) {
        const r = w / 2 - sw / 2, cx = x + w / 2, cy = y + h / 2;
        const a0 = node.arcData.startingAngle, a1 = node.arcData.endingAngle;
        const large = a1 - a0 > Math.PI ? 1 : 0;
        const p0 = [cx + r * Math.cos(a0), cy + r * Math.sin(a0)], p1 = [cx + r * Math.cos(a1), cy + r * Math.sin(a1)];
        if (s) out.push(`<path d="M${p0[0]},${p0[1]}A${r},${r} 0 ${large} 1 ${p1[0]},${p1[1]}" fill="none" stroke="${s.hex}" stroke-width="${sw}" stroke-linecap="round"/>`);
      } else {
        out.push(`<ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2 - (s ? sw / 2 : 0)}" ry="${h / 2 - (s ? sw / 2 : 0)}"` +
          ` fill="${f ? f.hex : 'none'}"${f && f.a < 1 ? ` fill-opacity="${f.a}"` : ''}` +
          (s ? ` stroke="${s.hex}" stroke-width="${sw}"${s.a < 1 ? ` stroke-opacity="${s.a}"` : ''}` : '') + `${filter}/>`);
      }
    } else if (f || s || shadowed) {
      const cr = typeof node.cornerRadius === 'number' ? node.cornerRadius : 0;
      const tl = node.topLeftRadius !== undefined ? node.topLeftRadius : cr;
      const tr = node.topRightRadius !== undefined ? node.topRightRadius : cr;
      const br = node.bottomRightRadius !== undefined ? node.bottomRightRadius : cr;
      const bl = node.bottomLeftRadius !== undefined ? node.bottomLeftRadius : cr;
      const sides = ['strokeTopWeight', 'strokeRightWeight', 'strokeBottomWeight', 'strokeLeftWeight'].map((k) => node[k]);
      const perSide = sides.some((v) => v !== undefined);
      const inset = s && !perSide ? sw / 2 : 0;
      out.push(`<path d="${roundedPath(x + inset, y + inset, w - inset * 2, h - inset * 2, tl, tr, br, bl)}" fill="${f ? f.hex : 'none'}"` +
        `${f && f.a < 1 ? ` fill-opacity="${f.a}"` : ''}` +
        (s && !perSide ? ` stroke="${s.hex}" stroke-width="${sw}"${s.a < 1 ? ` stroke-opacity="${s.a}"` : ''}` : '') + `${filter}/>`);
      if (s && perSide) {
        const [t, r, b, l] = sides.map((v) => v || 0);
        const so = s.a < 1 ? ` stroke-opacity="${s.a}"` : '';
        if (t) out.push(`<line x1="${x}" y1="${y + t / 2}" x2="${x + w}" y2="${y + t / 2}" stroke="${s.hex}" stroke-width="${t}"${so}/>`);
        if (b) out.push(`<line x1="${x}" y1="${y + h - b / 2}" x2="${x + w}" y2="${y + h - b / 2}" stroke="${s.hex}" stroke-width="${b}"${so}/>`);
        if (l) out.push(`<line x1="${x + l / 2}" y1="${y}" x2="${x + l / 2}" y2="${y + h}" stroke="${s.hex}" stroke-width="${l}"${so}/>`);
        if (r) out.push(`<line x1="${x + w - r / 2}" y1="${y}" x2="${x + w - r / 2}" y2="${y + h}" stroke="${s.hex}" stroke-width="${r}"${so}/>`);
      }
    }

    const kids = node.children || [];
    if (kids.length) {
      let close = '';
      if (node.clipsContent && node !== root) {
        const id = 'c' + (++clipId);
        const cr = typeof node.cornerRadius === 'number' ? node.cornerRadius : 0;
        defs.push(`<clipPath id="${id}"><path d="${roundedPath(x, y, w, h, node.topLeftRadius !== undefined ? node.topLeftRadius : cr,
          node.topRightRadius !== undefined ? node.topRightRadius : cr, node.bottomRightRadius !== undefined ? node.bottomRightRadius : cr,
          node.bottomLeftRadius !== undefined ? node.bottomLeftRadius : cr)}"/></clipPath>`);
        out.push(`<g clip-path="url(#${id})">`);
        close = '</g>';
      }
      kids.forEach((k) => walk(k, x, y));
      out.push(close);
    }
    if (op < 1) out.push('</g>');
  })(root, -root._x, -root._y);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Inter, 'Helvetica Neue', Arial, sans-serif">` +
    `<defs><filter id="shadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="4" stdDeviation="8" flood-opacity="0.18"/></filter>${defs.join('')}</defs>` +
    `<rect width="100%" height="100%" fill="#fff"/>${out.join('\n')}</svg>`;
}

(async () => {
  const figma = mock.makeFigma();
  const sandbox = { figma, __html__: '', console, Math, Date, JSON, Object, Array, String, Number, RegExp, parseInt, parseFloat, isNaN, Promise };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'code.js'), 'utf8'), sandbox, { filename: 'code.js' });
  const count = await sandbox.generate({ seed: '#2196F3', mode, groups, fidelities: levels, layout: 'stacked' });
  fs.mkdirSync(outDir, { recursive: true });
  const boards = figma.currentPage.children.filter((n) => n.type === 'FRAME');
  boards.forEach((b) => {
    const file = b.name.replace(/[^A-Za-z0-9·]+/g, '-').replace(/·/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '') + '.svg';
    fs.writeFileSync(path.join(outDir, file), render(b));
  });
  console.log(`Rendered ${boards.length} of ${count} boards to ${outDir}`);
})().catch((e) => { console.error(e.stack); process.exit(1); });
