// =============================================================================
// Onboarding — lib/features/onboarding.dart
// =============================================================================

var ONBOARDING_PAGES = [
  { icon: 'rocket', badge: 'sparkle', title: 'Welcome to Your Hub',
    body: 'One place to organize your thoughts, build better habits, and stay on top of your life. Let us show you how it works.' },
  { icon: 'note_alt', badge: 'push_pin', title: 'Never Lose a Great Idea',
    body: 'Capture thoughts instantly with rich text notes. Organize with colors and tags, and keep your favorites pinned at the top.' },
  { icon: 'checklist', badge: 'flame', title: 'Build Habits That Stick',
    body: 'Track daily habits with streaks and reminders. Watch your progress grow with visual weekly and monthly insights.' },
  { icon: 'calendar', badge: 'notif_active', title: 'Stay On Top of Your Schedule',
    body: 'See events, habits, and notes in one unified calendar. Set reminders so nothing slips through the cracks.' },
  { icon: 'calculate', badge: 'functions', title: 'Calculate On the Go',
    body: 'Quick calculations with history and memory functions. Switch to scientific mode when you need more power.' },
  { icon: 'hourglass', badge: 'flag', title: 'See Your Life in Perspective',
    body: 'Track days lived and set life milestones. A gentle reminder to make each day count.' },
];

// The illustration is a gradient disc inside a translucent halo, with a
// tertiary badge clipped to the top-right corner.
function OnboardingIllustration(page) {
  var size = 168, halo = size + 28, badge = 52;
  var wrap = Frame({ name: 'Illustration', w: halo + 12, h: halo + 12, clip: false });
  wrap.fills = [];

  var haloNode = Circle({ size: halo, fill: S.primary, fillOpacity: 0.08 });
  haloNode.strokes = [solid(S.primary, 0.15)];
  haloNode.strokeWeight = 1.5;
  wrap.appendChild(haloNode);
  haloNode.x = 6; haloNode.y = 6;

  var disc = Frame({
    name: 'Disc', w: size, h: size, radius: size / 2, layout: 'H',
    justify: 'CENTER', align: 'CENTER',
    fill: gradient(S.primaryContainer, S.primary, true),
    effects: [shadow(S.primary, 0.35, 28, 10)],
    children: [Icon(page.icon, 76, S.onPrimary, { weight: 1.6 })],
  });
  wrap.appendChild(disc);
  disc.x = 6 + (halo - size) / 2; disc.y = 6 + (halo - size) / 2;

  var badgeNode = Frame({
    name: 'Badge', w: badge, h: badge, radius: badge / 2, layout: 'H',
    justify: 'CENTER', align: 'CENTER', fill: S.tertiaryContainer,
    stroke: S.surface, strokeWeight: 2.5,
    children: [Icon(page.badge, 26, S.onTertiaryContainer)],
  });
  wrap.appendChild(badgeNode);
  badgeNode.x = halo + 12 - badge - 2; badgeNode.y = 2;

  return wrap;
}

function buildOnboardingPage(index) {
  var page = ONBOARDING_PAGES[index];
  var isLast = index === ONBOARDING_PAGES.length - 1;

  var dots = Frame({
    name: 'Dots', layout: 'H', gap: 8, align: 'CENTER', justify: 'CENTER',
    children: ONBOARDING_PAGES.map(function (_, i) {
      var on = i === index;
      return Frame({
        name: 'Dot', w: on ? 26 : 8, h: 8, radius: 4,
        fill: on ? S.primary : S.outlineVariant,
      });
    }),
  });

  return Screen({
    name: 'Onboarding / ' + (index + 1) + '. ' + page.title,
    statusBar: true,
    children: [
      Frame({
        name: 'Header', w: DEVICE.w, px: 20, py: 12, layout: 'H', align: 'CENTER',
        children: [
          Frame({
            name: 'StepChip', h: 32, radius: 16, px: 12, layout: 'H', justify: 'CENTER', align: 'CENTER',
            fill: S.surfaceContainerHighest, fillOpacity: 0.5,
            children: [Text('Step ' + (index + 1) + ' of ' + ONBOARDING_PAGES.length, {
              size: 12, weight: 700, color: S.onSurfaceVariant })],
          }),
          Spacer(),
          TextButton('Skip'),
        ],
      }),
      GROW(Frame({
        name: 'Page', w: DEVICE.w, layout: 'V', gap: 0, px: 32,
        justify: 'CENTER', align: 'CENTER',
        children: [
          OnboardingIllustration(page),
          Gap(40),
          Text(page.title, {
            style: 'headlineSmall', weight: 700, tracking: -0.4, color: S.onSurface,
            align: 'CENTER', w: DEVICE.w - 64,
          }),
          Gap(14),
          Text(page.body, {
            style: 'bodyLarge', tracking: 0, color: S.onSurfaceVariant,
            align: 'CENTER', w: DEVICE.w - 64,
          }),
        ],
      })),
      Frame({
        name: 'Footer', w: DEVICE.w, layout: 'V', gap: 20, px: 24, pb: 32, pt: 8, align: 'CENTER',
        children: [
          dots,
          Frame({
            name: 'Nav', w: DEVICE.w - 48, layout: 'H', gap: 12, align: 'CENTER',
            children: [
              index === 0
                ? Frame({ name: 'BackSpacer', w: 96, h: 48 })
                : TextButton('Back'),
              Spacer(),
              FilledButton(isLast ? 'Get started' : 'Next', { icon: isLast ? 'check' : null, px: 28 }),
            ],
          }),
        ],
      }),
    ],
  });
}
