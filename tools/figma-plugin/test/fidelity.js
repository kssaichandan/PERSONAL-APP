// Checks the Low / Medium fidelity pass against the High boards it is derived
// from. The promise being tested: same layout to the pixel, different fidelity.
//
//   node test/fidelity.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const STUB = require.resolve('./figma-stub.js');
const code = fs.readFileSync(path.join(__dirname, '..', 'code.js'), 'utf8');

let failures = 0;
let checks = 0;
function check(ok, message) {
  checks++;
  if (!ok) { failures++; if (failures <= 40) console.log('  FAIL  ' + message); }
}

function load() {
  delete require.cache[STUB];
  const { makeFigma, stats } = require(STUB);
  const figma = makeFigma();
  const sandbox = { figma, __html__: '', console, Math, Date, JSON, Object, Array, String, Number, RegExp, parseInt, parseFloat, isNaN, Promise };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: 'code.js' });
  return { figma, sandbox, stats };
}

function walk(node, fn) {
  fn(node);
  (node.children || []).forEach((c) => walk(c, fn));
}

const hex = (c) => '#' + [c.r, c.g, c.b].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
const isGrey = (c) => Math.abs(c.r - c.g) < 1e-6 && Math.abs(c.g - c.b) < 1e-6;
const isIcon = (n) => n.type === 'FRAME' && /^icon\//.test(n.name);

const LOW_ALLOWED = new Set(['#FFFFFF', '#F0F0F0', '#DADADA', '#A8A8A8', '#4A4A4A', '#BDBDBD', '#C8C8C8']);

function paintsOf(n) {
  return [].concat(Array.isArray(n.fills) ? n.fills : [], Array.isArray(n.strokes) ? n.strokes : []);
}

// Walk High and Low/Medium boards in parallel and require identical geometry.
// Icon internals are skipped: that is the one place Low deliberately differs.
// The boards themselves sit in different rows on purpose, so the root is
// compared by size only; every node inside it must match in size and position.
function sameGeometry(a, b, where, isRoot) {
  const fmt = (n) => `${Math.round(n.width * 100) / 100}x${Math.round(n.height * 100) / 100}` +
    (isRoot ? '' : `@${Math.round(n.x * 100) / 100},${Math.round(n.y * 100) / 100}`);
  if (fmt(a) !== fmt(b)) return `${where}: ${a.name} ${fmt(a)} vs ${b.name} ${fmt(b)}`;
  if (isIcon(a)) return null;
  // Greeked copy: a text node becomes a placeholder holding grey lines.
  if (a.type === 'TEXT') {
    if (b.type === 'TEXT' || b.name === 'Text placeholder') return null;
    return `${where}: text replaced by ${b.type} "${b.name}"`;
  }
  const ka = a.children || [], kb = b.children || [];
  if (ka.length !== kb.length) return `${where}: ${a.name} has ${ka.length} children vs ${kb.length}`;
  for (let i = 0; i < ka.length; i++) {
    const r = sameGeometry(ka[i], kb[i], where + ' / ' + ka[i].name, false);
    if (r) return r;
  }
  return null;
}

(async () => {
  // --- 1. colour maths -------------------------------------------------------
  {
    const { sandbox } = load();
    const L = sandbox.relativeLuminance;
    let worst = 0;
    for (let i = 0; i < 2000; i++) {
      const c = { r: Math.random(), g: Math.random(), b: Math.random() };
      const g = sandbox.greyForLuminance(L(c));
      worst = Math.max(worst, Math.abs(L(g) - L(c)));
      check(isGrey(g), 'medium grey is not neutral');
    }
    check(worst < 1e-6, `medium greys do not preserve luminance (worst error ${worst})`);
    console.log(`  colour maths: luminance preserved to ${worst.toExponential(1)} over 2000 random colours`);
  }

  // --- 1b. greeking wrapped text --------------------------------------------
  // The stub never wraps text, so multi-line copy is exercised directly: every
  // combination of type size and box height must yield lines that fit.
  {
    const { sandbox } = load();
    await sandbox.resolveFonts();
    let cases = 0;
    for (const size of [10, 11, 12, 13, 14, 16]) {
      for (const line of [size * 1.2, size * 1.35, size * 1.5]) {
        for (let ratio = 1; ratio <= 6.01; ratio += 0.1) {
          const parent = sandbox.Frame({ name: 'Host', w: 300, layout: 'V' });
          const t = sandbox.Text('Lorem ipsum dolor sit amet consectetur adipiscing', { size, line, w: 240, h: line * ratio });
          parent.appendChild(t);
          sandbox.greekText(t);
          const block = parent.children[0];
          const bars = block.children;
          const used = (block.paddingTop || 0) + bars.reduce((a, b) => a + b.height, 0) + Math.max(0, bars.length - 1) * block.itemSpacing;
          check(block.name === 'Text placeholder', 'greekText did not produce a placeholder');
          check(Math.abs(block.height - line * ratio) < 0.01 && Math.abs(block.width - 240) < 0.01, 'placeholder changed the footprint');
          check(used <= block.height + 0.5, `size ${size} line ${line.toFixed(1)} x${ratio.toFixed(1)}: lines need ${used.toFixed(1)} of ${block.height.toFixed(1)}`);
          check(bars.length === Math.max(1, Math.floor(ratio + 0.001)), `size ${size} x${ratio.toFixed(1)}: ${bars.length} lines drawn for a ${ratio.toFixed(1)}-line box`);
          cases++;
        }
      }
    }
    console.log(`  greeking: ${cases} wrapped-text cases fit their box`);
  }

  // --- 2. a full three-level run --------------------------------------------
  const { figma, sandbox, stats } = load();
  stats.warnings.length = 0;
  const count = await sandbox.generate({ seed: '#2196F3', mode: 'light', fidelities: ['low', 'medium', 'high'] });
  const boards = figma.currentPage.children.filter((n) => n.type === 'FRAME' && / · (Low|Medium|High)/.test(n.name));
  const by = { Low: [], Medium: [], High: [] };
  boards.forEach((b) => by[b.name.match(/ · (Low|Medium|High)/)[1]].push(b));

  const N = sandbox.SCREENS.length;
  check(N === 36, `expected 36 registered screens, got ${N}`);
  check(count === N * 3, `expected ${N * 3} boards (${N} x 3), got ${count}`);
  check(by.Low.length === N && by.Medium.length === N && by.High.length === N,
    `boards per level: low ${by.Low.length}, medium ${by.Medium.length}, high ${by.High.length}`);
  check(stats.warnings.length === 0, 'stub warnings: ' + stats.warnings.slice(0, 3).join('; '));

  const key = (b) => b.name.replace(/ · (Low|Medium|High).*$/, '');
  const high = new Map(by.High.map((b) => [key(b), b]));

  for (const level of ['Low', 'Medium']) {
    for (const board of by[level]) {
      const k = key(board);
      const h = high.get(k);
      check(!!h, `${level} board "${k}" has no High counterpart`);
      if (!h) continue;

      // Same column, so the progression reads top to bottom.
      check(Math.abs(board.x - h.x) < 0.01, `${k}: ${level} is not in the same column as High`);

      // Same layout, to the pixel.
      const diff = sameGeometry(h, board, k, true);
      check(!diff, `${level} layout differs from High: ${diff}`);

      walk(board, (n) => {
        check(!(n.effects && n.effects.length), `${k} (${level}): ${n.name} still has effects`);
        paintsOf(n).forEach((p) => {
          check(p.type === 'SOLID', `${k} (${level}): ${n.name} has a ${p.type} paint`);
          if (p.type !== 'SOLID') return;
          check(isGrey(p.color), `${k} (${level}): ${n.name} has colour ${hex(p.color)}`);
          if (level === 'Low') check(LOW_ALLOWED.has(hex(p.color)), `${k} (Low): ${n.name} uses ${hex(p.color)}, off the grey ramp`);
        });
      });

      const texts = [], hTexts = [];
      walk(board, (n) => { if (n.type === 'TEXT') texts.push(n.characters); });
      walk(h, (n) => { if (n.type === 'TEXT') hTexts.push(n); });

      if (level === 'Medium') {
        check(JSON.stringify(texts) === JSON.stringify(hTexts.map((t) => t.characters)),
          `${k} (Medium): text differs from High`);
        walk(board, (n) => { if (isIcon(n)) check(n.children.length > 0 && n.children[0].type === 'VECTOR', `${k} (Medium): icon ${n.name} lost its glyph`); });
      } else {
        const expectedKept = hTexts.filter((t) => !sandbox.shouldGreek(t)).map((t) => t.characters);
        check(JSON.stringify(texts) === JSON.stringify(expectedKept), `${k} (Low): kept text is not exactly the non-body text`);
        walk(board, (n) => {
          if (n.type === 'TEXT') check(!sandbox.shouldGreek(n), `${k} (Low): body copy not greeked: "${n.characters.slice(0, 30)}"`);
          if (isIcon(n)) check(n.children.length === 1 && n.children[0].type === 'ELLIPSE', `${k} (Low): icon ${n.name} not reduced to a placeholder`);
          if (n.name === 'Text placeholder') {
            // The grey lines must fit their box, or Figma clips them.
            const lines = n.children;
            const used = (n.paddingTop || 0) + lines.reduce((a, l) => a + l.height, 0) + Math.max(0, lines.length - 1) * (n.itemSpacing || 0);
            check(used <= n.height + 0.5, `${k} (Low): text lines need ${used.toFixed(1)}dp in a ${n.height.toFixed(1)}dp placeholder`);
            lines.forEach((l) => check(l.width <= n.width + 0.5, `${k} (Low): a text line is wider than its placeholder`));
            check(lines.length >= 1, `${k} (Low): empty text placeholder`);
          }
          if (n !== board && typeof n.cornerRadius === 'number' && n.cornerRadius > 4) {
            check(n.cornerRadius >= Math.min(n.width, n.height) / 2 - 0.5, `${k} (Low): ${n.name} keeps radius ${n.cornerRadius}`);
          }
        });
      }
    }
  }

  // High inside a mixed run must match a High-only run exactly.
  {
    const solo = load();
    await solo.sandbox.generate({ seed: '#2196F3', mode: 'light' });
    const soloBoards = new Map(solo.figma.currentPage.children
      .filter((n) => n.type === 'FRAME' && n.name.includes(' / ')).map((b) => [key(b), b]));
    let compared = 0;
    for (const b of by.High) {
      const s = soloBoards.get(key(b));
      if (!s) { check(false, `High board ${key(b)} missing from a High-only run`); continue; }
      const strip = (n) => JSON.stringify({ w: n.width, h: n.height, f: n.fills, s: n.strokes, e: n.effects, c: n.characters, k: (n.children || []).map(strip) });
      check(strip(b) === strip(s), `${key(b)}: High differs between a mixed run and a High-only run`);
      compared++;
    }
    console.log(`  high fidelity: ${compared} boards identical to a High-only run`);
  }

  // --- 3. other combinations -----------------------------------------------
  const combos = [
    { mode: 'dark', fidelities: ['low', 'medium', 'high'], expect: 108 },
    { mode: 'both', fidelities: ['low', 'medium', 'high'], expect: 144 },
    { mode: 'light', fidelities: ['low'], expect: 36 },
    { mode: 'light', fidelities: ['medium', 'high'], expect: 72 },
    { mode: 'light', fidelities: ['low', 'medium'], groups: ['Calculator', 'Life'], expect: 12 },
    { mode: 'light', fidelities: ['nonsense'], expect: 36 },
  ];
  for (const c of combos) {
    const r = load();
    let n = -1, err = null;
    try { n = await r.sandbox.generate(Object.assign({ seed: '#6750A4' }, c)); } catch (e) { err = e.message; }
    check(!err, `${JSON.stringify(c)} threw ${err}`);
    check(n === c.expect, `${JSON.stringify(c)} drew ${n} boards, expected ${c.expect}`);
    check(r.stats.warnings.length === 0, `${JSON.stringify(c)} stub warnings: ${r.stats.warnings[0]}`);
    // Wireframe rows stay light whatever the theme; only High follows it.
    const surfaces = r.figma.currentPage.children
      .filter((b) => b.type === 'FRAME' && / · (Low|Medium)/.test(b.name))
      .map((b) => b.fills[0] && b.fills[0].color);
    check(surfaces.every((col) => col && col.r > 0.8), `${JSON.stringify(c)}: a wireframe board is drawn dark`);
  }

  console.log(`\n  ${checks} checks, ${failures} failed`);
  if (failures) { console.log('  FAILED'); process.exitCode = 1; } else console.log('  All fidelity checks passed');
})().catch((e) => { console.error(e.stack); process.exitCode = 1; });
