// =============================================================================
// Onboarding  (website/js/views/onboarding.js)
// =============================================================================
// The first-run tour: a dialog over the empty Notes page, six pages.

var ONBOARDING_PAGES = [
  { icon: 'rocket_launch', title: 'Welcome to Your Hub', text: 'One place to organize your thoughts, build better habits, and stay on top of your life. Let us show you how it works.' },
  { icon: 'note_alt', title: 'Never Lose a Great Idea', text: 'Capture thoughts instantly with rich text notes. Organize with colors and tags, and keep your favorites pinned at the top.' },
  { icon: 'checklist_rtl', title: 'Build Habits That Stick', text: 'Track daily habits with streaks and reminders. Watch your progress grow with visual weekly and monthly insights.' },
  { icon: 'calendar_month', title: 'Stay On Top of Your Schedule', text: 'See events, habits, and notes in one unified calendar. Set reminders so nothing slips through the cracks.' },
  { icon: 'calculate', title: 'Calculate On the Go', text: 'Quick calculations with history and memory functions. Switch to scientific mode when you need more power.' },
  { icon: 'hourglass_empty', title: 'See Your Life in Perspective', text: 'Track days lived and set life milestones. A gentle reminder to make each day count.' },
];

function buildOnboardingPage(i) {
  var p = ONBOARDING_PAGES[i];
  var last = i === ONBOARDING_PAGES.length - 1;
  var inner = 520 - 48;
  var art = Frame({ name: 'Art', w: 196, h: 196, layout: 'H', align: 'CENTER', justify: 'CENTER', children: [] });
  var halo = Circle({ name: 'Halo', size: 196, fill: mix(S.primaryContainer, 0.4, S.surfaceContainerHigh) });
  var disc = Frame({ name: 'Disc', w: 168, h: 168, radius: 84, layout: 'H', align: 'CENTER', justify: 'CENTER',
    fill: gradient(S.primaryContainer, S.secondaryContainer, true), children: [Icon(p.icon, 76, S.onPrimaryContainer, { fill: true })] });
  art.layoutMode = 'NONE';
  art.appendChild(halo); halo.x = 0; halo.y = 0;
  art.appendChild(disc); disc.x = 14; disc.y = 14;
  var dots = Frame({ name: 'Dots', layout: 'H', gap: 8, align: 'CENTER', children: ONBOARDING_PAGES.map(function (_, j) {
    return Rect({ name: 'Dot', w: j === i ? 26 : 8, h: 8, radius: 4, fill: j === i ? S.primary : S.outlineVariant });
  }) });
  var content = Frame({ name: 'Tour', layout: 'V', align: 'CENTER', w: inner, children: [
    Frame({ name: 'Top', layout: 'H', w: inner, h: 42, align: 'CENTER', children: [T((i + 1) + ' of 6', 13, 400, S.onSurfaceVariant, { line: 18 }), Spacer(), last ? null : Btn('text', 'Skip')] }),
    Gap(24), art, Gap(38),
    T(p.title, 24, 600, S.onSurface, { w: inner, align: 'CENTER', line: 32 }), Gap(10),
    T(p.text, 15, 400, S.onSurfaceVariant, { w: 400, align: 'CENTER', h: 66, line: 22 }), Gap(22),
    dots, Gap(22),
    Frame({ name: 'Actions', layout: 'H', w: inner, align: 'CENTER', children: [i > 0 ? Btn('text', 'Back') : null, Spacer(),
      Btn('filled', last ? 'Get Started' : 'Next', { icon: last ? 'check' : 'chevron_right', lg: true })] }),
  ] });
  Page({ name: 'Onboarding / ' + (i + 1) + '. ' + p.title, nav: 'notes', head: NotesHead({}), pt: 0, align: 'CENTER', children: [
    FILL(NotesChips({ empty: true })),
    EmptyState('description', 'No notes yet', 'Capture your thoughts, ideas, checklists, and memories all in one place.', Btn('filled', 'Create First Note', { icon: 'add', lg: true })),
  ], overlay: function (board) {
    Scrim(board);
    var d = Frame({ name: 'Dialog', layout: 'V', w: 520, pt: 20, px: 24, pb: 24, radius: RADIUS.sheet, fill: S.surfaceContainerHigh, effects: shadow3(), children: [content] });
    place(board, d, Math.round((BOARD.w - 520) / 2), Math.round((BOARD.h - d.height) / 2));
  } });
}
