// =============================================================================
// Entry point
// =============================================================================

var GROUP_BUILDERS = {
  Onboarding: function () {
    for (var i = 0; i < ONBOARDING_PAGES.length; i++) buildOnboardingPage(i);
  },
  Notes: function () {
    buildNotesList(); buildNotesGrid(); buildNotesEmpty();
    buildNoteEditor(); buildNoteOptionsSheet(); buildTrashSheet();
  },
  Habits: function () {
    buildHabitsToday(); buildHabitsAnalytics(); buildHabitsEmpty();
    buildAddHabitSheet(); buildHabitColorDialog();
  },
  Calendar: function () {
    buildCalendarMonth(); buildCalendarWeek(); buildCalendarDay();
    buildCalendarAgenda(); buildCalendarAgendaEmpty();
    buildEventEditorSheet(); buildDayDetailSheet();
  },
  Calculator: function () {
    buildCalculatorBasic(); buildCalculatorScientific(); buildCalcHistorySheet();
  },
  Life: function () {
    buildLifeEmpty(); buildLifeMain(); buildLifeExpectancyDialog();
  },
  Settings: function (schemes) {
    buildSettings(schemes); buildClearDataDialog();
    buildFinalConfirmDialog(); buildAboutDialog();
  },
};

var GROUP_ORDER = ['Onboarding', 'Notes', 'Habits', 'Calendar', 'Calculator', 'Life', 'Settings'];

var BAND_GAP = 160;
var FRAME_GAP = 64;
var LABEL_GAP = 56;

function layoutBands(startY, heading, schemes) {
  // Group the frames built in this pass, then lay each group out as one row.
  var byGroup = {};
  BUILT.forEach(function (entry) {
    if (!byGroup[entry.group]) byGroup[entry.group] = [];
    byGroup[entry.group].push(entry.frame);
  });

  var y = startY;
  var maxRight = 0;

  var title = Text(heading, { size: 48, weight: 800, tracking: -1, color: schemes.ink });
  title.name = 'Heading / ' + heading;
  title.x = 0;
  title.y = y;
  y += 96;

  GROUP_ORDER.forEach(function (group) {
    var frames = byGroup[group];
    if (!frames || !frames.length) return;

    var label = Text(group, { size: 28, weight: 700, tracking: -0.5, color: schemes.ink });
    label.name = 'Label / ' + group;
    label.x = 0;
    label.y = y;

    var rowY = y + LABEL_GAP;
    var x = 0;
    var tallest = 0;
    frames.forEach(function (frame) {
      frame.x = x;
      frame.y = rowY;
      x += frame.width + FRAME_GAP;
      if (frame.height > tallest) tallest = frame.height;
    });
    if (x - FRAME_GAP > maxRight) maxRight = x - FRAME_GAP;
    y = rowY + tallest + BAND_GAP;
  });

  return { bottom: y, right: maxRight };
}

function buildPass(seed, isDark, groups, heading, startY, schemes) {
  BUILT = [];
  IS_DARK = isDark;
  S = buildScheme(seed, isDark);

  groups.forEach(function (group) {
    var builder = GROUP_BUILDERS[group];
    if (!builder) return;
    setGroup(group);
    builder(schemes);
  });

  return layoutBands(startY, heading, schemes);
}

function generate(msg) {
  var seed = msg.seed || '#2196F3';
  var groups = (msg.groups && msg.groups.length) ? msg.groups : GROUP_ORDER.slice();
  var mode = msg.mode || 'light';

  // The Settings theme previews need both schemes regardless of which mode is
  // being drawn, and the band headings need a colour that reads on the canvas.
  var schemes = {
    light: buildScheme(seed, false),
    dark: buildScheme(seed, true),
    ink: '#6B7280',
  };

  return resolveFonts().then(function () {
    var page = figma.currentPage;
    page.name = 'Personal App — ' + seed;

    var y = 0;
    var total = 0;

    if (mode === 'light' || mode === 'both') {
      var lightPass = buildPass(seed, false, groups, 'Light theme', y, schemes);
      y = lightPass.bottom + 120;
      total += BUILT.length;
    }
    if (mode === 'dark' || mode === 'both') {
      var darkPass = buildPass(seed, true, groups, 'Dark theme', y, schemes);
      y = darkPass.bottom;
      total += BUILT.length;
    }

    // A backing board makes the boards legible against any canvas colour.
    var frames = page.children.filter(function (n) { return n.type === 'FRAME'; });
    if (frames.length) figma.viewport.scrollAndZoomIntoView(frames);

    return total;
  });
}

figma.showUI(__html__, { width: 340, height: 596, themeColors: true });

figma.ui.onmessage = function (msg) {
  if (msg.type === 'cancel') {
    figma.closePlugin();
    return;
  }
  if (msg.type !== 'generate') return;

  generate(msg).then(function (count) {
    figma.ui.postMessage({ type: 'done', count: count });
    figma.notify('Drew ' + count + ' screens from Personal App.');
  }).catch(function (error) {
    var message = (error && error.message) ? error.message : String(error);
    figma.ui.postMessage({ type: 'error', message: message });
    figma.notify('Could not generate: ' + message, { error: true });
  });
};
