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

// --- registry (drawing order) ------------------------------------------------------
ONBOARDING_PAGES.forEach(function (page, i) {
  registerScreen('onboarding-' + (i + 1), 'Onboarding', (i + 1) + '. ' + page.title, function () { buildOnboardingPage(i); });
});
registerScreen('notes-grid', 'Notes', 'Grid', buildNotesGrid);
registerScreen('notes-list', 'Notes', 'List', buildNotesList);
registerScreen('notes-empty', 'Notes', 'Empty', buildNotesEmpty);
registerScreen('notes-editor', 'Notes', 'Editor panel', buildNoteEditor);
registerScreen('notes-trash', 'Notes', 'Trash panel', buildNotesTrash);
registerScreen('notes-selection', 'Notes', 'Selection', buildNotesSelection);
registerScreen('notes-menu', 'Notes', 'Card menu', buildNotesCardMenu);
registerScreen('notes-colour', 'Notes', 'Colour dialog', buildNoteColorDialog);
registerScreen('notes-priority', 'Notes', 'Priority dialog', buildNotePriorityDialog);
registerScreen('habits-today', 'Habits', 'Today', buildHabitsToday);
registerScreen('habits-details', 'Habits', 'Details', buildHabitsDetails);
registerScreen('habits-empty', 'Habits', 'Empty', buildHabitsEmpty);
registerScreen('habits-editor', 'Habits', 'New habit dialog', buildHabitEditor);
registerScreen('habits-reminder', 'Habits', 'Reminder dialog', buildHabitReminderDialog);
registerScreen('habits-selection', 'Habits', 'Selection', buildHabitsSelection);
registerScreen('calendar-month', 'Calendar', 'Month', buildCalendarMonth);
registerScreen('calendar-week', 'Calendar', 'Week', buildCalendarWeek);
registerScreen('calendar-day', 'Calendar', 'Day', buildCalendarDay);
registerScreen('calendar-agenda', 'Calendar', 'Agenda', buildCalendarAgenda);
registerScreen('calendar-agenda-empty', 'Calendar', 'Agenda empty', buildCalendarAgendaEmpty);
registerScreen('calendar-editor', 'Calendar', 'Event editor', buildEventEditor);
registerScreen('calculator-basic', 'Calculator', 'Basic', buildCalculatorBasic);
registerScreen('calculator-scientific', 'Calculator', 'Scientific', buildCalculatorScientific);
registerScreen('life-journey', 'Life', 'Journey', buildLifeJourney);
registerScreen('life-setup', 'Life', 'Setup', buildLifeSetup);
registerScreen('life-expectancy', 'Life', 'Expectancy dialog', buildLifeExpectancyDialog);
registerScreen('settings-top', 'Settings', 'Page (top)', function () { buildSettings(0); });
registerScreen('settings-bottom', 'Settings', 'Page (bottom)', function () { buildSettings(1); });
registerScreen('settings-import', 'Settings', 'Import dialog', buildImportDialog);
registerScreen('settings-clear', 'Settings', 'Clear data dialog', buildClearDataDialog);
registerScreen('settings-confirm', 'Settings', 'Final confirmation', buildFinalConfirmDialog);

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

// --- canvas layout --------------------------------------------------------------
// Figma draws every top-level frame's name just above its top edge, at a fixed
// on-screen size, so the band directly above a board grows taller the further
// you zoom out. Nothing of ours may sit there: labels live in a left gutter
// (stacked) or below the boards (side by side), and boards are spaced so the
// name band stays clear down to 10% zoom.
var NAME_BAND = 160;          // Figma's frame-name band at 10% zoom, in canvas px
var FRAME_GAP = 64;           // between boards in a row
var ROW_GAP = NAME_BAND + 40; // between rows: keeps the next row's names clear
var BAND_GAP = 360;           // between features
var GUTTER = 900;             // left margin that holds the labels
var HEAD_GAP = 120;           // heading to first band

// Label sizes, in canvas px. Boards are usually viewed at 15-30% zoom, so
// these read at roughly 10-30 on-screen px, like Figma's own frame names.
var HEADING_SIZE = 120;
var GROUP_SIZE = 88;
var ROW_SIZE = 52;
var CAPTION_SIZE = 52;
var LEVEL_SIZE = 44;
var RUN_GAP = 400;            // between a new run and whatever is already on the page

function buildFidelityRow(label, short, level, seed, isDark, selected, schemes) {
  BUILT = [];
  IS_DARK = isDark;
  SCHEMES = schemes;
  S = buildScheme(seed, isDark);
  buildScreens(selected, schemes);
  var entries = BUILT.slice();
  entries.forEach(function (entry) {
    applyFidelity(entry.frame, level);
    entry.frame.name = entry.frame.name + ' · ' + short;
  });
  return { label: label, short: short, entries: entries };
}

function canvasLabel(text, x, y, size, weight, ink, name) {
  var t = Text(text, { size: size, weight: weight, tracking: size >= 28 ? -0.5 : 0, color: ink, line: Math.round(size * 1.2) });
  t.name = 'Label / ' + (name || text);
  t.x = x;
  t.y = y;
  return t;
}

// Stacked: one row per level inside each feature band. The level of a row is
// written in the left gutter, level with the row, so a screen's versions form
// a column and nothing is printed above a board.
function layoutStacked(rows, heading, ink) {
  canvasLabel(heading, -GUTTER, 0, HEADING_SIZE, 800, ink, 'Heading / ' + heading);
  var y = HEADING_SIZE * 1.3 + HEAD_GAP + NAME_BAND;

  GROUP_ORDER.forEach(function (group) {
    var present = rows.filter(function (row) {
      return row.entries.some(function (e) { return e.group === group; });
    });
    if (!present.length) return;

    canvasLabel(group, -GUTTER, y, GROUP_SIZE, 800, ink, group);
    present.forEach(function (row, i) {
      canvasLabel(row.label, -GUTTER, y + (i === 0 ? GROUP_SIZE * 1.4 : 0), ROW_SIZE, 600, ink, group + ' / ' + row.label);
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
}

// Side by side: each screen's levels sit next to each other on a shared panel.
// The screen's name heads the panel, a full name band above the boards, and
// each level's name is written underneath its board.
var SET_PAD = 40;
var SET_GAP = 120;
var LEVEL_GAP = 48;
var SET_TITLE_H = 72;
var LEVEL_CAPTION_GAP = 24;
var LEVEL_CAPTION_H = 60;

function layoutSideBySide(rows, heading, ink) {
  canvasLabel(heading, 0, 0, HEADING_SIZE, 800, ink, 'Heading / ' + heading);
  var y = HEADING_SIZE * 1.3 + HEAD_GAP;

  GROUP_ORDER.forEach(function (group) {
    var screens = SCREENS.filter(function (screen) {
      return screen.group === group && rows.some(function (row) {
        return row.entries.some(function (e) { return e.screen === screen.id; });
      });
    });
    if (!screens.length) return;

    canvasLabel(group, 0, y, GROUP_SIZE, 800, ink, group);
    y += GROUP_SIZE * 1.5;

    var x = 0;
    var tallestSet = 0;
    screens.forEach(function (screen) {
      var setX = x;
      var innerX = setX + SET_PAD;
      var boardsY = y + SET_PAD + SET_TITLE_H + NAME_BAND;
      var tallest = 0;
      var placed = [];

      canvasLabel(group + ' / ' + screen.label, innerX, y + SET_PAD, CAPTION_SIZE, 700, ink, group + ' / ' + screen.label);

      rows.forEach(function (row) {
        var entry = null;
        for (var i = 0; i < row.entries.length; i++) {
          if (row.entries[i].screen === screen.id) { entry = row.entries[i]; break; }
        }
        if (!entry) return;
        entry.frame.x = innerX;
        entry.frame.y = boardsY;
        placed.push({ x: innerX, row: row });
        innerX += entry.frame.width + LEVEL_GAP;
        if (entry.frame.height > tallest) tallest = entry.frame.height;
      });
      placed.forEach(function (p) {
        canvasLabel(p.row.short, p.x, boardsY + tallest + LEVEL_CAPTION_GAP, LEVEL_SIZE, 700, ink,
          group + ' / ' + screen.label + ' / ' + p.row.short);
      });

      var setW = innerX - LEVEL_GAP + SET_PAD - setX;
      var setH = SET_PAD + SET_TITLE_H + NAME_BAND + tallest + LEVEL_CAPTION_GAP + LEVEL_CAPTION_H + SET_PAD;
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
}

function generateFidelities(seed, selected, mode, levels, layout, schemes) {
  var rows = [];
  // Wireframes are drawn on the light scheme: a greyscale dark-mode wireframe
  // says nothing a light one does not. The theme choice applies to High.
  var both = mode === 'both';
  if (levels.indexOf('low') !== -1) rows.push(buildFidelityRow('Low fidelity', 'Low', 'low', seed, false, selected, schemes));
  if (levels.indexOf('medium') !== -1) rows.push(buildFidelityRow('Medium fidelity', 'Medium', 'medium', seed, false, selected, schemes));
  if (levels.indexOf('high') !== -1) {
    if (mode === 'light' || both) {
      rows.push(buildFidelityRow(both ? 'High fidelity · light' : 'High fidelity', both ? 'High · light' : 'High', 'high', seed, false, selected, schemes));
    }
    if (mode === 'dark' || both) {
      rows.push(buildFidelityRow(both ? 'High fidelity · dark' : 'High fidelity', both ? 'High · dark' : 'High', 'high', seed, true, selected, schemes));
    }
  }
  var heading = levels.map(function (l) { return FIDELITY_SUFFIX[l]; }).join(' · ') + ' fidelity';
  if (layout === 'side' && rows.length > 1) layoutSideBySide(rows, heading, schemes.ink);
  else layoutStacked(rows, heading, schemes.ink);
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

  // The Settings theme previews need both schemes regardless of which mode is
  // being drawn, and the labels need a colour that reads on the canvas.
  var schemes = {
    light: buildScheme(seed, false),
    dark: buildScheme(seed, true),
    ink: '#6B7280',
  };

  return resolveFonts().then(function () {
    var page = figma.currentPage;
    page.name = 'Personal App Website — ' + seed;

    // Remember what was already on the page, so this run can be moved clear of
    // it afterwards instead of being drawn on top of an earlier run.
    var existing = {};
    var rightEdge = null;
    page.children.forEach(function (n) {
      existing[n.id] = true;
      var r = n.x + n.width;
      if (rightEdge === null || r > rightEdge) rightEdge = r;
    });

    var total = generateFidelities(seed, selected, mode, levels, layout, schemes);

    var added = page.children.filter(function (n) { return !existing[n.id]; });
    if (rightEdge !== null && added.length) {
      // Shift by the run's own left edge too: stacked runs keep their labels
      // in a gutter at negative x, which must also clear the earlier run.
      var leftEdge = Math.min.apply(null, added.map(function (n) { return n.x; }));
      var dx = rightEdge + RUN_GAP - leftEdge;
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
    figma.notify('Drew ' + count + ' website boards from Personal App.');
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
