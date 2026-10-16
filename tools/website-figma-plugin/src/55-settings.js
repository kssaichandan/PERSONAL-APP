// =============================================================================
// Settings  (website/js/views/settings.js)
// =============================================================================
// The page flows in two CSS columns, 555 px each. It is 1,557 px tall at
// 1440 x 900, so it is drawn as two boards: the top and the scrolled bottom.

var SET_COL_W = (CONTENT_W - 18) / 2;
var SET_INNER = SET_COL_W - 28;

function SettingsCard(icon, title, children) {
  return Card({ name: 'Settings / ' + title, w: SET_COL_W, gap: 4, px: 14, py: 18, children: [
    Frame({ name: 'Section title', layout: 'H', gap: 10, align: 'CENTER', pl: 6, pr: 6, pb: 8, children: [
      Icon(icon, 22, S.primary, { fill: true }), T(title, 17, 600, S.primary, { line: 24 })] }),
  ].concat(children) });
}

function Tile(icon, title, sub, o) {
  o = o || {};
  var danger = !!o.danger;
  var trailing = o.trailing !== undefined ? o.trailing : (o.chevron === false ? null : Icon(o.external ? 'open_in_new' : 'chevron_right', 24, S.outline));
  var textW = SET_INNER - 16 - 40 - 14 * 3 - 1 - (o.trailing ? 52 : 24); // padding, icon, three gaps, spacer, trailing
  var t = Frame({ name: 'Tile / ' + title, layout: 'H', gap: 14, w: SET_INNER, px: 8, py: 10, radius: 16, align: 'CENTER', children: [
    Frame({ name: 'Tile icon', w: 40, h: 40, radius: 12, layout: 'H', align: 'CENTER', justify: 'CENTER',
      fill: danger ? mix(S.error, 0.12, S.surfaceContainerLow) : S.surfaceContainerHigh, children: [Icon(icon, 22, danger ? S.error : S.onSurfaceVariant)] }),
    Frame({ name: 'Tile text', layout: 'V', children: [T(title, 14.5, 600, danger ? S.error : S.onSurface, { line: 20 }), sub ? T(sub, 12.5, 400, S.onSurfaceVariant, { line: 18, w: textW }) : null] }),
    Spacer(), trailing,
  ] });
  if (o.disabled) t.opacity = 0.45;
  return t;
}
function SwitchTile(icon, title, sub, on, o) { o = o || {}; return Tile(icon, title, sub, { trailing: Switch(on), disabled: o.disabled }); }
function Note(text) { return Frame({ name: 'Note', layout: 'H', px: 8, py: 4, children: [T(text, 12.5, 400, S.onSurfaceVariant, { w: SET_INNER - 16, line: 18 })] }); }

function ThemeCards() {
  var w = (SET_INNER - 12 - 20) / 3;
  var light = SCHEMES.light, dark = SCHEMES.dark;
  var defs = [['light', 'Light', 'light_mode'], ['dark', 'Dark', 'dark_mode'], ['system', 'System', 'brightness_auto']];
  return Frame({ name: 'Theme cards', layout: 'H', gap: 10, px: 6, pt: 4, pb: 10, children: defs.map(function (d) {
    var sel = d[0] === 'system';
    var bg = d[0] === 'dark' ? '#16191E' : '#F4F6FB';
    var bar = d[0] === 'dark' ? '#3A414B' : (d[0] === 'light' ? '#C9D3E3' : '#8F98A8');
    var first = d[0] === 'dark' ? light.inversePrimary : S.primary;
    var preview = Frame({ name: 'Preview', layout: 'V', gap: 5, w: w - 16, h: 64, padding: 8, radius: 12,
      fill: d[0] === 'system' ? gradientA('#F4F6FB', '#16191E', 1, 1, true) : bg, children: [
        Rect({ name: 'Bar', w: (w - 32) * 0.6, h: 10, radius: 4, fill: first }), Rect({ name: 'Bar', w: w - 32, h: 8, radius: 4, fill: bar }), Rect({ name: 'Bar', w: (w - 32) * 0.4, h: 8, radius: 4, fill: bar })] });
    var card = Frame({ name: 'Theme / ' + d[1], layout: 'V', gap: 8, w: w, padding: 8, radius: 18, fill: S.surfaceContainerLowest,
      stroke: sel ? S.primary : S.outlineVariant, strokeWeight: 2, clip: false, children: [preview,
        FILL(Frame({ name: 'Label', layout: 'H', gap: 6, justify: 'CENTER', align: 'CENTER', children: [Icon(d[2], 18, S.onSurface, { fill: sel }), T(d[1], 13.5, 600, S.onSurface, { line: 18 })] }))] });
    if (sel) {
      var check = Frame({ name: 'Check', w: 24, h: 24, radius: 12, layout: 'H', align: 'CENTER', justify: 'CENTER', fill: S.surface, children: [Icon('check_circle', 24, S.primary, { fill: true })] });
      card.appendChild(check); check.layoutPositioning = 'ABSOLUTE'; check.x = w - 16; check.y = -8;
    }
    return card;
  }) });
}

function AccentSwatches() {
  var sw = ACCENTS.map(function (c, i) {
    var sel = i === 0;
    return Frame({ name: 'Accent / ' + c, w: 38, h: 38, radius: 19, layout: 'H', align: 'CENTER', justify: 'CENTER', fill: c,
      stroke: sel ? S.onSurface : '#000000', strokeOpacity: sel ? 1 : 0.12, strokeWeight: sel ? 2 : 1, children: sel ? [Icon('check', 20, '#FFFFFF')] : [] });
  });
  sw.push(Frame({ name: 'Accent / custom', w: 38, h: 38, radius: 19, layout: 'H', align: 'CENTER', justify: 'CENTER', fill: gradient('#F44336', '#3F51B5', true), children: [Icon('palette', 20, '#FFFFFF')] }));
  var perRow = Math.floor((SET_INNER - 16 + 8) / 46);
  var rows = [];
  for (var i = 0; i < sw.length; i += perRow) rows.push(Frame({ name: 'Row', layout: 'H', gap: 8, children: sw.slice(i, i + perRow) }));
  return Frame({ name: 'Accent swatches', layout: 'V', gap: 8, px: 8, pt: 4, pb: 10, children: rows });
}

function settingsColumns() {
  var appearance = SettingsCard('palette', 'Appearance', [
    Frame({ name: 'Theme label', layout: 'H', px: 8, children: [T('Theme', 13, 600, S.onSurfaceVariant, { line: 18 })] }),
    ThemeCards(),
    Frame({ name: 'Accent head', layout: 'V', px: 8, py: 6, children: [T('Accent Color Theme', 15, 700, S.onSurface, { line: 22 }), T('Universal primary app accent · #2196F3', 12.5, 400, S.onSurfaceVariant, { line: 18 })] }),
    AccentSwatches(),
    SwitchTile('calendar_month', 'Week starts Monday', 'Calendar week starts on Monday instead of Sunday', true),
    Tile('settings_backup_restore', 'Reset All Settings', 'Restore all settings to default values'),
  ]);
  var notifications = SettingsCard('notifications', 'Notifications', [
    SwitchTile('notifications_active', 'Enable Notifications', 'Receive habit reminders and scheduled alerts', true),
    Frame({ name: 'Banner wrap', layout: 'H', pt: 4, pb: 4, children: [Banner('Allow browser notifications to get pop-up alerts.', { w: SET_INNER, action: 'Allow' })] }),
    SwitchTile('check_circle', 'Habit Reminders', 'Get notified at your specified habit times', true),
    SwitchTile('event', 'Event Reminders', 'Get notified before calendar events', true),
    Tile('notifications', 'Send a test notification', 'Check that reminders reach you'),
    Note('A website can only remind you while it is open in a browser tab (it can be in the background). The phone app reminds you even when closed.'),
  ]);
  var statW = (SET_INNER - 12 - 24) / 4;
  var data = SettingsCard('inventory_2', 'Data Management', [
    Frame({ name: 'Data stats', layout: 'H', gap: 8, px: 6, pt: 4, pb: 8, children: [['4', 'notes'], ['4', 'habits'], ['5', 'events'], ['3', 'calculations']].map(function (d) {
      return Frame({ name: 'Stat', layout: 'V', w: statW, py: 10, radius: 14, align: 'CENTER', fill: S.surfaceContainer, children: [T(d[0], 20, 700, S.onSurface, { line: 26 }), T(d[1], 12, 400, S.onSurfaceVariant, { line: 16 })] });
    }) }),
    Tile('download', 'Export All Data', 'Download a JSON backup of your notes & history'),
    Tile('upload', 'Import Data', 'Restore data from an existing backup file (works with phone backups)'),
    Tile('delete_forever', 'Clear All Data', 'Permanently delete all app entries and history', { danger: true }),
    Note('Everything is saved in this browser on this device (18.4 KB used). Clearing your browser\'s site data deletes it, so export a backup now and then. The same backup file can be imported in the phone app.'),
  ]);
  var life = SettingsCard('hourglass', 'Life Tracker', [
    Tile('cake', 'Date of Birth', 'June 15, 1995'), Tile('timer', 'Life Expectancy', '80 years'),
    Tile('replay', 'Reset Life Tracker', 'Remove date of birth and reset metrics', { danger: true }),
  ]);
  var calc = SettingsCard('calculate', 'Calculator', [
    SwitchTile('science', 'Scientific Mode', 'Show advanced functions (sin, cos, log, π, e)', false),
    SwitchTile('content_copy', 'Copy Result on Tap', 'Tap result to copy to clipboard', true),
    Tile('delete_sweep', 'Clear Calculator History', 'Delete all calculator history entries'),
  ]);
  var offline = SettingsCard('wifi_off', 'Offline & Install', [
    Frame({ name: 'Text', layout: 'H', px: 8, py: 4, children: [T('Saved for offline use. You can open this page without internet.', 15, 400, S.onSurface, { w: SET_INNER - 16 })] }),
    Frame({ name: 'Install', layout: 'H', px: 8, py: 4, children: [Btn('filled', 'Install app', { icon: 'install_desktop' })] }),
    Note('Nothing is uploaded: no accounts, no servers, no tracking.'),
  ]);
  var keys = [['Alt + 1…6', 'Switch section'], ['/', 'Search in the current section'], ['Esc', 'Close a dialog or the note editor (saves)'], ['Ctrl + S', 'Save and close the note'],
    ['Ctrl + B / I / U', 'Bold / italic / underline'], ['Ctrl + Shift + 7 / 8 / 9', 'Numbered / bullet / check list'], ['Ctrl + click', 'Select several notes or habits'],
    ['Calculator', 'Type numbers and + − * / ^ ( ) %, Enter for =']];
  var shortcuts = SettingsCard('keyboard', 'Keyboard Shortcuts', [Frame({ name: 'Shortcuts', layout: 'V', gap: 8, px: 8, py: 4, children: keys.map(function (k) {
    return Frame({ name: 'Shortcut', layout: 'H', gap: 14, align: 'CENTER', children: [
      Frame({ name: 'Keys', w: 170, layout: 'H', children: [Frame({ name: 'kbd', layout: 'H', px: 6, py: 1, radius: 6, fill: S.surfaceContainer, stroke: S.outlineVariant, children: [T(k[0], 12, 500, S.onSurface, { line: 17 })] })] }),
      T(k[1], 13.5, 400, S.onSurfaceVariant, { line: 19, w: SET_INNER - 16 - 170 - 14 })] });
  }) })]);
  var about = SettingsCard('info', 'About App', [
    Tile('label', 'Version', '1.5.4 (web)', { chevron: false }),
    Tile('code', 'Source Code', 'View open source code on GitHub', { external: true }),
    Tile('gavel', 'Licenses', 'View third-party open source licenses'),
    Tile('replay', 'Replay Tutorial', 'Restart the onboarding walkthrough'),
  ]);
  return Frame({ name: 'Columns', layout: 'H', gap: 18, align: 'MIN', children: [
    Frame({ name: 'Column 1', layout: 'V', gap: 18, children: [appearance, notifications, data] }),
    Frame({ name: 'Column 2', layout: 'V', gap: 18, children: [life, calc, offline, shortcuts, about] }),
  ] });
}

function buildSettings(part) {
  var cols = settingsColumns();
  // Board 2 shows the end of the page: scroll by the page height minus the window.
  var scroll = 0;
  if (part === 1) scroll = Math.max(0, 70 + 4 + cols.height + 40 - BOARD.h);
  Page({ name: 'Settings / ' + (part === 1 ? 'Page (bottom)' : 'Page (top)'), nav: 'settings', head: ViewHead('Settings'), scroll: scroll, children: [cols] });
}

function settingsDialogPage(name, dialog) {
  Page({ name: name, nav: 'settings', head: ViewHead('Settings'), children: [settingsColumns()], overlay: overlayDialog(dialog) });
}

function buildClearDataDialog() {
  settingsDialogPage('Settings / Clear data dialog', { icon: 'warning', iconColor: S.error, title: 'Clear All Data?',
    body: 'This will permanently delete all your notes, habits, events, calculator history, and settings. This action cannot be undone.',
    actions: [Btn('text', 'Cancel'), Btn('filled', 'Delete All', { danger: true })] });
}
function buildFinalConfirmDialog() {
  settingsDialogPage('Settings / Final confirmation', { title: 'Final Confirmation', body: 'Type DELETE below to permanently erase all stored data:',
    content: Frame({ name: 'Form', layout: 'V', gap: 6, pt: 6, w: 412, children: [Field(null, 'DELETE', { w: 412, focus: true })] }),
    actions: [Btn('text', 'Cancel'), Btn('filled', 'Permanently Delete', { danger: true })] });
}
function buildImportDialog() {
  settingsDialogPage('Settings / Import dialog', { icon: 'warning', iconColor: S.primary, title: 'Import Data',
    body: 'This will replace your current data with the imported backup file. This action cannot be undone. Continue?',
    actions: [Btn('text', 'Cancel'), Btn('filled', 'Continue')] });
}
