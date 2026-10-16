// =============================================================================
// Life Journey  (website/js/views/life.js)
// =============================================================================

var LIFE_COL_W = (CONTENT_W - 18) / 2;

function LifeHead(withDob) {
  return ViewHead('Life Journey', { actions: withDob ? [Btn('outlined', '80 yrs', { icon: 'timer' }), IconBtn('edit'), IconBtn('replay')] : [] });
}

function Ymd(y, m, d) {
  function part(n, unit) { return [T(String(n), 46, 750, S.onSurface, { line: 56, tracking: -0.9 }), T(unit, 16, 600, S.onSurfaceVariant, { line: 22 })]; }
  return Frame({ name: 'Years months days', layout: 'H', gap: 6, align: 'CENTER', children: part(y, 'yrs').concat(part(m, 'mos')).concat(part(d, 'days')) });
}

function LifeLabel(text, color, live) {
  return Frame({ name: 'Label', layout: 'H', gap: 10, align: 'CENTER', children: [
    T(text, 13, 800, color, { line: 18, tracking: 1.3 }),
    live ? Frame({ name: 'Live', layout: 'H', gap: 5, px: 8, h: 18, radius: 9, align: 'CENTER', fill: S.errorContainer, children: [
      Circle({ name: 'Dot', size: 7, fill: S.error }), T('LIVE', 10.5, 700, S.onErrorContainer, { line: 14, tracking: 0.8 })] }) : null,
  ] });
}

function lifeJourneyChildren() {
  var h = 219;
  var hero = Card({ name: 'Time elapsed', w: LIFE_COL_W, h: h, gap: 10, align: 'CENTER', justify: 'CENTER',
    fill: mix(S.primaryContainer, 0.45, S.surfaceContainerLow), children: [
      LifeLabel('TIME ELAPSED SINCE BIRTH', S.primary, true), Ymd(31, 4, 1), T('Born on June 15, 1995', 15, 400, S.onSurfaceVariant, { line: 22 })] });
  var inner = LIFE_COL_W - 36;
  var meter = Card({ name: 'Life progress meter', w: LIFE_COL_W, h: h, gap: 12, children: [
    Frame({ name: 'Row', layout: 'H', w: inner, align: 'CENTER', children: [T('Life Progress Meter', 18, 600, S.onSurface, { line: 26 }), Spacer(), T('39.17%', 30, 800, S.primary, { line: 38 })] }),
    Progress(inner, 0.3917, { h: 16 }),
    Frame({ name: 'Legend', layout: 'H', w: inner, children: [T('Early years', 12, 400, S.onSurfaceVariant, { line: 16 }), Spacer(), T('Past halfway', 12, 400, S.onSurfaceVariant, { line: 16 }), Spacer(), T('Final stretch', 12, 400, S.onSurfaceVariant, { line: 16 })] }),
    Chip('Based on a life expectancy of 80 years — tap to adjust', { icon: 'timer' }),
    T('You have lived 39.17% of your expected life.', 15, 400, S.onSurfaceVariant, { line: 22 }),
  ] });
  var remaining = Card({ name: 'Remaining', w: LIFE_COL_W, h: 216, gap: 10, align: 'CENTER', justify: 'CENTER',
    fill: mix(S.tertiaryContainer, 0.4, S.surfaceContainerLow), children: [
      LifeLabel('EXPECTED REMAINING TIME', S.tertiary, false), Ymd(48, 7, 30),
      Frame({ name: 'Ticker', layout: 'H', px: 14, py: 6, radius: 14, fill: S.surfaceContainerLowest, children: [T('Time left today: 14h 18m 37s', 14, 700, S.onSurface, { line: 20 })] })] });
  function milestone(icon, title, sub, count) {
    return Frame({ name: 'Milestone / ' + title, layout: 'H', gap: 12, w: inner, padding: 12, radius: 16, align: 'CENTER', fill: S.surfaceContainerLowest, children: [
      Frame({ name: 'Icon', w: 42, h: 42, radius: 14, layout: 'H', align: 'CENTER', justify: 'CENTER', fill: S.primaryContainer, children: [Icon(icon, 24, S.onPrimaryContainer, { fill: true })] }),
      Frame({ name: 'Text', layout: 'V', children: [T(title, 15, 700, S.onSurface, { line: 22 }), T(sub, 13, 400, S.onSurfaceVariant, { line: 19 })] }),
      Spacer(), T(count, 15, 800, S.primary, { line: 22 })] });
  }
  var milestones = Card({ name: 'Upcoming milestones', w: LIFE_COL_W, h: 216, gap: 10, children: [
    Frame({ name: 'Title', layout: 'H', gap: 8, align: 'CENTER', children: [Icon('flag', 24, S.onSurface, { fill: true }), T('Upcoming Milestones', 16, 650, S.onSurface, { line: 22 })] }),
    milestone('cake', 'Turning 32', '242 days away (Jun 15)', '242 d'),
    milestone('trophy', 'Day 12,000 of Life', 'In 554 days on Apr 22, 2028', '554 d'),
  ] });
  var tiles = [['today', 'Total Days', '11,446'], ['date_range', 'Total Weeks', '1,635'], ['schedule', 'Total Hours', '274,713'], ['timer', 'Total Minutes', '16,482,821'], ['bolt', 'Total Seconds', '988,969,263']];
  var tileW = (CONTENT_W - 36 - 48) / 5;
  var metrics = Card({ name: 'Real-time life metrics', w: CONTENT_W, gap: 10, children: [
    T('REAL-TIME LIFE METRICS', 13, 700, S.primary, { line: 18, tracking: 1 }),
    Frame({ name: 'Metrics', layout: 'H', gap: 12, children: tiles.map(function (t) {
      return Frame({ name: 'Metric / ' + t[1], layout: 'V', gap: 2, w: tileW, padding: 14, radius: 18, fill: S.surfaceContainerLowest, stroke: S.outlineVariant, children: [
        Frame({ name: 'Icon', w: 36, h: 36, radius: 12, layout: 'H', align: 'CENTER', justify: 'CENTER', fill: S.secondaryContainer, children: [Icon(t[0], 20, S.onSecondaryContainer, { fill: true })] }),
        Gap(6), T(t[1], 12.5, 400, S.onSurfaceVariant, { line: 18 }), T(t[2], 22, 700, S.onSurface, { line: 30 })] });
    }) }),
  ] });
  return [
    Frame({ name: 'Row 1', layout: 'H', gap: 18, children: [hero, meter] }),
    Frame({ name: 'Row 2', layout: 'H', gap: 18, children: [remaining, milestones] }),
    metrics,
  ];
}

function buildLifeJourney() {
  Page({ name: 'Life / Journey', nav: 'life', head: LifeHead(true), gap: 18, children: lifeJourneyChildren() });
}

function buildLifeSetup() {
  Page({ name: 'Life / Setup', nav: 'life', head: LifeHead(false), align: 'CENTER', children: [
    EmptyState('hourglass', 'How many days have you been alive?', 'Enter your date of birth to see your live life progress, time elapsed, and remaining years.',
      Btn('filled', 'Enter Date of Birth', { icon: 'cake', lg: true })),
  ] });
}

function buildLifeExpectancyDialog() {
  var slider = Frame({ name: 'Slider', w: 412, h: 20, layout: 'H', align: 'CENTER', children: [] });
  var track = Rect({ name: 'Track', w: 412, h: 4, radius: 2, fill: S.surfaceContainerHighest });
  var done = Rect({ name: 'Value', w: 412 * 80 / 120, h: 4, radius: 2, fill: S.primary });
  var knob = Circle({ name: 'Knob', size: 16, fill: S.primary });
  slider.layoutMode = 'NONE';
  slider.appendChild(track); track.x = 0; track.y = 8;
  slider.appendChild(done); done.x = 0; done.y = 8;
  slider.appendChild(knob); knob.x = 412 * 80 / 120 - 8; knob.y = 2;
  Page({ name: 'Life / Expectancy dialog', nav: 'life', head: LifeHead(true), gap: 18, children: lifeJourneyChildren(),
    overlay: overlayDialog({ icon: 'timer', title: 'Life Expectancy', body: 'How many years do you expect to live? This only changes the progress meter.',
      content: Frame({ name: 'Form', layout: 'V', gap: 16, pt: 6, w: 412, children: [Field('Years (1–120)', '80', { w: 412, focus: true }), slider] }),
      actions: [Btn('text', 'Cancel'), Btn('filled', 'Save')] }) });
}
