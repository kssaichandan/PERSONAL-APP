// Finds text that spills out of its box, and content that spills out of a
// fixed-size frame, in every board at every fidelity: the overlaps a user saw
// in real Figma (Notes / Grid body text running over the date row).
//
// Uses layout-mock.js, which wraps text across lines and, like Figma, never
// grows a fixed text box. figma-stub.js keeps all text on one line, so it
// cannot see this class of bug.
//
//   node test/overflow.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const mock = require('./layout-mock');

const code = fs.readFileSync(path.join(__dirname, '..', 'code.js'), 'utf8');

// Rows that scroll sideways in the app; wider content is intended there.
const SCROLLS_X = new Set(['FilterChips', 'HabitStrip', 'Icons', 'QuillToolbar', 'Swatches', 'Seeds', 'Presets']);
const TOL = 1;

function pathOf(n) {
  const parts = [];
  for (let x = n; x && x.type !== 'PAGE'; x = x.parent) parts.unshift(x.name);
  return parts.join(' / ');
}

(async () => {
  const figma = mock.makeFigma();
  const sandbox = { figma, __html__: '', console, Math, Date, JSON, Object, Array, String, Number, RegExp, parseInt, parseFloat, isNaN, Promise };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: 'code.js' });
  await sandbox.generate({ seed: '#2196F3', mode: 'both', fidelities: ['low', 'medium', 'high'] });

  const boards = figma.currentPage.children.filter((n) => n.type === 'FRAME');
  const findings = [];
  let texts = 0;

  boards.forEach((board) => {
    board._solve();
    (function walk(n) {
      if (n.type === 'TEXT') {
        texts++;
        if (n.textAutoResize === 'NONE') {
          const lines = n.wrap(n._w); // honours ENDING + maxLines, like Figma
          const need = lines.length * n.lineHeightPx();
          if (need > n._h + TOL) {
            findings.push(`text needs ${need.toFixed(0)}dp in a ${n._h.toFixed(0)}dp box and spills over: ${pathOf(n)} "${n.characters.slice(0, 40)}"`);
          }
        }
        return;
      }
      const auto = n.layoutMode && n.layoutMode !== 'NONE';
      if (auto && n._contentPrimary !== undefined && !n.clipsContent && n.name !== 'Body') {
        const horizontal = n._primaryAxis === 'h';
        const skip = horizontal && (SCROLLS_X.has(n.name) || n.layoutWrap === 'WRAP');
        const over = n._contentPrimary - n._primaryInner;
        if (!skip && over > TOL) {
          findings.push(`content overflows by ${over.toFixed(0)}dp (${horizontal ? 'sideways' : 'downwards'}) and overlaps what follows: ${pathOf(n)}`);
        }
      }
      (n.children || []).forEach(walk);
    })(board);
  });

  console.log(`  ${boards.length} boards, ${texts} text nodes checked`);
  if (findings.length) {
    const unique = [...new Set(findings.map((f) => f.replace(/ · (Low|Medium|High)( · (light|dark))?/, '')))];
    console.log(`  FAIL  ${findings.length} overflow(s), ${unique.length} distinct:`);
    unique.slice(0, 40).forEach((f) => console.log('    • ' + f));
    process.exitCode = 1;
  } else {
    console.log('  No text or content overflows its box');
  }
})().catch((e) => { console.error(e.stack); process.exitCode = 1; });
