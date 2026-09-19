// Walks a generated page and reports laid-out content that exceeds its parent,
// the way the app's own layout_regression_test.dart fails on overflow.
const fs = require('fs'); const path = require('path'); const vm = require('vm');
const { makeFigma } = require('./figma-stub.js');

const code = fs.readFileSync(path.join(__dirname, '..', 'code.js'), 'utf8');
const figma = makeFigma();
const sandbox = { figma, __html__: '', console, Math, Date, JSON, Object, Array, String, Number, RegExp, parseInt, parseFloat, isNaN, Promise };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(code, sandbox, { filename: 'code.js' });

(async () => {
  await sandbox.generate({ seed: '#2196F3', mode: 'light' });

  const screens = figma.currentPage.children.filter((n) => n.type === 'FRAME' && n.name.includes(' / '));

  // Rows that scroll horizontally in the app, so content wider than the
  // viewport is the intended behaviour rather than an overflow bug.
  const SCROLLS_X = new Set(['FilterChips', 'HabitStrip', 'Icons', 'QuillToolbar', 'Swatches', 'Seeds', 'Presets']);
  const findings = [];

  function walk(node, screenName, depth) {
    if (!node.children || !node.children.length) return;
    const isAuto = node.layoutMode && node.layoutMode !== 'NONE';
    if (isAuto) {
      const horizontal = node.layoutMode === 'HORIZONTAL';
      const gap = node.itemSpacing || 0;
      const padMain = horizontal
        ? (node.paddingLeft || 0) + (node.paddingRight || 0)
        : (node.paddingTop || 0) + (node.paddingBottom || 0);
      const laid = node.children.filter((c) => c.layoutPositioning !== 'ABSOLUTE');
      let used = padMain;
      laid.forEach((c, i) => {
        used += horizontal ? c.width : c.height;
        if (i > 0) used += gap;
      });
      const avail = horizontal ? node.width : node.height;
      const fixed = horizontal
        ? node.primaryAxisSizingMode === 'FIXED'
        : node.primaryAxisSizingMode === 'FIXED';
      if (fixed && used - avail > 1 && !SCROLLS_X.has(node.name) && node.layoutWrap !== 'WRAP') {
        findings.push({
          screen: screenName, node: node.name, axis: horizontal ? 'H' : 'V',
          over: +(used - avail).toFixed(1), avail: +avail.toFixed(1), used: +used.toFixed(1),
        });
      }

      // Cross-axis: a child wider than the content box of a vertical stack.
      const crossAvail = horizontal
        ? node.height - (node.paddingTop || 0) - (node.paddingBottom || 0)
        : node.width - (node.paddingLeft || 0) - (node.paddingRight || 0);
      if ((horizontal ? node.counterAxisSizingMode : node.counterAxisSizingMode) === 'FIXED') {
        laid.forEach((c) => {
          const cross = horizontal ? c.height : c.width;
          if (cross - crossAvail > 1) {
            findings.push({
              screen: screenName, node: node.name + ' › ' + c.name, axis: horizontal ? 'V(cross)' : 'H(cross)',
              over: +(cross - crossAvail).toFixed(1), avail: +crossAvail.toFixed(1), used: +cross.toFixed(1),
            });
          }
        });
      }
    }
    node.children.forEach((c) => walk(c, screenName, depth + 1));
  }

  screens.forEach((s) => walk(s, s.name, 0));

  const byScreen = {};
  findings.forEach((f) => { (byScreen[f.screen] = byScreen[f.screen] || []).push(f); });

  const names = Object.keys(byScreen);
  if (!names.length) {
    console.log('  No overflow found across ' + screens.length + ' screens.');
  } else {
    console.log('  Overflow findings on ' + names.length + ' of ' + screens.length + ' screens:\n');
    names.forEach((n) => {
      console.log('  ' + n);
      byScreen[n].slice(0, 6).forEach((f) => {
        console.log(`      ${f.axis.padEnd(9)} ${f.node.padEnd(34)} needs ${f.used}, has ${f.avail}  (over by ${f.over})`);
      });
      if (byScreen[n].length > 6) console.log(`      ... ${byScreen[n].length - 6} more`);
    });
  }
  console.log('\n  total findings: ' + findings.length);
})();
