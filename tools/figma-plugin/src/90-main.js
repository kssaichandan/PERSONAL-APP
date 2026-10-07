// =============================================================================
// Entry point
// =============================================================================

// One entry per board, in drawing order. The panel lists these so any single
// screen can be picked, and a whole-group selection builds them in exactly the
// order the plugin always has.
var SCREENS = [];

function registerScreen(id, group, label, build) {
  SCREENS.push({ id: id, group: group, label: label, build: build });
}

ONBOARDING_PAGES.forEach(function (page, i) {
  registerScreen('onboarding-' + (i + 1), 'Onboarding', (i + 1) + '. ' + page.title, function () { buildOnboardingPage(i); });
});
registerScreen('notes-list', 'Notes', 'List', buildNotesList);
registerScreen('notes-grid', 'Notes', 'Grid', buildNotesGrid);
registerScreen('notes-empty', 'Notes', 'Empty', buildNotesEmpty);
registerScreen('notes-editor', 'Notes', 'Editor', buildNoteEditor);
registerScreen('notes-options', 'Notes', 'Options sheet', buildNoteOptionsSheet);
registerScreen('notes-trash', 'Notes', 'Trash sheet', buildTrashSheet);
registerScreen('habits-today', 'Habits', 'Today', buildHabitsToday);
registerScreen('habits-analytics', 'Habits', 'Analytics', buildHabitsAnalytics);
registerScreen('habits-empty', 'Habits', 'Empty', buildHabitsEmpty);
registerScreen('habits-add', 'Habits', 'Add habit sheet', buildAddHabitSheet);
registerScreen('habits-colour', 'Habits', 'Colour picker', buildHabitColorDialog);
registerScreen('calendar-month', 'Calendar', 'Month', buildCalendarMonth);
registerScreen('calendar-week', 'Calendar', 'Week', buildCalendarWeek);
registerScreen('calendar-day', 'Calendar', 'Day', buildCalendarDay);
registerScreen('calendar-agenda', 'Calendar', 'Agenda', buildCalendarAgenda);
registerScreen('calendar-agenda-empty', 'Calendar', 'Agenda empty', buildCalendarAgendaEmpty);
registerScreen('calendar-editor', 'Calendar', 'Event editor sheet', buildEventEditorSheet);
registerScreen('calendar-day-detail', 'Calendar', 'Day detail sheet', buildDayDetailSheet);
registerScreen('calculator-basic', 'Calculator', 'Basic', buildCalculatorBasic);
registerScreen('calculator-scientific', 'Calculator', 'Scientific', buildCalculatorScientific);
registerScreen('calculator-history', 'Calculator', 'History sheet', buildCalcHistorySheet);
registerScreen('life-setup', 'Life', 'Setup', buildLifeEmpty);
registerScreen('life-journey', 'Life', 'Journey', buildLifeMain);
registerScreen('life-expectancy', 'Life', 'Expectancy dialog', buildLifeExpectancyDialog);
registerScreen('settings-all', 'Settings', 'All sections', function (schemes) { buildSettings(schemes); });
registerScreen('settings-clear', 'Settings', 'Clear data dialog', buildClearDataDialog);
registerScreen('settings-confirm', 'Settings', 'Final confirmation', buildFinalConfirmDialog);
registerScreen('settings-about', 'Settings', 'About dialog', buildAboutDialog);

// Builds every selected screen, in registry order, into BUILT.
function buildScreens(selected, schemes) {
  SCREENS.forEach(function (screen) {
    if (!selected[screen.id]) return;
    setGroup(screen.group);
    setScreen(screen.id);
    screen.build(schemes);
  });
  setScreen(null);
}

// `screens` (ids) wins; otherwise `groups`; otherwise everything.
function resolveSelection(msg) {
  var selected = {};
  var count = 0;
  if (msg.screens && msg.screens.length) {
    SCREENS.forEach(function (screen) {
      if (msg.screens.indexOf(screen.id) !== -1) { selected[screen.id] = true; count++; }
    });
  } else {
    var groups = (msg.groups && msg.groups.length) ? msg.groups : GROUP_ORDER.slice();
    SCREENS.forEach(function (screen) {
      if (groups.indexOf(screen.group) !== -1) { selected[screen.id] = true; count++; }
    });
  }
  return { selected: selected, count: count };
}

var GROUP_ORDER = ['Onboarding', 'Notes', 'Habits', 'Calendar', 'Calculator', 'Life', 'Settings'];

var BAND_GAP = 160;
var RUN_GAP = 400;   // between a new run and whatever is already on the page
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

function buildPass(seed, isDark, selected, heading, startY, schemes) {
  BUILT = [];
  IS_DARK = isDark;
  S = buildScheme(seed, isDark);

  buildScreens(selected, schemes);

  return layoutBands(startY, heading, schemes);
}

// --- Low / Medium / High ----------------------------------------------------
// When Low or Medium is requested the boards are interleaved per feature: one
// labelled row per fidelity, so each screen's Low, Medium and High versions sit
// in the same column and read top to bottom as one progression.

var ROW_GAP = 72;
var ROW_LABEL_GAP = 40;

function buildFidelityRow(label, short, level, seed, isDark, selected, schemes) {
  BUILT = [];
  IS_DARK = isDark;
  S = buildScheme(seed, isDark);
  buildScreens(selected, schemes);
  var entries = BUILT.slice();
  entries.forEach(function (entry) {
    applyFidelity(entry.frame, level);
    entry.frame.name = entry.frame.name + ' \u00b7 ' + FIDELITY_SUFFIX[level] + (level === 'high' ? (isDark ? ' (dark)' : '') : '');
  });
  return { label: label, short: short, entries: entries };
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

// Side by side: each screen's levels sit next to each other on a shared panel,
// captioned, so one screen's progression reads left to right.
var SET_PAD = 28;
var SET_GAP = 96;
var LEVEL_GAP = 32;
var SET_TITLE_H = 40;
var LEVEL_CAPTION_H = 30;

function layoutSideBySide(rows, heading, ink) {
  var y = 0;
  var title = Text(heading, { size: 48, weight: 800, tracking: -1, color: ink });
  title.name = 'Heading / ' + heading;
  title.x = 0;
  title.y = y;
  y += 96;

  GROUP_ORDER.forEach(function (group) {
    var screens = SCREENS.filter(function (screen) {
      return screen.group === group && rows.some(function (row) {
        return row.entries.some(function (e) { return e.screen === screen.id; });
      });
    });
    if (!screens.length) return;

    var label = Text(group, { size: 28, weight: 700, tracking: -0.5, color: ink });
    label.name = 'Label / ' + group;
    label.x = 0;
    label.y = y;
    y += LABEL_GAP;

    var x = 0;
    var tallestSet = 0;
    screens.forEach(function (screen) {
      var setX = x;
      var innerX = setX + SET_PAD;
      var boardsY = y + SET_PAD + SET_TITLE_H + LEVEL_CAPTION_H;
      var tallest = 0;

      var caption = Text(group + ' / ' + screen.label, { size: 20, weight: 700, color: ink });
      caption.name = 'Label / ' + group + ' / ' + screen.label;
      caption.x = innerX;
      caption.y = y + SET_PAD;

      rows.forEach(function (row) {
        var entry = null;
        for (var i = 0; i < row.entries.length; i++) {
          if (row.entries[i].screen === screen.id) { entry = row.entries[i]; break; }
        }
        if (!entry) return;
        var levelLabel = Text(row.short, { size: 15, weight: 600, color: ink });
        levelLabel.name = 'Label / ' + group + ' / ' + screen.label + ' / ' + row.short;
        levelLabel.x = innerX;
        levelLabel.y = boardsY - LEVEL_CAPTION_H;
        entry.frame.x = innerX;
        entry.frame.y = boardsY;
        innerX += entry.frame.width + LEVEL_GAP;
        if (entry.frame.height > tallest) tallest = entry.frame.height;
      });

      var setW = innerX - LEVEL_GAP + SET_PAD - setX;
      var setH = SET_PAD + SET_TITLE_H + LEVEL_CAPTION_H + tallest + SET_PAD;
      // A soft panel behind each set, kept underneath everything on the page.
      var panel = Rect({ name: 'Set / ' + group + ' / ' + screen.label, w: setW, h: setH, radius: 32, fill: ink, fillOpacity: 0.07 });
      figma.currentPage.insertChild(0, panel);
      panel.x = setX;
      panel.y = y;

      x = setX + setW + SET_GAP;
      if (setH > tallestSet) tallestSet = setH;
    });
    y += tallestSet + BAND_GAP;
  });
  return y;
}

function generateFidelities(seed, selected, mode, levels, layout, schemes) {
  var rows = [];
  // Wireframes are drawn on the light scheme: a greyscale dark-mode wireframe
  // says nothing a light one does not. The theme choice applies to High.
  if (levels.indexOf('low') !== -1) rows.push(buildFidelityRow('Low fidelity', 'Low', 'low', seed, false, selected, schemes));
  if (levels.indexOf('medium') !== -1) rows.push(buildFidelityRow('Medium fidelity', 'Medium', 'medium', seed, false, selected, schemes));
  if (levels.indexOf('high') !== -1) {
    var both = mode === 'both';
    if (mode === 'light' || both) {
      rows.push(buildFidelityRow(both ? 'High fidelity \u00b7 light' : 'High fidelity', both ? 'High \u00b7 light' : 'High', 'high', seed, false, selected, schemes));
    }
    if (mode === 'dark' || both) {
      rows.push(buildFidelityRow(both ? 'High fidelity \u00b7 dark' : 'High fidelity', both ? 'High \u00b7 dark' : 'High', 'high', seed, true, selected, schemes));
    }
  }
  var heading = levels.map(function (l) { return FIDELITY_SUFFIX[l]; }).join(' \u00b7 ') + ' fidelity';
  if (layout === 'side' && rows.length > 1) layoutSideBySide(rows, heading, schemes.ink);
  else layoutFidelityRows(rows, heading, schemes.ink);
  var total = 0;
  rows.forEach(function (row) { total += row.entries.length; });
  return total;
}

function generate(msg) {
  var seed = msg.seed || '#2196F3';
  var mode = msg.mode || 'light';
  var layout = msg.layout === 'side' ? 'side' : 'stacked';
  var selection = resolveSelection(msg);
  if (!selection.count) return Promise.reject(new Error('Pick at least one screen.'));
  var selected = selection.selected;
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

    // Remember what was already on the page, so this run can be moved clear of
    // it afterwards instead of being drawn on top of an earlier run.
    var existing = {};
    var rightEdge = null;
    page.children.forEach(function (n) {
      existing[n.id] = true;
      var r = n.x + n.width;
      if (rightEdge === null || r > rightEdge) rightEdge = r;
    });

    var total = 0;
    if (!highOnly) {
      total = generateFidelities(seed, selected, mode, levels, layout, schemes);
    } else {
      var y = 0;
      if (mode === 'light' || mode === 'both') {
        var lightPass = buildPass(seed, false, selected, 'Light theme', y, schemes);
        y = lightPass.bottom + 120;
        total += BUILT.length;
      }
      if (mode === 'dark' || mode === 'both') {
        var darkPass = buildPass(seed, true, selected, 'Dark theme', y, schemes);
        y = darkPass.bottom;
        total += BUILT.length;
      }
    }

    var added = page.children.filter(function (n) { return !existing[n.id]; });
    if (rightEdge !== null) {
      var dx = rightEdge + RUN_GAP;
      added.forEach(function (n) { n.x += dx; });
    }
    var boards = added.filter(function (n) { return n.type === 'FRAME'; });
    if (boards.length) figma.viewport.scrollAndZoomIntoView(boards);
    return total;
  });
}

figma.showUI(__html__, { width: 340, height: 660, themeColors: true });

figma.ui.onmessage = function (msg) {
  if (msg.type === 'cancel') {
    figma.closePlugin();
    return;
  }
  if (msg.type === 'ready') {
    // The panel asks for the screen list once it has loaded, so the list it
    // shows always matches what this build can draw.
    figma.ui.postMessage({
      type: 'screens',
      groups: GROUP_ORDER,
      screens: SCREENS.map(function (s) { return { id: s.id, group: s.group, label: s.label }; }),
    });
    return;
  }
  if (msg.type !== 'generate') return;

  // If a run fails part-way, remove everything it added, so a failure never
  // leaves half-built boards on the canvas.
  var before = {};
  figma.currentPage.children.forEach(function (n) { before[n.id] = true; });

  generate(msg).then(function (count) {
    figma.ui.postMessage({ type: 'done', count: count });
    figma.notify('Drew ' + count + ' screens from Personal App.');
  }).catch(function (error) {
    figma.currentPage.children.slice().forEach(function (n) {
      if (!before[n.id]) {
        try { n.remove(); } catch (e) { /* already gone */ }
      }
    });
    var message = (error && error.message) ? error.message : String(error);
    figma.ui.postMessage({ type: 'error', message: message });
    figma.notify('Could not generate: ' + message, { error: true });
  });
};
