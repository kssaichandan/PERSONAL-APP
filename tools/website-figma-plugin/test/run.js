// Executes code.js against the stubbed Figma API across viewports and screen
// selections, so a broken builder fails here rather than in Figma.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { makeFigma, stats } = require('./figma-stub.js');

const code = fs.readFileSync(path.join(__dirname, '..', 'code.js'), 'utf8');

async function run(viewport, screens, annotations) {
  const figma = makeFigma();
  const sandbox = { figma, __html__: '<html></html>', console, Math, Date, JSON,
                    Object, Array, String, Number, RegExp, parseInt, parseFloat, isNaN, Promise };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: 'code.js' });
  if (typeof figma.ui.onmessage !== 'function') throw new Error('plugin never registered ui.onmessage');
  const before = stats.nodes;
  const count = await sandbox.generate({ viewport, screens, annotations });
  return { count, nodes: stats.nodes - before, page: figma.currentPage };
}

(async () => {
  const cases = [
    { vp: 'Desktop' }, { vp: 'Laptop' }, { vp: 'Tablet' },
    { vp: 'Desktop', annotations: false },
    { vp: 'Desktop', screens: ['Calculator'] },
    { vp: 'Tablet', screens: ['Settings', 'Life'] },
  ];

  let failed = 0;
  for (const c of cases) {
    const label = `${c.vp}${c.screens ? ' / ' + c.screens.join(',') : ''}${c.annotations === false ? ' / no-notes' : ''}`;
    try {
      const t0 = Date.now();
      const r = await run(c.vp, c.screens, c.annotations);
      console.log(`  PASS  ${label.padEnd(34)} boards=${String(r.count).padStart(2)}  nodes=${String(r.nodes).padStart(5)}  ${Date.now() - t0}ms`);
      if (r.count === 0) { console.log('        ^ produced nothing'); failed++; }
    } catch (e) {
      failed++;
      console.log(`  FAIL  ${label}\n        ${e.message}`);
      if (process.env.STACK) console.log(e.stack);
    }
  }

  const r = await run('Desktop');
  const boards = r.page.children.filter((n) => n.type === 'FRAME' && /^[0-9]\./.test(n.name));
  console.log(`\n  Boards (${boards.length}):`);
  boards.forEach((f) => console.log(`    ${f.name.padEnd(18)} ${Math.round(f.width)} x ${Math.round(f.height)}`));

  const uniq = [...new Set(stats.warnings)];
  if (uniq.length) {
    console.log(`\n  Warnings (${uniq.length}):`);
    uniq.slice(0, 15).forEach((w) => console.log('    - ' + w));
  }
  console.log(`\n  ${failed ? failed + ' CASE(S) FAILED' : 'All cases passed'}`);
  process.exit(failed ? 1 : 0);
})();
