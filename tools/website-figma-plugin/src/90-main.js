// =============================================================================
// Legend, layout and entry point
// =============================================================================

// A key for the wireframe vocabulary, so a reviewer who has not seen lo-fi
// before is not guessing what a grey bar means.
function buildLegend() {
  var w = 520;
  function row(sample, label, meaning) {
    return Frame({
      name: 'Key/' + label, w: w - 40, layout: 'H', gap: 16, align: 'CENTER', py: 10,
      strokeBottom: GREY_200,
      children: [
        Frame({ name: 'Sample', w: 130, layout: 'H', align: 'CENTER', children: [sample] }),
        Frame({
          name: 'Meaning', layout: 'V', gap: 4,
          children: [
            Text(label, { style: 'body', weight: 600 }),
            Text(meaning, { style: 'small', color: GREY_500, w: w - 210 }),
          ],
        }),
      ],
    });
  }

  var legend = Frame({
    name: '0. Legend', w: w, layout: 'V', gap: 0, padding: 20, radius: R.card,
    fill: WHITE, stroke: GREY_300,
    children: [
      Text('Wireframe key', { style: 'title' }),
      Gap(6),
      Text('Low fidelity on purpose. Greyscale only, no real copy, no icon set — ' +
           'so review stays on structure, hierarchy and flow.',
           { style: 'body', color: GREY_500, w: w - 40 }),
      Gap(16),
      row(CopyLines(120, 3, { h: 7, gap: 6 }), 'Copy block', 'Running text. Length is indicative, wording is not decided.'),
      row(Bar(110, 14, { fill: GREY_300 }), 'Label bar', 'A single line: a title, a value, a field label.'),
      row(ImageBox(90, 54), 'Media', 'Image, chart or avatar area. Crossed box is a placeholder.'),
      row(IconBox(24), 'Icon slot', 'Space reserved for an icon; the glyph is a later decision.'),
      row(Button('Action', { primary: true }), 'Primary action', 'One per region. Filled to carry the most weight.'),
      row(Button('Action'), 'Secondary action', 'Outlined. Everything that is not the primary path.'),
      row(Field(130, 'Input'), 'Input', 'Editable field. Placeholder shows intent, not final wording.'),
      row(Toggle(true), 'Toggle', 'Binary setting. Filled track means on.'),
      row(Segments(['A', 'B'], 0), 'Segmented control', 'Mutually exclusive views of the same content.'),
      row(CalloutDot(1), 'Callout', 'Numbered note. Matches the annotation list beside each screen.'),
    ],
  });
  return legend;
}

var GAP_X = 120;
var GAP_Y = 160;
var ANNOT_W = 320;

function layoutBoards(schemeLabel) {
  var title = Text('Personal App — website wireframes', { size: 46, weight: 700, color: INK });
  title.name = 'Heading';
  title.x = 0;
  title.y = 0;

  var subtitle = Text(schemeLabel, { size: 18, weight: 400, color: GREY_500 });
  subtitle.name = 'Subheading';
  subtitle.x = 0;
  subtitle.y = 62;

  var y = 140;

  var legend = buildLegend();
  legend.x = 0;
  legend.y = y;
  y += legend.height + GAP_Y;

  BUILT.forEach(function (entry) {
    entry.frame.x = 0;
    entry.frame.y = y;

    var label = Text(entry.name, { size: 22, weight: 700, color: INK });
    label.name = 'Label / ' + entry.name;
    label.x = 0;
    label.y = y - 40;

    if (SHOW_ANNOTATIONS && entry.notes.length) {
      var list = AnnotationList(entry.notes, ANNOT_W);
      list.name = 'Annotations / ' + entry.name;
      list.x = entry.frame.width + GAP_X;
      list.y = y;

      var heading = Text('Notes', { size: 14, weight: 700, color: GREY_700 });
      heading.name = 'Annotations heading';
      heading.x = entry.frame.width + GAP_X;
      heading.y = y - 28;
    }

    y += entry.frame.height + GAP_Y;
  });

  return y;
}

function generate(msg) {
  var viewportName = msg.viewport || 'Desktop';
  VW = VIEWPORTS[viewportName] || VIEWPORTS.Desktop;
  SHOW_ANNOTATIONS = msg.annotations !== false;

  var builders = {
    Notes: screenNotes,
    Habits: screenHabits,
    Calendar: screenCalendar,
    Calculator: screenCalculator,
    Life: screenLife,
    Settings: screenSettings,
  };
  var order = ['Notes', 'Habits', 'Calendar', 'Calculator', 'Life', 'Settings'];
  var wanted = (msg.screens && msg.screens.length) ? msg.screens : order;

  return resolveFonts().then(function () {
    BUILT = [];
    figma.currentPage.name = 'Website wireframes — ' + viewportName;

    order.forEach(function (key) {
      if (wanted.indexOf(key) === -1) return;
      builders[key]();
    });

    layoutBoards(viewportName + ' · ' + VW.w + ' × ' + VW.h + ' · low fidelity');

    var frames = figma.currentPage.children.filter(function (n) { return n.type === 'FRAME'; });
    if (frames.length) figma.viewport.scrollAndZoomIntoView(frames);

    return BUILT.length;
  });
}

figma.showUI(__html__, { width: 340, height: 520, themeColors: true });

figma.ui.onmessage = function (msg) {
  if (msg.type === 'cancel') { figma.closePlugin(); return; }
  if (msg.type !== 'generate') return;

  generate(msg).then(function (count) {
    figma.ui.postMessage({ type: 'done', count: count });
    figma.notify('Drew ' + count + ' website wireframes.');
  }).catch(function (error) {
    var message = (error && error.message) ? error.message : String(error);
    figma.ui.postMessage({ type: 'error', message: message });
    figma.notify('Could not generate: ' + message, { error: true });
  });
};
