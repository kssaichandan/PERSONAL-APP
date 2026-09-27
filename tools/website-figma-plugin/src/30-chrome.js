// =============================================================================
// Shared web chrome
// -----------------------------------------------------------------------------
// The six mobile tabs become a persistent left rail — the standard translation
// of bottom navigation to a desktop viewport, where horizontal space is cheap
// and vertical space is not.
// =============================================================================

var VW = VIEWPORTS.Desktop;   // set per run by buildAll()
var SHOW_ANNOTATIONS = true;
var BUILT = [];

function contentWidth() { return VW.w - SIDEBAR_W; }

// A neutral browser frame, so a reviewer reads these as web pages rather than
// as app screens that happen to be wide.
function BrowserBar(path) {
  return Frame({
    name: 'Browser chrome', w: VW.w, h: BROWSER_H, layout: 'H', gap: 8, px: 14,
    align: 'CENTER', fill: GREY_100, strokeBottom: GREY_300,
    children: [
      Circle({ size: 10, fill: GREY_300 }),
      Circle({ size: 10, fill: GREY_300 }),
      Circle({ size: 10, fill: GREY_300 }),
      Gap(8, true),
      GROW(Frame({
        name: 'URL bar', h: 26, radius: R.pill, layout: 'H', gap: 8, px: 12, align: 'CENTER',
        fill: WHITE, stroke: GREY_300,
        children: [
          IconBox(11),
          Text('personalapp.example' + path, { size: 11, color: GREY_500, line: 14 }),
        ],
      })),
      Gap(8, true),
      IconBox(14),
    ],
  });
}

function Sidebar(activeKey) {
  var items = NAV.map(function (item) {
    var on = item.key === activeKey;
    return Frame({
      name: 'Nav/' + item.label, w: SIDEBAR_W - 24, h: 40, radius: R.control,
      layout: 'H', gap: 12, px: 12, align: 'CENTER',
      fill: on ? GREY_200 : undefined,
      children: [
        IconBox(18, { fill: on ? GREY_500 : GREY_300 }),
        Text(item.label, { style: 'body', weight: on ? 600 : 400, color: on ? INK : GREY_700 }),
      ],
    });
  });

  return Frame({
    name: 'Sidebar', w: SIDEBAR_W, h: VW.h - BROWSER_H, layout: 'V', gap: 4,
    px: 12, pt: 20, pb: 16, fill: GREY_50, strokeLeft: GREY_300,
    children: [
      // Wordmark slot — a box, because the logo is not this artefact's decision.
      Frame({
        name: 'Wordmark', w: SIDEBAR_W - 24, h: 40, layout: 'H', gap: 10, px: 12, align: 'CENTER',
        children: [
          Rect({ name: 'logo', w: 22, h: 22, radius: 5, fill: INK }),
          Bar(84, 12, { fill: GREY_300 }),
        ],
      }),
      Gap(16),
      Text('WORKSPACE', { style: 'small', size: 10, weight: 600, tracking: 1, color: GREY_400 }),
      Gap(4),
    ].concat(items).concat([
      Spacer(),
      Frame({ name: 'Divider', w: SIDEBAR_W - 24, h: 1, fill: GREY_300 }),
      Gap(12),
      // Account block, pinned to the bottom as web convention expects.
      Frame({
        name: 'Account', w: SIDEBAR_W - 24, h: 44, layout: 'H', gap: 10, px: 8, align: 'CENTER',
        children: [
          Avatar(28),
          Frame({
            name: 'Identity', layout: 'V', gap: 5,
            children: [Bar(72, 9, { fill: GREY_300 }), Bar(50, 7, { fill: GREY_200 })],
          }),
          Spacer(),
          IconBox(14),
        ],
      }),
    ]),
  });
}

function TopBar(title, opts) {
  opts = opts || {};
  var trailing = opts.trailing || [];
  return Frame({
    name: 'Top bar', w: contentWidth(), h: TOPBAR_H, layout: 'H', gap: 16, px: 28,
    align: 'CENTER', fill: WHITE, strokeBottom: GREY_300,
    children: [
      Frame({
        name: 'Heading', layout: 'V', gap: 3,
        children: [
          Text(title, { style: 'title' }),
          opts.subtitle ? Text(opts.subtitle, { style: 'small', color: GREY_400 }) : null,
        ].filter(Boolean),
      }),
      Spacer(),
      opts.search === false ? null : Field(260, 'Search…'),
      IconBox(20, { fill: GREY_200 }),
    ].filter(Boolean).concat(trailing),
  });
}

// One page = browser bar, then sidebar beside the content column.
function Page(o) {
  var body = Frame({
    name: 'Content', w: contentWidth(), h: VW.h - BROWSER_H - TOPBAR_H,
    layout: 'V', gap: o.gap === undefined ? 20 : o.gap,
    px: o.px === undefined ? 28 : o.px,
    pt: o.pt === undefined ? 24 : o.pt, pb: 24,
    fill: GREY_50, clip: true, children: o.children,
  });

  var column = Frame({
    name: 'Column', w: contentWidth(), h: VW.h - BROWSER_H, layout: 'V',
    children: [TopBar(o.title, o.top || {}), body],
  });

  var page = Frame({
    name: o.name, w: VW.w, h: VW.h, layout: 'V', fill: WHITE, clip: true,
    children: [
      BrowserBar(o.path),
      Frame({
        name: 'Shell', w: VW.w, h: VW.h - BROWSER_H, layout: 'H',
        children: [Sidebar(o.active), column],
      }),
    ],
  });

  BUILT.push({ frame: page, name: o.name, notes: o.notes || [] });
  return page;
}
