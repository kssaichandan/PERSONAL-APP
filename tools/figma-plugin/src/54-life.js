// =============================================================================
// Life Journey — lib/features/life.dart
// =============================================================================

// _LiveBadge — the pulsing dot beside "TIME ELAPSED SINCE BIRTH".
function LiveBadge(color) {
  return Frame({
    name: 'LiveBadge', layout: 'H', gap: 4, px: 8, py: 2, radius: RADIUS.chip, align: 'CENTER',
    fill: color, fillOpacity: 0.1, stroke: color, strokeOpacity: 0.28,
    children: [
      Frame({ name: 'Pulse', w: 6, h: 6, radius: 3, fill: color }),
      Text('LIVE', { size: 11, weight: 700, line: 14, tracking: 0.5, color: color }),
    ],
  });
}

// _MetricCard — tinted 12% fill, hairline border, label over a bold value.
function MetricCard(title, value, icon, color, width) {
  return Card({
    name: 'Metric/' + title, w: width, h: 68, layout: 'V', gap: 4, px: 10, py: 8,
    fill: color, fillOpacity: 0.12, justify: 'SPACE_BETWEEN',
    children: [
      Frame({
        name: 'Head', w: width - 20, layout: 'H', gap: 4, align: 'CENTER',
        children: [
          GROW(Text(title, { size: 11, line: 14, color: S.onSurfaceVariant })),
          Icon(icon, 14, color),
        ],
      }),
      Text(value, { style: 'titleMedium', weight: 700, tracking: -0.2, color: color }),
    ],
  });
}

function buildLifeEmpty() {
  return Screen({
    name: 'Life / Setup', navIndex: 4,
    appBar: AppBar('Life Journey'),
    justify: 'CENTER', align: 'CENTER', px: 24,
    bodyFill: S.surface,
    children: [
      Frame({
        name: 'Setup', layout: 'V', gap: 0, align: 'CENTER', w: DEVICE.w - 48,
        children: [
          Icon('hourglass', 96, S.primary),
          Gap(24),
          Text('How many days have you been alive?', {
            style: 'headlineSmall', weight: 700, tracking: -0.3, color: S.onSurface,
            align: 'CENTER', w: DEVICE.w - 48,
          }),
          Gap(12),
          Text('Enter your date of birth to see your live life progress, time elapsed, and remaining years.', {
            style: 'bodyLarge', tracking: 0, color: S.onSurfaceVariant, align: 'CENTER', w: DEVICE.w - 48,
          }),
          Gap(40),
          FilledButton('Enter date of birth', { icon: 'calendar', px: 28 }),
        ],
      }),
    ],
  });
}

function buildLifeMain() {
  var w = DEVICE.w - 32;
  var pct = 38.42;
  // lifePercentage < 50 -> primary; < 80 -> amber band; else secondary.
  var progressColor = pct < 50 ? S.primary : (pct < 80 ? (IS_DARK ? '#FFD54F' : '#B26A00') : S.secondary);

  var elapsed = Card({
    name: 'ElapsedCard', w: w, layout: 'V', gap: 0, padding: 20, align: 'CENTER',
    fill: S.primaryContainer, fillOpacity: 0.3,
    children: [
      Frame({
        name: 'Head', layout: 'H', gap: 8, align: 'CENTER', justify: 'CENTER', w: w - 40,
        children: [
          Text('TIME ELAPSED SINCE BIRTH', {
            style: 'labelLarge', weight: 700, tracking: 1.2, color: S.primary,
          }),
          LiveBadge(S.primary),
        ],
      }),
      Gap(16),
      Frame({
        name: 'BigNumbers', layout: 'H', gap: 0, align: 'CENTER', justify: 'CENTER', w: w - 40,
        children: [
          Text('30', { size: 48, weight: 700, line: 54, color: S.onSurface }),
          Text(' yrs  ', { style: 'bodyMedium', tracking: 0, color: S.onSurfaceVariant }),
          Text('9', { size: 48, weight: 700, line: 54, color: S.onSurface }),
          Text(' mos  ', { style: 'bodyMedium', tracking: 0, color: S.onSurfaceVariant }),
          Text('14', { size: 48, weight: 700, line: 54, color: S.onSurface }),
          Text(' days', { style: 'bodyMedium', tracking: 0, color: S.onSurfaceVariant }),
        ],
      }),
      Gap(8),
      Text('Born on 12 April 1995', { style: 'bodyMedium', tracking: 0, color: S.onSurfaceVariant }),
    ],
  });

  var meter = Card({
    name: 'ProgressMeter', w: w, layout: 'V', gap: 0, padding: 20,
    children: [
      Frame({
        name: 'Head', w: w - 40, layout: 'H', gap: 12, align: 'CENTER',
        children: [
          GROW(Text('Life Progress Meter', { size: 14, weight: 700, line: 20, color: S.onSurface })),
          Text(pct.toFixed(2) + '%', { size: 20, weight: 800, line: 26, color: progressColor }),
        ],
      }),
      Gap(12),
      Frame({
        name: 'Track', w: w - 40, h: 12, radius: 6, layout: 'H', fill: S.surfaceContainerHighest,
        children: [Frame({ name: 'Fill', w: (w - 40) * pct / 100, h: 12, radius: 6, fill: progressColor })],
      }),
      Gap(8),
      Text('Based on an 80-year life expectancy', {
        style: 'bodySmall', color: S.onSurfaceVariant, w: w - 40,
      }),
      Gap(12),
      Frame({
        name: 'Adjust', w: w - 40, layout: 'H', justify: 'CENTER',
        children: [Chip('Adjust expectancy', { icon: 'tune', h: 36, px: 14 })],
      }),
    ],
  });

  var remaining = Card({
    name: 'RemainingCard', w: w, layout: 'V', gap: 0, padding: 20,
    fill: S.tertiaryContainer, fillOpacity: 0.3,
    children: [
      Frame({
        name: 'Head', w: w - 40, layout: 'H', gap: 8, align: 'CENTER',
        children: [
          Icon('flag', 18, S.tertiary),
          Text('TIME REMAINING', { style: 'labelLarge', weight: 700, tracking: 1.2, color: S.tertiary }),
        ],
      }),
      Gap(12),
      Frame({
        name: 'RemainNumbers', w: w - 40, layout: 'H', gap: 0, align: 'CENTER', justify: 'CENTER',
        children: [
          Text('49', { size: 34, weight: 700, line: 40, color: S.onSurface }),
          Text(' yrs  ', { style: 'bodyMedium', tracking: 0, color: S.onSurfaceVariant }),
          Text('2', { size: 34, weight: 700, line: 40, color: S.onSurface }),
          Text(' mos  ', { style: 'bodyMedium', tracking: 0, color: S.onSurfaceVariant }),
          Text('16', { size: 34, weight: 700, line: 40, color: S.onSurface }),
          Text(' days', { style: 'bodyMedium', tracking: 0, color: S.onSurfaceVariant }),
        ],
      }),
      Gap(8),
      Text('17,973 days left', { style: 'labelLarge', weight: 700, color: S.tertiary }),
    ],
  });

  var tileW = (w - 12) / 2;
  var metrics = [
    ['Total Days', '11,283', 'today', S.tertiary],
    ['Total Weeks', '1,611', 'date_range', S.primary],
    ['Total Hours', '270,792', 'clock', S.secondary],
    ['Total Minutes', '16.2M', 'timer', S.tertiary],
    ['Heartbeats', '1.14B', 'flame', S.primary],
    ['Breaths', '223M', 'water_drop', S.secondary],
  ];
  var rows = [];
  for (var i = 0; i < metrics.length; i += 2) {
    rows.push(Frame({
      name: 'MetricRow', w: w, layout: 'H', gap: 12,
      children: metrics.slice(i, i + 2).map(function (m) {
        return MetricCard(m[0], m[1], m[2], m[3], tileW);
      }),
    }));
  }

  return Screen({
    name: 'Life / Journey', navIndex: 4, scroll: true,
    appBar: AppBar('Life Journey', { actions: ['tune', 'restore'] }),
    px: 16, pt: 16, pb: 24, gap: 16,
    children: [
      elapsed, meter, remaining,
      Text('LIFE IN NUMBERS', { style: 'labelLarge', weight: 700, tracking: 1.2, color: S.onSurfaceVariant }),
    ].concat(rows),
  });
}

function buildLifeExpectancyDialog() {
  var body = Frame({
    name: 'ExpectancyBody', layout: 'V', gap: 16, align: 'CENTER', w: 256,
    children: [
      Text('Set the life expectancy the progress meter measures against.', {
        style: 'bodyMedium', tracking: 0, color: S.onSurfaceVariant, align: 'CENTER', w: 256,
      }),
      Frame({
        name: 'Stepper', w: 256, layout: 'H', gap: 16, justify: 'CENTER', align: 'CENTER',
        children: [
          Frame({ name: 'Minus', w: 48, h: 48, radius: 24, layout: 'H', justify: 'CENTER', align: 'CENTER',
                  fill: S.surfaceContainerHighest, children: [Icon('close', 20, S.onSurfaceVariant)] }),
          Frame({
            name: 'Value', layout: 'V', gap: 0, align: 'CENTER',
            children: [
              Text('80', { size: 44, weight: 700, line: 50, color: S.primary }),
              Text('years', { style: 'labelMedium', color: S.onSurfaceVariant }),
            ],
          }),
          Frame({ name: 'Plus', w: 48, h: 48, radius: 24, layout: 'H', justify: 'CENTER', align: 'CENTER',
                  fill: S.primaryContainer, children: [Icon('add', 20, S.onPrimaryContainer)] }),
        ],
      }),
      Frame({
        name: 'Track', w: 256, h: 8, radius: 4, layout: 'H', fill: S.surfaceContainerHighest,
        children: [Frame({ name: 'Fill', w: 256 * 80 / 120, h: 8, radius: 4, fill: S.primary })],
      }),
      Frame({
        name: 'Range', w: 256, layout: 'H', justify: 'SPACE_BETWEEN',
        children: [
          Text('1', { style: 'labelSmall', color: S.onSurfaceVariant }),
          Text('120', { style: 'labelSmall', color: S.onSurfaceVariant }),
        ],
      }),
    ],
  });

  return DialogScreen({
    name: 'Life / Expectancy dialog',
    title: 'Life expectancy',
    icon: 'tune',
    bodyNode: body,
    actions: [{ label: 'Cancel' }, { label: 'Save' }],
  });
}
