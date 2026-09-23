// =============================================================================
// Wireframe vocabulary
// -----------------------------------------------------------------------------
// The conventional lo-fi alphabet: grey bars stand in for running copy, a
// crossed box for imagery, a circle for an avatar. Real words are used only
// where the word IS the decision — navigation, buttons, column headers — so a
// reviewer argues about structure rather than about copy.
// =============================================================================

// A run of body copy. Never real sentences: the last line is short so the block
// reads as a paragraph rather than a table.
function CopyLines(width, count, o) {
  o = o || {};
  var lines = [];
  for (var i = 0; i < count; i++) {
    var last = i === count - 1;
    lines.push(Rect({
      name: 'copy-line',
      w: last ? Math.round(width * (o.lastRatio || 0.62)) : width,
      h: o.h || 8,
      radius: 3,
      fill: o.color || GREY_200,
    }));
  }
  return Frame({
    name: o.name || 'Copy', layout: 'V', gap: o.gap || 7, w: width,
    children: lines,
  });
}

// A single bar standing in for one line of text — a title, a value, a label.
function Bar(w, h, o) {
  o = o || {};
  return Rect({
    name: o.name || 'bar', w: w, h: h === undefined ? 10 : h,
    radius: o.radius === undefined ? 3 : o.radius,
    fill: o.fill || GREY_300,
  });
}

// Media placeholder: the crossed rectangle every wireframe reader knows.
function ImageBox(w, h, o) {
  o = o || {};
  var box = Frame({
    name: o.name || 'Image placeholder', w: w, h: h, radius: o.radius === undefined ? R.card : o.radius,
    fill: GREY_100, stroke: GREY_300, clip: true,
  });
  var d = Math.sqrt(w * w + h * h);
  var a = Line({ len: d, color: GREY_300 });
  var b = Line({ len: d, color: GREY_300 });
  box.appendChild(a);
  box.appendChild(b);
  a.x = 0; a.y = 0; a.rotation = -Math.atan2(h, w) * 180 / Math.PI;
  b.x = 0; b.y = h; b.rotation = Math.atan2(h, w) * 180 / Math.PI;
  return box;
}

// Icon slot. Lo-fi does not name the icon — the square reserves the space and
// the decision is deferred.
function IconBox(size, o) {
  o = o || {};
  return Rect({
    name: 'icon', w: size, h: size, radius: 4,
    fill: o.fill || GREY_200, stroke: o.stroke, strokeWeight: 1,
  });
}

function Avatar(size) {
  return Circle({ name: 'avatar', size: size, fill: GREY_200, stroke: GREY_300 });
}

// Buttons carry their label: which action sits where is exactly what a lo-fi
// review is for.
function Button(label, o) {
  o = o || {};
  var primary = !!o.primary;
  var children = [];
  if (o.icon) children.push(IconBox(14, { fill: primary ? WHITE : GREY_300 }));
  children.push(Text(label, {
    style: 'small', size: o.size || 12, weight: 600,
    color: primary ? WHITE : GREY_700,
  }));
  return Frame({
    name: 'Button/' + label, h: o.h || 36, radius: o.radius === undefined ? R.control : o.radius,
    layout: 'H', gap: 6, px: o.px || 14, justify: 'CENTER', align: 'CENTER', w: o.w,
    fill: primary ? INK : (o.ghost ? undefined : WHITE),
    stroke: primary ? undefined : GREY_300,
    children: children,
  });
}

// A text input. The label sits inside because lo-fi is not deciding label
// placement yet — it is deciding that a field belongs here.
function Field(w, placeholder, o) {
  o = o || {};
  return Frame({
    name: 'Field', w: w, h: o.h || 36, radius: R.control, layout: 'H', gap: 8,
    px: 12, align: 'CENTER', fill: WHITE, stroke: GREY_300,
    children: [
      o.icon === false ? null : IconBox(14),
      Text(placeholder, { style: 'body', size: 12, color: GREY_400 }),
    ].filter(Boolean),
  });
}

function Chip(label, o) {
  o = o || {};
  return Frame({
    name: 'Chip/' + label, h: 28, radius: R.pill, layout: 'H', gap: 6, px: 12,
    align: 'CENTER', justify: 'CENTER',
    fill: o.active ? GREY_200 : WHITE, stroke: GREY_300,
    children: [Text(label, {
      style: 'small', weight: o.active ? 600 : 500,
      color: o.active ? INK : GREY_500,
    })],
  });
}

// Toggle, drawn as a track and knob so its state is unambiguous in greyscale.
function Toggle(on) {
  return Frame({
    name: 'Toggle', w: 38, h: 22, radius: R.pill, layout: 'H', align: 'CENTER',
    pl: on ? 18 : 3, pr: on ? 3 : 18,
    fill: on ? INK : GREY_200, stroke: on ? undefined : GREY_300,
    children: [Circle({ size: 16, fill: WHITE })],
  });
}

// Segmented control — used wherever the app has view tabs.
function Segments(labels, activeIndex, o) {
  o = o || {};
  return Frame({
    name: 'Segments', h: o.h || 32, radius: R.control, layout: 'H', padding: 3,
    fill: GREY_100, stroke: GREY_300,
    children: labels.map(function (label, i) {
      var on = i === activeIndex;
      return Frame({
        name: 'Seg/' + label, h: (o.h || 32) - 6, radius: 4, layout: 'H', px: 12,
        justify: 'CENTER', align: 'CENTER',
        fill: on ? WHITE : undefined, stroke: on ? GREY_300 : undefined,
        children: [Text(label, { style: 'small', weight: on ? 600 : 500, color: on ? INK : GREY_500 })],
      });
    }),
  });
}

// A panel — the generic content container everything sits inside.
function Panel(o) {
  return Frame({
    name: o.name || 'Panel', w: o.w, h: o.h, layout: o.layout || 'V', gap: o.gap || 0,
    padding: o.padding !== undefined ? o.padding : 16,
    pl: o.pl, pr: o.pr, pt: o.pt, pb: o.pb, px: o.px, py: o.py,
    justify: o.justify, align: o.align,
    radius: o.radius === undefined ? R.card : o.radius,
    fill: o.fill || WHITE, stroke: o.stroke === null ? undefined : (o.stroke || GREY_300),
    dashed: o.dashed, children: o.children, clip: o.clip,
  });
}

// A panel header: a real title plus an optional trailing control.
function PanelHead(title, width, trailing) {
  return Frame({
    name: 'PanelHead', w: width, layout: 'H', align: 'CENTER', gap: 12,
    children: [
      Text(title, { style: 'section' }),
      Spacer(),
    ].concat(trailing || []),
  });
}

// --- annotations -------------------------------------------------------------
// Numbered callouts, so the wireframe can be talked through in a review without
// everyone pointing at their own screen.

function CalloutDot(n) {
  return Frame({
    name: 'Callout ' + n, w: 22, h: 22, radius: R.pill, layout: 'H',
    justify: 'CENTER', align: 'CENTER', fill: ANNOT,
    children: [Text(String(n), { size: 11, weight: 700, color: WHITE, line: 14 })],
  });
}

function AnnotationList(items, width) {
  return Frame({
    name: 'Annotations', w: width, layout: 'V', gap: 10,
    children: items.map(function (item, i) {
      return Frame({
        name: 'Note ' + (i + 1), w: width, layout: 'H', gap: 10, align: 'MIN',
        children: [
          CalloutDot(i + 1),
          Text(item, { style: 'body', size: 12, color: GREY_700, w: width - 32 }),
        ],
      });
    }),
  });
}
