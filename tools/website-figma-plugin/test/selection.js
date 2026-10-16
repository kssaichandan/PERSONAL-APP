// Checks per-screen selection and the side-by-side layout.
//
//   node test/selection.js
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
  const sent = [];
  figma.ui.postMessage = (m) => sent.push(m);
  const sandbox = { figma, __html__: '', console, Math, Date, JSON, Object, Array, String, Number, RegExp, parseInt, parseFloat, isNaN, Promise };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: 'code.js' });
  return { figma, sandbox, stats, sent };
}

const boardsOf = (figma) => figma.currentPage.children.filter((n) => n.type === 'FRAME' && n.name.includes(' / '));
const overlaps = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

(async () => {
  // --- the screen list the panel receives ----------------------------------
  const { figma, sent } = load();
  figma.ui.onmessage({ type: 'ready' });
  const listMsg = sent.find((m) => m.type === 'screens');
  check(!!listMsg, 'no screen list sent in reply to ready');
  const list = listMsg ? listMsg.screens : [];
  check(list.length === 37, `screen list has ${list.length} entries, expected 37`);
  check(new Set(list.map((s) => s.id)).size === list.length, 'screen ids are not unique');
  check(JSON.stringify(listMsg.groups) === JSON.stringify(['Onboarding', 'Notes', 'Habits', 'Calendar', 'Calculator', 'Life', 'Settings']),
    'group order sent to the panel changed');

  // --- each id draws exactly its own board ---------------------------------
  for (const s of list) {
    const r = load();
    const n = await r.sandbox.generate({ seed: '#2196F3', mode: 'light', screens: [s.id] });
    const boards = boardsOf(r.figma);
    check(n === 1 && boards.length === 1, `${s.id}: drew ${n} boards (${boards.length} on page), expected 1`);
    if (boards[0]) check(boards[0].name === `${s.group} / ${s.label} · High`, `${s.id}: board is "${boards[0].name}", list says "${s.group} / ${s.label}"`);
    if (boards[0]) check(boards[0].width === 1440 && boards[0].height === 900, `${s.id}: board is ${boards[0].width}x${boards[0].height}, every board must be 1440x900`);
  }
  console.log(`  selection: each of ${list.length} screens draws exactly its own board`);

  // --- subsets, bad ids, empty selections -------------------------------------
  {
    const r = load();
    const n = await r.sandbox.generate({ seed: '#2196F3', screens: ['notes-grid', 'nope', 'life-journey'], fidelities: ['low', 'medium', 'high'] });
    check(n === 6, `2 valid screens x 3 levels drew ${n}, expected 6 (unknown ids must be ignored)`);
  }
  for (const msg of [{ screens: ['nope'] }, { groups: ['Nope'] }]) {
    const r = load();
    let err = null;
    try { await r.sandbox.generate(Object.assign({ seed: '#2196F3' }, msg)); } catch (e) { err = e.message; }
    check(err === 'Pick at least one screen.', `${JSON.stringify(msg)} should be refused, got ${err}`);
  }
  {
    // The old group-based message still works.
    const r = load();
    const n = await r.sandbox.generate({ seed: '#2196F3', mode: 'light', groups: ['Calculator'] });
    check(n === 2, `groups: ['Calculator'] drew ${n}, expected 2`);
  }

  // --- side by side ------------------------------------------------------------
  const cases = [
    { name: 'main six, all levels', screens: ['notes-grid', 'habits-today', 'calendar-month', 'calculator-basic', 'life-journey', 'settings-top'], fidelities: ['low', 'medium', 'high'], mode: 'light', per: 3 },
    { name: 'all screens, all levels', fidelities: ['low', 'medium', 'high'], mode: 'light', per: 3 },
    { name: 'all screens, low + high both themes', fidelities: ['low', 'high'], mode: 'both', per: 3 },
    { name: 'two screens, medium + high', screens: ['notes-editor', 'habits-details'], fidelities: ['medium', 'high'], mode: 'dark', per: 2 },
  ];
  for (const c of cases) {
    const r = load();
    r.stats.warnings.length = 0;
    const msg = Object.assign({ seed: '#6750A4', layout: 'side' }, c);
    const n = await r.sandbox.generate(msg);
    const boards = boardsOf(r.figma);
    const ids = c.screens || list.map((s) => s.id);
    check(n === ids.length * c.per, `${c.name}: drew ${n}, expected ${ids.length * c.per}`);
    check(r.stats.warnings.length === 0, `${c.name}: stub warnings ${r.stats.warnings[0]}`);

    // No two boards overlap anywhere on the page.
    let clash = 0;
    for (let i = 0; i < boards.length; i++) for (let j = i + 1; j < boards.length; j++) if (overlaps(boards[i], boards[j])) clash++;
    check(clash === 0, `${c.name}: ${clash} pairs of boards overlap`);

    const panels = r.figma.currentPage.children.filter((x) => x.type === 'RECTANGLE' && /^Set \//.test(x.name));
    check(panels.length === ids.length, `${c.name}: ${panels.length} set panels for ${ids.length} screens`);
    for (let i = 0; i < panels.length; i++) for (let j = i + 1; j < panels.length; j++) {
      check(!overlaps(panels[i], panels[j]), `${c.name}: panels ${panels[i].name} and ${panels[j].name} overlap`);
    }
    // Panels sit beneath every board.
    const firstBoard = r.figma.currentPage.children.findIndex((x) => x.type === 'FRAME');
    const lastPanel = Math.max(...panels.map((p) => r.figma.currentPage.children.indexOf(p)));
    check(lastPanel < firstBoard, `${c.name}: a set panel is drawn above a board`);

    for (const s of list.filter((x) => ids.includes(x.id))) {
      const key = `${s.group} / ${s.label}`;
      const set = boards.filter((b) => b.name.startsWith(key + ' · ')).sort((a, b) => a.x - b.x);
      check(set.length === c.per, `${c.name}: ${key} has ${set.length} boards, expected ${c.per}`);
      // One row, in level order, inside its own panel.
      check(set.every((b) => Math.abs(b.y - set[0].y) < 0.01), `${c.name}: ${key} boards are not on one row`);
      const order = set.map((b) => b.name.split(' · ').slice(1).join(' · '));
      const want = [];
      msg.fidelities.forEach((l) => {
        if (l !== 'high') want.push(l === 'low' ? 'Low' : 'Medium');
        else if (msg.mode === 'both') want.push('High · light', 'High · dark');
        else want.push('High');
      });
      check(JSON.stringify(order) === JSON.stringify(want), `${c.name}: ${key} order ${order} vs ${want}`);
      const panel = panels.find((p) => p.name === 'Set / ' + key);
      check(!!panel, `${c.name}: no panel for ${key}`);
      // Inside the panel with a visible margin on every side, not flush.
      const M = 16;
      if (panel) set.forEach((b) => check(b.x - panel.x >= M && b.y - panel.y >= M &&
        panel.x + panel.width - (b.x + b.width) >= M && panel.y + panel.height - (b.y + b.height) >= M,
        `${c.name}: ${b.name} is not inset ${M}dp inside its panel`));
    }
  }
  console.log('  side by side: sets are single rows, in level order, inside their panels, nothing overlaps');

  // --- repeated runs on one page never land on top of each other ---------------
  {
    const r = load();
    const runs = [
      { screens: ['notes-list', 'habits-today'], fidelities: ['low'] },
      { screens: ['notes-list'], mode: 'both' },
      { fidelities: ['low', 'medium', 'high'], layout: 'side', screens: ['calculator-basic', 'life-setup'] },
    ];
    const boxes = [];
    for (const run of runs) {
      const before = new Set(r.figma.currentPage.children.map((n) => n.id));
      await r.sandbox.generate(Object.assign({ seed: '#2196F3', mode: 'light' }, run));
      const added = r.figma.currentPage.children.filter((n) => !before.has(n.id));
      const x0 = Math.min(...added.map((n) => n.x)), x1 = Math.max(...added.map((n) => n.x + n.width));
      boxes.push([x0, x1]);
    }
    for (let i = 1; i < boxes.length; i++) {
      check(boxes[i][0] >= boxes[i - 1][1] + 100, `run ${i + 1} starts at x=${boxes[i][0]}, overlapping run ${i} which ends at ${boxes[i - 1][1]}`);
    }
    const all = boardsOf(r.figma);
    let clash = 0;
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) if (overlaps(all[i], all[j])) clash++;
    check(clash === 0, `${clash} board pairs overlap after three runs on one page`);
    console.log('  repeat runs: each new run is placed clear of the previous ones');
  }

  // --- labels never collide with boards or with Figma's frame names --------------
  // Figma writes each top-level frame's name in a band just above it, at a fixed
  // on-screen size. At 10% zoom that band is about 160 canvas px tall. None of
  // our labels may sit in it, or on a board.
  {
    const BAND = 160;
    const runs = [
      { name: 'stacked, three levels', fidelities: ['low', 'medium', 'high'] },
      { name: 'stacked, high only, both themes', mode: 'both' },
      { name: 'side by side, three levels', fidelities: ['low', 'medium', 'high'], layout: 'side' },
      { name: 'side by side, low + high both', fidelities: ['low', 'high'], layout: 'side', mode: 'both' },
      { name: 'single level, medium', fidelities: ['medium'] },
    ];
    for (const run of runs) {
      const r = load();
      await r.sandbox.generate(Object.assign({ seed: '#2196F3', mode: 'light' }, run));
      const page = r.figma.currentPage.children;
      const boards = page.filter((n) => n.type === 'FRAME');
      const labels = page.filter((n) => n.type === 'TEXT');
      const bands = boards.map((b) => ({ x: b.x, y: b.y - BAND, width: b.width, height: BAND, name: b.name }));
      let hits = 0;
      for (const l of labels) {
        for (const b of boards) if (overlaps(l, b)) { hits++; if (hits < 4) check(false, `${run.name}: label "${l.characters}" sits on board ${b.name}`); }
        for (const band of bands) if (overlaps(l, band)) { hits++; if (hits < 4) check(false, `${run.name}: label "${l.characters}" sits in the name band of ${band.name}`); }
      }
      // Labels must not overlap each other.
      for (let i = 0; i < labels.length; i++) for (let j = i + 1; j < labels.length; j++) {
        if (overlaps(labels[i], labels[j])) { hits++; if (hits < 4) check(false, `${run.name}: labels "${labels[i].characters}" and "${labels[j].characters}" overlap`); }
      }
      // Boards must not sit in each other's name band either.
      for (const band of bands) for (const b of boards) {
        if (b.name !== band.name && overlaps(b, band)) { hits++; if (hits < 4) check(false, `${run.name}: ${b.name} covers the name of ${band.name}`); }
      }
      check(hits === 0, `${run.name}: ${hits} label/name collisions`);
      check(boards.every((b) => b.width === 1440 && b.height === 900), `${run.name}: not every board is 1440x900`);
    }
    console.log('  labels: nothing overlaps a board or the name Figma draws above it (to 10% zoom)');
  }

  // --- a run that fails part-way cleans up after itself -----------------------
  {
    const r = load();
    await r.sandbox.generate({ seed: '#2196F3', screens: ['notes-list'] });
    const keep = r.figma.currentPage.children.length;
    const victim = r.sandbox.SCREENS.find((s) => s.id === 'calendar-month');
    const original = victim.build;
    victim.build = function () { original.apply(this, arguments); throw new Error('simulated failure'); };
    r.figma.ui.onmessage({ type: 'generate', seed: '#2196F3', screens: ['habits-today', 'calendar-month'], fidelities: ['low', 'high'], layout: 'side' });
    await new Promise((res) => setTimeout(res, 50));
    victim.build = original;
    const err = r.sent.find((m) => m.type === 'error');
    check(!!err && /simulated failure/.test(err.message), 'a failed run was not reported to the panel');
    check(r.figma.currentPage.children.length === keep,
      `a failed run left ${r.figma.currentPage.children.length - keep} node(s) on the page`);
    console.log('  failure: a run that throws part-way leaves the page as it found it');
  }

  console.log(`\n  ${checks} checks, ${failures} failed`);
  if (failures) { console.log('  FAILED'); process.exitCode = 1; } else console.log('  All selection checks passed');
})().catch((e) => { console.error(e.stack); process.exitCode = 1; });
