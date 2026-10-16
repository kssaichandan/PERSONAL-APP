// Executes code.js against the stub for a range of seeds and themes, so a
// broken builder fails here rather than in front of the user.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { makeFigma, stats } = require('./figma-stub.js');

const code = fs.readFileSync(path.join(__dirname, '..', 'code.js'), 'utf8');

async function run(seed, mode, groups) {
  const figma = makeFigma();
  const sandbox = { figma, __html__: '<html></html>', console, Math, Date, JSON, Object, Array, String, Number, RegExp, parseInt, parseFloat, isNaN, Promise };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: 'code.js' });

  if (typeof figma.ui.onmessage !== 'function') throw new Error('plugin never registered ui.onmessage');

  const before = stats.nodes;
  const count = await sandbox.generate({ seed, mode, groups });
  return { count, nodes: stats.nodes - before, page: figma.currentPage };
}

(async () => {
  const cases = [
    { seed: '#2196F3', mode: 'light' },
    { seed: '#2196F3', mode: 'dark' },
    { seed: '#6750A4', mode: 'both' },
    { seed: '#E91E63', mode: 'light' },
    { seed: '#009688', mode: 'dark' },
    { seed: '#000000', mode: 'light' },
    { seed: '#FFFFFF', mode: 'dark' },
    { seed: '#2196F3', mode: 'light', groups: ['Calculator'] },
  ];

  let failed = 0;
  for (const c of cases) {
    const label = `${c.seed} / ${c.mode}${c.groups ? ' / ' + c.groups.join(',') : ''}`;
    try {
      const t0 = Date.now();
      const r = await run(c.seed, c.mode, c.groups);
      const frames = r.page.children.filter((n) => n.type === 'FRAME' && /\//.test(n.name));
      console.log(`  PASS  ${label.padEnd(34)} screens=${String(r.count).padStart(3)}  nodes=${String(r.nodes).padStart(6)}  ${Date.now() - t0}ms`);
      if (r.count === 0) { console.log('        ^ produced no screens'); failed++; }
    } catch (e) {
      failed++;
      console.log(`  FAIL  ${label}`);
      console.log(`        ${e.message}`);
      if (process.env.STACK) console.log(e.stack);
    }
  }

  // Inspect one full build for structural sanity.
  const r = await run('#2196F3', 'light');
  const named = r.page.children.filter((n) => n.type === 'FRAME' && n.name.includes(' / '));
  console.log(`\n  Screens produced (${named.length}):`);
  named.forEach((f) => {
    const flag = (f.width !== 1440) ? `  <-- width ${f.width}` : '';
    console.log(`    ${f.name.padEnd(42)} ${Math.round(f.width)}x${Math.round(f.height)}${flag}`);
  });

  const uniqueWarnings = [...new Set(stats.warnings)];
  if (uniqueWarnings.length) {
    console.log(`\n  Warnings (${uniqueWarnings.length} unique):`);
    uniqueWarnings.slice(0, 20).forEach((w) => console.log('    - ' + w));
  }

  console.log(`\n  ${failed ? failed + ' CASE(S) FAILED' : 'All cases passed'}`);
  process.exit(failed ? 1 : 0);
})();
