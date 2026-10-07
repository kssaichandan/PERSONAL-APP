'use strict';
/* ===========================================================================
 * Headless verification for code.js.
 *
 * Runs every template at every device size (and across the option matrix)
 * against the mock in figma-mock.js, then checks structural invariants:
 *
 *   - nothing throws, and no Figma API rule is violated
 *   - the root frame is exactly the requested device size
 *   - no auto-layout frame overflows its own box
 *   - no child spills past its parent on the counter axis
 *   - no zero/negative sized nodes, no empty text nodes
 *   - pinned overlays (FAB, dialog, sheet) stay inside the screen
 *
 * It also writes SVG previews to test/out/ so the result can be looked at.
 *
 * Run: node test/run.js  [--svg]
 * =========================================================================== */

var fs = require('fs');
var path = require('path');
var vm = require('vm');
var mock = require('./figma-mock');

var ROOT = path.join(__dirname, '..');
var OUT = path.join(__dirname, 'out');
var WANT_SVG = process.argv.indexOf('--svg') !== -1;

var DEVICES = [
  { label: '393x852', w: 393, h: 852 },
  { label: '360x800', w: 360, h: 800 },
  { label: '375x667', w: 375, h: 667 },
  { label: '393x873', w: 393, h: 873 },
  { label: '834x1112', w: 834, h: 1112 },
  { label: '320x640', w: 320, h: 640 }  // deliberately smaller than any preset
];

var OPTION_SETS = [
  { label: 'default', opts: {} },
  { label: 'greek', opts: { greek: true } },
  { label: 'app-radii', opts: { roundness: 'app' } },
  { label: 'no-chrome', opts: { statusBar: false, nav: false } },
  { label: 'annotated', opts: { annotate: true } }
];

var failures = [];
var checks = 0;

function fail(scope, message) {
  failures.push(scope + ': ' + message);
}
function ok() { checks++; }

/* ---------------------------------------------------------- load the plugin */

function loadPlugin() {
  var figma = mock.makeFigma();
  var sandbox = { figma: figma, __html__: '<html></html>', console: console };
  vm.createContext(sandbox);
  var src = fs.readFileSync(path.join(ROOT, 'code.js'), 'utf8');
  vm.runInContext(src, sandbox, { filename: 'code.js' });
  if (!sandbox.__LOFI__) throw new Error('code.js did not expose __LOFI__');
  return { figma: figma, api: sandbox.__LOFI__ };
}

/* -------------------------------------------------- mock self-verification */

// A green run only means something if the mock actually enforces the rules it
// claims to. These cases must FAIL.
function verifyMockIsStrict() {
  var scope = 'mock/strictness';
  var figma = mock.makeFigma();

  var threw = false;
  try {
    var t = figma.createText();
    t.fontName = { family: 'NotAFont', style: 'Regular' };
  } catch (e) { threw = true; }
  if (!threw) fail(scope, 'setting an unloaded fontName should throw'); else ok();

  threw = false;
  try {
    var f = figma.createFrame();
    f.resize(0, 10);
  } catch (e) { threw = true; }
  if (!threw) fail(scope, 'resize(0, ...) should throw'); else ok();

  threw = false;
  try {
    var parent = figma.createFrame();      // layoutMode stays NONE
    var child = figma.createFrame();
    parent.appendChild(child);
    child.layoutSizingHorizontal = 'FILL';
  } catch (e) { threw = true; }
  if (!threw) fail(scope, 'FILL without an auto-layout parent should throw'); else ok();

  threw = false;
  try {
    figma.createNodeFromSvg('<div>nope</div>');
  } catch (e) { threw = true; }
  if (!threw) fail(scope, 'createNodeFromSvg with non-svg should throw'); else ok();

  // Figma rejects enum values outside its list ("Invalid enum value"). The
  // original crash users hit was counterAxisAlignItems = 'STRETCH'.
  [['counterAxisAlignItems', 'STRETCH'], ['primaryAxisAlignItems', 'STRETCH'], ['layoutMode', 'ROW'],
   ['strokeAlign', 'MIDDLE'], ['primaryAxisSizingMode', 'HUG']].forEach(function (pair) {
    var threwEnum = false;
    try { figma.createFrame()[pair[0]] = pair[1]; } catch (e) { threwEnum = /Invalid enum value/.test(e.message); }
    if (!threwEnum) fail(scope, pair[0] + " = '" + pair[1] + "' should be rejected like Figma does"); else ok();
  });

  // And the layout solver must actually detect an overflow.
  var over = figma.createFrame();
  over.resize(100, 50);
  over.layoutMode = 'VERTICAL';
  over.primaryAxisSizingMode = 'FIXED';
  over.counterAxisSizingMode = 'FIXED';
  over.itemSpacing = 0;
  for (var i = 0; i < 4; i++) {
    var c = figma.createFrame();
    c.resize(100, 20);
    over.appendChild(c);
  }
  var problems = inspect(over, 'synthetic');
  var found = problems.some(function (p) { return /overflow/.test(p); });
  if (!found) fail(scope, 'solver failed to flag a 80dp stack inside a 50dp frame'); else ok();
}

/* ------------------------------------------------------------- inspection */

function pathOf(node) {
  var parts = [];
  var n = node;
  while (n && n.type !== 'PAGE') {
    parts.unshift(n.name);
    n = n.parent;
  }
  return parts.join(' / ');
}

// Walks a generated tree and returns a list of structural problems.
function inspect(root, label) {
  var problems = [];
  root._solve();
  var TOL = 0.75; // sub-pixel rounding in the solver

  (function walk(node, depth) {
    if (depth > 40) { problems.push('tree deeper than 40 levels at ' + pathOf(node)); return; }

    if (!(node._w > 0.02) || !(node._h > 0.02)) {
      problems.push('collapsed node (' + node._w.toFixed(2) + 'x' + node._h.toFixed(2) + ') at ' + pathOf(node));
    }
    if (node.type === 'TEXT' && node.characters.length === 0) {
      problems.push('empty text node at ' + pathOf(node));
    }

    var auto = node.layoutMode && node.layoutMode !== 'NONE';
    if (auto && node._contentPrimary !== undefined) {
      var over = node._contentPrimary - node._primaryInner;
      if (over > TOL) {
        problems.push('overflow ' + over.toFixed(1) + 'dp on the ' +
          (node._primaryAxis === 'h' ? 'horizontal' : 'vertical') + ' axis of ' + pathOf(node));
      }
      var counter = node._primaryAxis === 'h' ? 'v' : 'h';
      for (var i = 0; i < node.children.length; i++) {
        var c = node.children[i];
        if (c.layoutPositioning === 'ABSOLUTE') continue;
        var size = counter === 'h' ? c._w : c._h;
        if (size - node._counterInner > TOL) {
          problems.push('child wider than its parent by ' + (size - node._counterInner).toFixed(1) +
            'dp: ' + pathOf(c));
        }
      }
    }

    // Absolutely-positioned overlays must land inside the screen.
    for (var j = 0; j < (node.children || []).length; j++) {
      var k = node.children[j];
      if (k.layoutPositioning === 'ABSOLUTE') {
        if (k._x < -TOL || k._y < -TOL ||
            k._x + k._w - node._w > TOL || k._y + k._h - node._h > TOL) {
          problems.push('pinned node outside its frame: ' + pathOf(k) +
            ' at (' + k._x.toFixed(0) + ',' + k._y.toFixed(0) + ') size ' +
            k._w.toFixed(0) + 'x' + k._h.toFixed(0) + ' in ' + node._w + 'x' + node._h);
        }
      }
      walk(k, depth + 1);
    }
  })(root, 0);

  return problems;
}

function countNodes(root) {
  var n = 0;
  (function walk(x) {
    n++;
    for (var i = 0; i < (x.children || []).length; i++) walk(x.children[i]);
  })(root);
  return n;
}

/* ------------------------------------------------------------------- run */

function main() {
  verifyMockIsStrict();

  var loaded = loadPlugin();
  var figma = loaded.figma;
  var api = loaded.api;

  return api.ensureFonts().then(function (font) {
    if (font.family !== 'Inter') fail('fonts', 'expected Inter to be chosen first, got ' + font.family);
    else ok();

    var index = api.templateIndex();
    if (index.length < 20) fail('templates', 'only ' + index.length + ' templates registered');
    else ok();

    var appIds = index.filter(function (t) { return t.group === 'This app'; }).map(function (t) { return t.id; });
    var six = ['appNotes', 'appHabits', 'appCalendar', 'appCalc', 'appLife', 'appSettings'];
    six.forEach(function (id) {
      if (appIds.indexOf(id) === -1) fail('templates', 'missing app preset ' + id);
      else ok();
    });

    var totals = { builds: 0, nodes: 0 };

    // Every template at every device, default options.
    DEVICES.forEach(function (d) {
      index.forEach(function (t) {
        figma.currentPage.children.length = 0;
        var scope = t.id + '@' + d.label;
        var made;
        try {
          made = api.generate([t.id], { w: d.w, h: d.h }, {});
        } catch (e) {
          fail(scope, 'threw ' + (e && e.message ? e.message : e));
          return;
        }
        if (!made || !made.length) { fail(scope, 'produced nothing'); return; }
        var frame = made[0];
        totals.builds++;
        totals.nodes += countNodes(frame);

        if (Math.abs(frame.width - d.w) > 0.01 || Math.abs(frame.height - d.h) > 0.01) {
          fail(scope, 'frame is ' + frame.width + 'x' + frame.height + ', expected ' + d.w + 'x' + d.h);
        } else ok();
        if (!frame.clipsContent) fail(scope, 'root frame does not clip'); else ok();

        inspect(frame, scope).forEach(function (p) { fail(scope, p); });
        ok();
      });
    });

    // Option matrix on one device.
    OPTION_SETS.forEach(function (set) {
      index.forEach(function (t) {
        figma.currentPage.children.length = 0;
        var scope = t.id + '@' + set.label;
        var made;
        try {
          made = api.generate([t.id], { w: 393, h: 852 }, set.opts);
        } catch (e) {
          fail(scope, 'threw ' + (e && e.message ? e.message : e));
          return;
        }
        totals.builds++;
        inspect(made[0], scope).forEach(function (p) { fail(scope, p); });
        if (set.label === 'annotated' && t.notes && t.notes.length && made.length < 2) {
          fail(scope, 'annotations requested but no notes panel produced');
        }
        ok();
      });
    });

    // Batch placement: six screens must not overlap.
    figma.currentPage.children.length = 0;
    var batch = api.generate(six, { w: 393, h: 852 }, {});
    if (batch.length !== 6) fail('batch', 'expected 6 frames, got ' + batch.length);
    else {
      var overlap = false;
      for (var a = 0; a < batch.length; a++) {
        for (var b = a + 1; b < batch.length; b++) {
          var A = batch[a], B = batch[b];
          if (A.x < B.x + B.width && B.x < A.x + A.width && A.y < B.y + B.height && B.y < A.y + A.height) overlap = true;
        }
      }
      if (overlap) fail('batch', 'generated frames overlap each other'); else ok();
    }

    // A second run must land clear of the first.
    var second = api.generate(six, { w: 393, h: 852 }, {});
    var firstRight = Math.max.apply(null, batch.map(function (f) { return f.x + f.width; }));
    var secondLeft = Math.min.apply(null, second.map(function (f) { return f.x; }));
    if (secondLeft < firstRight) fail('batch', 'a second run overlaps the first');
    else ok();

    // The component kit.
    figma.currentPage.children.length = 0;
    var kit;
    try {
      kit = api.buildKit(720);
      figma.currentPage.appendChild(kit);
      inspect(kit, 'kit').forEach(function (p) { fail('kit', p); });
      ok();
    } catch (e) {
      fail('kit', 'threw ' + (e && e.message ? e.message : e));
    }

    // The UI message path, end to end.
    figma.currentPage.children.length = 0;
    return Promise.resolve(figma.ui.onmessage({ type: 'ready' })).then(function () {
      var idx = figma._toUI.filter(function (m) { return m.type === 'index'; });
      if (!idx.length) fail('wiring', 'no template index sent to the UI'); else ok();
      return figma.ui.onmessage({ type: 'generate', ids: ['appCalc'], device: { w: 393, h: 852 }, options: {} });
    }).then(function () {
      var done = figma._toUI.filter(function (m) { return m.type === 'done'; });
      if (!done.length) fail('wiring', 'generate did not report done: ' + JSON.stringify(figma._toUI));
      else ok();
      if (figma.currentPage.selection.length !== 1) fail('wiring', 'selection not set after generate'); else ok();
      return figma.ui.onmessage({ type: 'generate', ids: [], device: { w: 393, h: 852 }, options: {} });
    }).then(function () {
      var errs = figma._toUI.filter(function (m) { return m.type === 'error'; });
      if (!errs.length) fail('wiring', 'empty selection should report an error'); else ok();

      // A run that fails part-way must leave the page exactly as it found it.
      figma.currentPage.children.length = 0;
      api.generate(['appNotes'], { w: 393, h: 852 }, {});
      var keep = figma.currentPage.children.length;
      var original = api.TEMPLATES.appCalendar.build;
      api.TEMPLATES.appCalendar.build = function (d) {
        original(d);                       // half a run's worth of nodes...
        throw new Error('simulated failure');
      };
      figma._toUI.length = 0;
      return Promise.resolve(figma.ui.onmessage({ type: 'generate', ids: ['appHabits', 'appCalendar'], device: { w: 393, h: 852 }, options: {} }))
        .then(function () {
          api.TEMPLATES.appCalendar.build = original;
          var errs = figma._toUI.filter(function (m) { return m.type === 'error'; });
          if (!errs.length || !/simulated failure/.test(errs[0].message)) fail('rollback', 'the failure was not reported to the panel'); else ok();
          if (figma.currentPage.children.length !== keep) {
            fail('rollback', 'a failed run left ' + (figma.currentPage.children.length - keep) + ' node(s) on the page');
          } else ok();
        });
    }).then(function () {
      if (WANT_SVG) writePreviews(api, figma);
      report(totals);
    });
  });
}

/* --------------------------------------------------------------- previews */

function writePreviews(api, figma) {
  if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });
  var wanted = [
    ['appNotes', {}], ['appHabits', {}], ['appCalendar', {}], ['appCalc', {}],
    ['appCalcSci', {}], ['appLife', {}], ['appSettings', {}], ['appNotesEmpty', {}],
    ['appLifeEmpty', {}],
    ['login', {}], ['list', {}], ['detail', {}], ['form', {}], ['feed', {}],
    ['home', {}], ['profile', {}], ['chat', {}], ['checkout', {}],
    ['calendarGeneric', {}], ['searchResults', {}], ['emptyGeneric', {}],
    ['loading', {}], ['dialogDemo', {}], ['sheetDemo', {}],
    ['onboarding', {}], ['signup', {}], ['settingsGeneric', {}],
    ['appNotes', { greek: true }], ['appSettings', { roundness: 'app' }]
  ];
  wanted.forEach(function (w) {
    figma.currentPage.children.length = 0;
    var made = api.generate([w[0]], { w: 393, h: 852 }, w[1]);
    var suffix = w[1].greek ? '-greek' : (w[1].roundness === 'app' ? '-approundness' : '');
    fs.writeFileSync(path.join(OUT, w[0] + suffix + '.svg'), mock.renderSVG(made[0]));
  });
  figma.currentPage.children.length = 0;
  var kit = api.buildKit(720);
  figma.currentPage.appendChild(kit);
  fs.writeFileSync(path.join(OUT, 'kit.svg'), mock.renderSVG(kit));
  console.log('Wrote ' + (wanted.length + 1) + ' SVG previews to test/out/');
}

/* ----------------------------------------------------------------- report */

function report(totals) {
  console.log('');
  console.log('builds: ' + totals.builds + '   nodes in the device sweep: ' + totals.nodes + '   assertions: ' + checks);
  if (!failures.length) {
    console.log('PASS — no structural problems found.');
    return;
  }
  console.log('FAIL — ' + failures.length + ' problem(s):');
  var seen = {};
  failures.forEach(function (f) {
    if (seen[f]) return;
    seen[f] = 1;
    console.log('  • ' + f);
  });
  process.exitCode = 1;
}

main().catch(function (e) {
  console.error('harness crashed: ' + (e && e.stack ? e.stack : e));
  process.exitCode = 1;
});
