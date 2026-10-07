// =============================================================================
// Settings — lib/features/settings.dart
// =============================================================================

// _ThemePreviewCard — a miniature phone showing the scheme in each mode.
function ThemePreviewCard(label, selected, previewScheme, width) {
  var ps = previewScheme;
  var phoneW = width - 24, phoneH = 92;

  var phone = Frame({
    name: 'Preview', w: phoneW, h: phoneH, radius: 12, layout: 'V', gap: 0, clip: true,
    fill: ps.surface, stroke: S.outlineVariant, strokeOpacity: oa(),
    children: [
      Frame({ name: 'MiniBar', w: phoneW, h: 18, layout: 'H', px: 8, align: 'CENTER', fill: ps.surface,
              children: [Rect({ name: 'T', w: 30, h: 5, radius: 2.5, fill: ps.onSurface })] }),
      Frame({
        name: 'MiniBody', w: phoneW, layout: 'V', gap: 5, px: 8, pt: 4,
        children: [
          Rect({ name: 'Card', w: phoneW - 16, h: 18, radius: 5, fill: ps.primaryContainer }),
          Rect({ name: 'Line', w: phoneW - 16, h: 10, radius: 3, fill: ps.surfaceContainerHighest }),
          Rect({ name: 'Line', w: (phoneW - 16) * 0.7, h: 10, radius: 3, fill: ps.surfaceContainerHighest }),
        ],
      }),
      Spacer(),
      Frame({
        name: 'MiniNav', w: phoneW, h: 20, layout: 'H', gap: 6, justify: 'CENTER', align: 'CENTER',
        fill: ps.surfaceContainer,
        children: [
          Rect({ name: 'D', w: 16, h: 6, radius: 3, fill: ps.primary }),
          Rect({ name: 'D', w: 10, h: 6, radius: 3, fill: ps.onSurfaceVariant }),
          Rect({ name: 'D', w: 10, h: 6, radius: 3, fill: ps.onSurfaceVariant }),
        ],
      }),
    ],
  });

  return Frame({
    name: 'ThemeCard/' + label, w: width, layout: 'V', gap: 8, padding: 12, radius: 16, align: 'CENTER',
    fill: selected ? S.primaryContainer : S.surfaceContainerHighest,
    fillOpacity: selected ? 1 : 0.4,
    stroke: selected ? S.primary : S.outlineVariant,
    strokeOpacity: selected ? 1 : oa(),
    strokeWeight: selected ? 2 : 1,
    children: [
      phone,
      Frame({
        name: 'Label', layout: 'H', gap: 4, align: 'CENTER',
        children: [
          selected ? Icon('check_circle', 14, S.onPrimaryContainer) : null,
          Text(label, {
            size: 12, weight: selected ? 700 : 500, line: 16,
            color: selected ? S.onPrimaryContainer : S.onSurfaceVariant,
          }),
        ].filter(Boolean),
      }),
    ],
  });
}

var SEED_PRESETS = ['#2196F3', '#3F51B5', '#009688', '#4CAF50', '#FF9800',
                    '#F44336', '#E91E63', '#9C27B0', '#607D8B'];

function AppearanceSection(schemes) {
  var w = DEVICE.w - 32 - 32;          // section card inner width
  var cardW = (w - 16) / 3;
  return SectionCard([
    SectionHeader('palette', 'Appearance'),
    Frame({
      name: 'ThemeCards', w: w, layout: 'H', gap: 8,
      children: [
        ThemePreviewCard('Light', !IS_DARK, schemes.light, cardW),
        ThemePreviewCard('Dark', IS_DARK, schemes.dark, cardW),
        ThemePreviewCard('System', false, IS_DARK ? schemes.dark : schemes.light, cardW),
      ],
    }),
    Gap(16),
    Text('SEED COLOUR', { style: 'labelMedium', weight: 700, tracking: 1.1, color: S.onSurfaceVariant }),
    Gap(10),
    Frame({
      name: 'Seeds', w: w, layout: 'H', gap: 10, wrap: true,
      children: SEED_PRESETS.map(function (c, i) {
        var sel = i === 0;
        return Frame({
          name: 'Seed', w: 36, h: 36, radius: 18, layout: 'H', justify: 'CENTER', align: 'CENTER',
          fill: c, stroke: sel ? S.onSurface : undefined, strokeWeight: 3,
          children: sel ? [Icon('check', 16, '#FFFFFF')] : [],
        });
      }).concat([
        Frame({
          name: 'CustomSeed', w: 36, h: 36, radius: 18, layout: 'H', justify: 'CENTER', align: 'CENTER',
          stroke: S.outline, strokeWeight: 2, children: [Icon('add', 16, S.onSurfaceVariant)],
        }),
      ]),
    }),
    Gap(8),
    SwitchTile({ icon: 'visibility', title: 'Use dynamic colour',
                 subtitle: 'Follow the system wallpaper palette', on: false, subtitleW: w - 100 }),
    ListTile({ icon: 'restore', title: 'Reset All Settings',
               subtitle: 'Restore all settings to default values', subtitleW: w - 100,
               trailing: Icon('chevron_right', 20, S.onSurfaceVariant) }),
  ]);
}

function NotificationsSection() {
  var w = DEVICE.w - 64;
  return SectionCard([
    SectionHeader('notifications', 'Notifications'),
    SwitchTile({ icon: 'notifications', title: 'Enable Notifications',
                 subtitle: 'Master switch for all reminders', on: true, subtitleW: w - 100 }),
    SwitchTile({ icon: 'check_circle', title: 'Habit Reminders',
                 subtitle: 'Daily nudges for your habits', on: true, subtitleW: w - 100 }),
    SwitchTile({ icon: 'calendar', title: 'Event Reminders',
                 subtitle: 'Get notified before calendar events', on: true, subtitleW: w - 100 }),
  ]);
}

function DataSection() {
  var w = DEVICE.w - 64;
  return SectionCard([
    SectionHeader('folder', 'Data'),
    ListTile({ icon: 'upload', title: 'Export Backup',
               subtitle: 'Save all your data to a JSON file', subtitleW: w - 100,
               trailing: Icon('chevron_right', 20, S.onSurfaceVariant) }),
    ListTile({ icon: 'download', title: 'Import Data',
               subtitle: 'Restore data from an existing backup file', subtitleW: w - 100,
               trailing: Icon('chevron_right', 20, S.onSurfaceVariant) }),
    Frame({
      name: 'DangerTile', w: w, radius: 14, px: 12, py: 4, layout: 'V',
      fill: S.errorContainer, fillOpacity: 0.4,
      children: [
        ListTile({ w: w - 24, icon: 'delete', iconColor: S.error, title: 'Clear All Data', titleColor: S.error,
                   subtitle: 'Permanently delete everything on this device',
                   trailing: Icon('chevron_right', 20, S.error) }),
      ],
    }),
  ]);
}

function LifeTrackerSection() {
  var w = DEVICE.w - 64;
  return SectionCard([
    SectionHeader('hourglass', 'Life Tracker'),
    ListTile({ icon: 'calendar', title: 'Date of Birth', subtitle: 'April 12, 1995', subtitleW: w - 100,
               trailing: Icon('chevron_right', 20, S.onSurfaceVariant) }),
    ListTile({ icon: 'tune', title: 'Life Expectancy', subtitle: '80 years', subtitleW: w - 100,
               trailing: Icon('chevron_right', 20, S.onSurfaceVariant) }),
    ListTile({ icon: 'restore', iconColor: S.error, title: 'Reset Life Tracker', titleColor: S.error,
               subtitle: 'Remove date of birth and reset metrics', subtitleW: w - 100,
               trailing: Icon('chevron_right', 20, S.error) }),
  ]);
}

function CalculatorSection() {
  var w = DEVICE.w - 64;
  return SectionCard([
    SectionHeader('calculate', 'Calculator'),
    SwitchTile({ icon: 'science', title: 'Scientific Mode',
                 subtitle: 'Show trigonometric and log functions', on: false, subtitleW: w - 100 }),
    SwitchTile({ icon: 'copy', title: 'Copy on Tap',
                 subtitle: 'Tap result to copy to clipboard', on: true, subtitleW: w - 100 }),
    ListTile({ icon: 'delete', title: 'Clear Calculator History',
               subtitle: 'Delete all calculator history entries', subtitleW: w - 100,
               trailing: Icon('chevron_right', 20, S.onSurfaceVariant) }),
  ]);
}

function AboutSection() {
  var w = DEVICE.w - 64;
  return SectionCard([
    SectionHeader('info', 'About'),
    ListTile({ icon: 'dashboard', title: 'Personal App', subtitle: 'Version 1.5.4 (build 10)', subtitleW: w - 100 }),
    ListTile({ icon: 'code', title: 'Source Code', subtitle: 'View open source code on GitHub', subtitleW: w - 100,
               trailing: Icon('chevron_right', 20, S.onSurfaceVariant) }),
    ListTile({ icon: 'article', title: 'Open Source Licences',
               subtitle: 'View third-party open source licenses', subtitleW: w - 100,
               trailing: Icon('chevron_right', 20, S.onSurfaceVariant) }),
    ListTile({ icon: 'replay', title: 'Replay Tutorial', subtitle: 'Restart the onboarding walkthrough',
               subtitleW: w - 100, trailing: Icon('chevron_right', 20, S.onSurfaceVariant) }),
  ]);
}

// Settings is three screenfuls long, so it is drawn as three phone-sized
// boards scrolled to the top, middle and bottom rather than one tall board.
function buildSettings(schemes, page) {
  page = page || 0;
  return Screen({
    name: 'Settings / All sections (' + (page + 1) + ' of 3)', navIndex: 5, scroll: true, scrollPage: page,
    appBar: AppBar('Settings'),
    px: 16, pt: 12, pb: 36, gap: 16,
    children: [
      AppearanceSection(schemes),
      NotificationsSection(),
      DataSection(),
      LifeTrackerSection(),
      CalculatorSection(),
      AboutSection(),
    ],
  });
}

function buildClearDataDialog() {
  return DialogScreen({
    name: 'Settings / Clear data dialog',
    title: 'Clear All Data?',
    icon: 'warning', iconSize: 40, iconColor: S.error,
    body: 'This will permanently delete all your notes, habits, events, calculator history, and settings. This action cannot be undone.',
    actions: [{ label: 'Cancel' }, { label: 'Delete All', danger: true }],
  });
}

function buildFinalConfirmDialog() {
  var body = Frame({
    name: 'ConfirmBody', layout: 'V', gap: 14, align: 'CENTER', w: 256,
    children: [
      Text('Type DELETE to confirm you want to erase everything on this device.', {
        style: 'bodyMedium', tracking: 0, color: S.onSurfaceVariant, align: 'CENTER', w: 256,
      }),
      TextField({ w: 256, value: 'DELETE', focused: true }),
    ],
  });
  return DialogScreen({
    name: 'Settings / Final confirmation',
    title: 'Final Confirmation',
    icon: 'shield', iconColor: S.error,
    bodyNode: body,
    actions: [{ label: 'Cancel' }, { label: 'Erase', danger: true }],
  });
}

function buildAboutDialog() {
  var body = Frame({
    name: 'AboutBody', layout: 'V', gap: 12, align: 'CENTER', w: 256,
    children: [
      Text('Personal App', { style: 'titleMedium', weight: 700, tracking: -0.1, color: S.onSurface }),
      Text('Version 1.5.4 (build 10)', { style: 'bodySmall', color: S.onSurfaceVariant }),
      Text('A handcrafted personal productivity suite: notes, habits, calendar, calculator and life analytics. All data stays on this device.', {
        style: 'bodyMedium', tracking: 0, color: S.onSurfaceVariant, align: 'CENTER', w: 256,
      }),
      Frame({
        name: 'Links', layout: 'H', gap: 8, justify: 'CENTER', w: 256,
        children: [
          Chip('GitHub', { icon: 'code', h: 34, px: 12 }),
          Chip('Licences', { icon: 'article', h: 34, px: 12 }),
        ],
      }),
    ],
  });
  return DialogScreen({
    name: 'Settings / About dialog',
    title: 'About',
    icon: 'info',
    bodyNode: body,
    actions: [{ label: 'Close' }],
  });
}
