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

// --- Low / Medium / High ----------------------------------------------------
// When Low or Medium is requested the boards are interleaved per feature: one
// labelled row per fidelity, so each screen's Low, Medium and High versions sit
// in the same column and read top to bottom as one progression.

var ROW_GAP = 72;
var ROW_LABEL_GAP = 40;

function buildFidelityRow(label, level, seed, isDark, groups, schemes) {
  BUILT = [];
  IS_DARK = isDark;
  S = buildScheme(seed, isDark);
  groups.forEach(function (group) {
    var builder = GROUP_BUILDERS[group];
    if (!builder) return;
    setGroup(group);
    builder(schemes);
  });
  var entries = BUILT.slice();
  entries.forEach(function (entry) {
    applyFidelity(entry.frame, level);
    entry.frame.name = entry.frame.name + ' \u00b7 ' + FIDELITY_SUFFIX[level] + (level === 'high' ? (isDark ? ' (dark)' : '') : '');
  });
  return { label: label, entries: entries };
}

function layoutFidelityRows(rows, heading, ink) {
  var y = 0;
  var title = Text(heading, { size: 48, weight: 800, tracking: -1, color: ink });
  title.name = 'Heading / ' + heading;
  title.x = 0;
  title.y = y;
  y += 96;

  GROUP_ORDER.forEach(function (group) {
    var present = rows.filter(function (row) {
      return row.entries.some(function (e) { return e.group === group; });
    });
    if (!present.length) return;

    var label = Text(group, { size: 28, weight: 700, tracking: -0.5, color: ink });
    label.name = 'Label / ' + group;
    label.x = 0;
    label.y = y;
    y += LABEL_GAP;

    present.forEach(function (row) {
      var rowLabel = Text(row.label, { size: 18, weight: 600, color: ink });
      rowLabel.name = 'Label / ' + group + ' / ' + row.label;
      rowLabel.x = 0;
      rowLabel.y = y;
      y += ROW_LABEL_GAP;

      var x = 0;
      var tallest = 0;
      row.entries.forEach(function (entry) {
        if (entry.group !== group) return;
        entry.frame.x = x;
        entry.frame.y = y;
        x += entry.frame.width + FRAME_GAP;
        if (entry.frame.height > tallest) tallest = entry.frame.height;
      });
      y += tallest + ROW_GAP;
    });
    y += BAND_GAP - ROW_GAP;
  });
  return y;
}

function generateFidelities(seed, groups, mode, levels, schemes) {
  var rows = [];
  // Wireframes are drawn on the light scheme: a greyscale dark-mode wireframe
  // says nothing a light one does not. The theme choice applies to High.
  if (levels.indexOf('low') !== -1) rows.push(buildFidelityRow('Low fidelity', 'low', seed, false, groups, schemes));
  if (levels.indexOf('medium') !== -1) rows.push(buildFidelityRow('Medium fidelity', 'medium', seed, false, groups, schemes));
  if (levels.indexOf('high') !== -1) {
    if (mode === 'light' || mode === 'both') {
      rows.push(buildFidelityRow(mode === 'both' ? 'High fidelity \u00b7 light' : 'High fidelity', 'high', seed, false, groups, schemes));
    }
    if (mode === 'dark' || mode === 'both') {
      rows.push(buildFidelityRow(mode === 'both' ? 'High fidelity \u00b7 dark' : 'High fidelity', 'high', seed, true, groups, schemes));
    }
  }
  layoutFidelityRows(rows, 'Low \u00b7 Medium \u00b7 High fidelity', schemes.ink);
  var total = 0;
  rows.forEach(function (row) { total += row.entries.length; });
  return total;
}

function generate(msg) {
  var seed = msg.seed || '#2196F3';
  var groups = (msg.groups && msg.groups.length) ? msg.groups : GROUP_ORDER.slice();
  var mode = msg.mode || 'light';
  var levels = (msg.fidelities && msg.fidelities.length)
    ? msg.fidelities.filter(function (l) { return FIDELITY_LEVELS.indexOf(l) !== -1; })
    : ['high'];
  if (!levels.length) levels = ['high'];
  var highOnly = levels.length === 1 && levels[0] === 'high';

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

    if (!highOnly) {
      var drawn = generateFidelities(seed, groups, mode, levels, schemes);
      var boards = page.children.filter(function (n) { return n.type === 'FRAME'; });
      if (boards.length) figma.viewport.scrollAndZoomIntoView(boards);
      return drawn;
    }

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

figma.showUI(__html__, { width: 340, height: 660, themeColors: true });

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
