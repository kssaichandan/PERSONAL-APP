// =============================================================================
// Notes — lib/features/notes.dart
// =============================================================================

var SAMPLE_NOTES = [
  { title: 'Q3 product roadmap', body: 'Ship the offline sync layer, then revisit the onboarding funnel. Marta owns the migration plan.',
    pinned: true, favorite: true, priority: 3, color: null, words: 148, when: 'Today, 09:12' },
  { title: 'Reading list', body: 'Thinking in Systems · The Design of Everyday Things · Seeing Like a State · Range',
    pinned: true, favorite: false, priority: 0, color: '#F9A825', words: 42, when: 'Today, 07:48', reminder: true },
  { title: 'Flat viewing questions', body: 'Ask about the boiler service history, the neighbours above, and whether the parking bay is deeded.',
    pinned: false, favorite: false, priority: 2, color: null, words: 63, when: 'Yesterday' },
  { title: 'Weeknight dinners', body: 'Miso aubergine · Lemon orzo · Black bean tacos · Green curry · Shakshuka with feta',
    pinned: false, favorite: true, priority: 0, color: '#43A047', words: 31, when: 'Mon' },
  { title: 'Gift ideas', body: 'Dad — the cast iron skillet he keeps mentioning. Priya — concert tickets, check her calendar first.',
    pinned: false, favorite: false, priority: 1, color: null, words: 57, when: 'Sun' },
];

function PriorityBadge(priority) {
  if (!priority) return null;
  var tone = priorityTone(priority, IS_DARK);
  return Frame({
    name: 'Priority', layout: 'H', gap: 2, px: 6, py: 2, radius: 6, align: 'CENTER',
    fill: priorityFill(priority, IS_DARK),
    stroke: priorityBorder(priority), strokeOpacity: 0.4, strokeWeight: 1,
    children: [
      Icon(priority === 3 ? 'flame' : priority === 2 ? 'bolt' : 'arrow_down', 11, tone),
      Text(priorityLabel(priority), { size: 11, weight: 700, line: 14, color: tone }),
    ],
  });
}

function PinnedBadge() {
  return Frame({
    name: 'Pinned', layout: 'H', gap: 2, px: 6, py: 2, radius: 6, align: 'CENTER',
    fill: S.primaryContainer,
    children: [
      Icon('push_pin', 12, S.onPrimaryContainer),
      Text('Pinned', { size: 11, weight: 700, line: 14, color: S.onPrimaryContainer }),
    ],
  });
}

// _NoteCard — 20dp radius, optional tinted fill (40% light / 25% dark).
function NoteCard(note, grid, width) {
  var badges = [];
  if (note.pinned) badges.push(PinnedBadge());
  if (note.favorite) badges.push(Icon('star', 16, S.tertiary));
  if (note.reminder) badges.push(Icon('notif_active', 14, S.secondary));
  var pb = PriorityBadge(note.priority);
  if (pb) badges.push(pb);

  var pad = grid ? 12 : 14;
  var inner = width - pad * 2;

  var children = [];
  if (badges.length) {
    children.push(Frame({ name: 'Badges', layout: 'H', gap: 4, align: 'CENTER', wrap: true,
                          w: inner, children: badges }));
  }
  children.push(Text(note.title, {
    style: 'titleMedium', weight: 700, tracking: -0.1, color: S.onSurface, w: inner,
  }));
  children.push(Text(note.body, {
    style: 'bodyMedium', tracking: 0, color: S.onSurfaceVariant, w: inner,
    h: grid ? 60 : 40,
  }));
  children.push(Frame({
    name: 'Meta', layout: 'H', gap: 6, align: 'CENTER', w: inner,
    children: [
      Text(note.when, { style: 'labelSmall', color: S.onSurfaceVariant }),
      Spacer(),
      Text(note.words + ' words', { style: 'labelSmall', color: S.onSurfaceVariant }),
    ],
  }));

  return Card({
    name: 'NoteCard/' + note.title, w: width, layout: 'V', gap: 8, padding: pad,
    fill: note.color || S.surfaceContainerLow,
    fillOpacity: note.color ? (IS_DARK ? 0.25 : 0.4) : 1,
    children: children,
  });
}

function NotesSearchField() {
  return Frame({
    name: 'SearchField', w: DEVICE.w - 32, h: 52, layout: 'H', gap: 12, px: 18, radius: RADIUS.input,
    align: 'CENTER', fill: S.surfaceContainerHighest, fillOpacity: 0.4,
    stroke: S.outlineVariant, strokeOpacity: oa(),
    children: [
      Icon('search', 20, S.onSurfaceVariant),
      Text('Search notes by title or content...', {
        style: 'bodyLarge', tracking: 0, color: S.onSurfaceVariant, opacity: 0.7,
      }),
    ],
  });
}

function NotesFilterRow(active) {
  var chips = [
    { tag: 'all', label: 'All', count: 5, icon: 'description' },
    { tag: 'favorite', label: 'Favorites', count: 2, icon: 'star' },
    { tag: 'reminder', label: 'Reminders', count: 1, icon: 'notif_active' },
    { tag: 'priority', label: 'Priority', count: 1, icon: 'flame' },
  ];
  return Frame({
    name: 'FilterChips', w: DEVICE.w, h: 48, layout: 'H', gap: 8, px: 16, align: 'CENTER', clip: true,
    children: chips.map(function (c) {
      var sel = c.tag === active;
      return Chip(c.label + ' (' + c.count + ')', {
        icon: c.icon, selected: sel, h: 32, px: 8, weight: sel ? 700 : 500,
      });
    }),
  });
}

function buildNotesList() {
  var w = DEVICE.w - 32;
  return Screen({
    name: 'Notes / List', navIndex: 0,
    appBar: AppBar('Notes', { actions: ['delete', 'grid_view', 'more_vert'] }),
    gap: 0, children: [
      Frame({ name: 'SearchPad', w: DEVICE.w, pl: 16, pr: 16, pt: 12, pb: 8, layout: 'V',
              children: [NotesSearchField()] }),
      NotesFilterRow('all'),
      Frame({
        name: 'List', w: DEVICE.w, layout: 'V', gap: 12, px: 16, pt: 8, clip: true,
        children: SAMPLE_NOTES.map(function (n) { return NoteCard(n, false, w); }),
      }),
    ],
    fab: Fab('add'),
  });
}

function buildNotesGrid() {
  // SliverGridDelegateWithMaxCrossAxisExtent -> two columns at this width,
  // 12dp spacing, 0.85 aspect ratio.
  var colW = (DEVICE.w - 32 - 12) / 2;
  var left = [], right = [];
  SAMPLE_NOTES.forEach(function (n, i) {
    (i % 2 === 0 ? left : right).push(NoteCard(n, true, colW));
  });
  return Screen({
    name: 'Notes / Grid', navIndex: 0,
    appBar: AppBar('Notes', { actions: ['delete', 'view_list', 'more_vert'] }),
    children: [
      Frame({ name: 'SearchPad', w: DEVICE.w, pl: 16, pr: 16, pt: 12, pb: 8, layout: 'V',
              children: [NotesSearchField()] }),
      NotesFilterRow('all'),
      Frame({
        name: 'Grid', w: DEVICE.w, layout: 'H', gap: 12, px: 16, pt: 8, clip: true,
        children: [
          Frame({ name: 'Col1', layout: 'V', gap: 12, children: left }),
          Frame({ name: 'Col2', layout: 'V', gap: 12, children: right }),
        ],
      }),
    ],
    fab: Fab('add'),
  });
}

function buildNotesEmpty() {
  return Screen({
    name: 'Notes / Empty', navIndex: 0,
    appBar: AppBar('Notes', { actions: ['delete', 'grid_view', 'more_vert'] }),
    justify: 'CENTER', align: 'CENTER', px: 32, gap: 0,
    children: [
      Frame({
        name: 'EmptyState', layout: 'V', gap: 0, align: 'CENTER', w: DEVICE.w - 64,
        children: [
          Frame({ name: 'IconHalo', padding: 20, radius: 999, layout: 'H', fill: S.primaryContainer,
                  fillOpacity: 0.5, children: [Icon('note_alt', 48, S.primary)] }),
          Gap(16),
          Text('No notes yet', { style: 'titleMedium', weight: 700, tracking: 0, color: S.onSurface }),
          Gap(6),
          Text('Capture your thoughts, ideas, checklists, and memories all in one place.', {
            style: 'bodyMedium', tracking: 0, color: S.onSurfaceVariant, align: 'CENTER', w: DEVICE.w - 64,
          }),
          Gap(20),
          FilledButton('Create First Note', { icon: 'add' }),
        ],
      }),
    ],
    fab: Fab('add'),
  });
}

function buildNoteEditor() {
  var w = DEVICE.w - 32;
  var toolbarKeys = ['B', 'I', 'U', 'S', 'H1', 'H2', '""', '</>', '1.', '•'];
  return Screen({
    name: 'Notes / Editor',
    appBar: AppBar('', {
      leading: 'arrow_back',
      titleNode: Text('Edit note', { size: 20, weight: 700, line: 28, tracking: -0.3, color: S.onSurface }),
      actions: ['star', 'push_pin', 'more_vert'],
    }),
    gap: 0,
    children: [
      Frame({
        name: 'TitleRow', w: DEVICE.w, px: 16, pt: 12, pb: 4, layout: 'V',
        children: [
          Frame({
            name: 'TitlePill', w: w, h: 52, radius: 26, px: 18, layout: 'H', align: 'CENTER',
            fill: S.surfaceContainerHighest, fillOpacity: 0.4,
            stroke: S.outlineVariant, strokeOpacity: oa(),
            children: [Text('Q3 product roadmap', { size: 18, weight: 700, tracking: -0.2, color: S.onSurface })],
          }),
        ],
      }),
      // flutter_quill toolbar
      Frame({
        name: 'QuillToolbar', w: DEVICE.w, h: 48, layout: 'H', gap: 6, px: 16, align: 'CENTER', clip: true,
        children: toolbarKeys.map(function (k, i) {
          return Frame({
            name: 'Fmt/' + k, w: 34, h: 34, radius: 8, layout: 'H', justify: 'CENTER', align: 'CENTER',
            fill: i === 0 ? S.primaryContainer : S.surfaceContainerHighest,
            fillOpacity: i === 0 ? 1 : 0.5,
            children: [Text(k, { size: 12, weight: 700, color: i === 0 ? S.onPrimaryContainer : S.onSurfaceVariant })],
          });
        }),
      }),
      Frame({
        name: 'Divider', w: DEVICE.w, h: 1, fill: S.outlineVariant, fillOpacity: oa(),
      }),
      Frame({
        name: 'EditorBody', w: DEVICE.w, layout: 'V', gap: 12, px: 16, pt: 16,
        children: [
          Text('Ship the offline sync layer first — everything else depends on it landing cleanly.', {
            style: 'bodyLarge', tracking: 0, color: S.onSurface, w: w,
          }),
          Text('Open questions', { size: 18, weight: 700, tracking: -0.2, color: S.onSurface, w: w }),
          Frame({
            name: 'Bullets', layout: 'V', gap: 8, w: w,
            children: [
              'Who owns the migration plan once Marta rotates off?',
              'Do we need a feature flag, or is the rollout safe behind versioning?',
              'Revisit the onboarding funnel after sync ships, not before.',
            ].map(function (line) {
              return Frame({
                name: 'Bullet', layout: 'H', gap: 10, w: w,
                children: [
                  Frame({ name: 'DotWrap', w: 6, h: 22, layout: 'V', justify: 'CENTER', align: 'CENTER',
                          children: [Frame({ name: 'Dot', w: 6, h: 6, radius: 3, fill: S.onSurfaceVariant })] }),
                  Text(line, { style: 'bodyLarge', tracking: 0, color: S.onSurfaceVariant, w: w - 16 }),
                ],
              });
            }),
          }),
        ],
      }),
      Spacer(),
      Frame({
        name: 'EditorFooter', w: DEVICE.w, h: 56, layout: 'H', gap: 10, px: 16, align: 'CENTER',
        fill: S.surfaceContainerLow,
        children: [
          Text('148 words', { style: 'labelMedium', color: S.onSurfaceVariant }),
          Spacer(),
          Icon('palette', 22, S.onSurfaceVariant),
          Icon('notifications', 22, S.onSurfaceVariant),
          Icon('share', 22, S.onSurfaceVariant),
          Icon('save', 22, S.primary),
        ],
      }),
    ],
  });
}

function buildNoteOptionsSheet() {
  var rows = [
    { icon: 'push_pin', label: 'Unpin note' },
    { icon: 'star', label: 'Remove from favorites' },
    { icon: 'palette', label: 'Change colour' },
    { icon: 'flame', label: 'Set priority' },
    { icon: 'notifications', label: 'Add reminder' },
    { icon: 'copy', label: 'Duplicate' },
    { icon: 'share', label: 'Share' },
    { icon: 'folder', label: 'Archive' },
    { icon: 'delete', label: 'Move to trash', danger: true },
  ];
  return SheetScreen({
    name: 'Notes / Options sheet',
    children: [
      Frame({
        name: 'SheetHead', w: DEVICE.w, px: 20, pt: 4, pb: 12, layout: 'V', gap: 2,
        children: [
          Text('Q3 product roadmap', { style: 'titleMedium', weight: 700, tracking: -0.1, color: S.onSurface }),
          Text('Edited today at 09:12', { style: 'bodySmall', color: S.onSurfaceVariant }),
        ],
      }),
      Frame({ name: 'Divider', w: DEVICE.w, h: 1, fill: S.outlineVariant, fillOpacity: oa() }),
      Frame({
        name: 'Options', w: DEVICE.w, layout: 'V', px: 8, pt: 4,
        children: rows.map(function (r) {
          return Frame({
            name: 'Option/' + r.label, w: DEVICE.w - 16, h: 52, layout: 'H', gap: 16, px: 12, align: 'CENTER',
            children: [
              Icon(r.icon, 22, r.danger ? S.error : S.onSurfaceVariant),
              Text(r.label, { style: 'bodyLarge', tracking: 0, color: r.danger ? S.error : S.onSurface }),
            ],
          });
        }),
      }),
    ],
  });
}

function buildTrashSheet() {
  var trashed = [
    { title: 'Old standup notes', when: 'Deleted 2 days ago' },
    { title: 'Draft — reply to landlord', when: 'Deleted 5 days ago' },
    { title: 'Untitled', when: 'Deleted 1 week ago' },
  ];
  return SheetScreen({
    name: 'Notes / Trash sheet',
    children: [
      Frame({
        name: 'SheetHead', w: DEVICE.w, px: 20, pt: 4, pb: 12, layout: 'H', align: 'CENTER',
        children: [
          Icon('delete', 22, S.onSurface),
          Gap(10, true),
          Text('Trash', { style: 'titleLarge', weight: 700, tracking: -0.2, color: S.onSurface }),
          Spacer(),
          Chip('Empty trash', { icon: 'delete', fill: S.errorContainer, color: S.onErrorContainer, h: 36, px: 12 }),
        ],
      }),
      Frame({ name: 'Divider', w: DEVICE.w, h: 1, fill: S.outlineVariant, fillOpacity: oa() }),
      Frame({
        name: 'TrashList', w: DEVICE.w, layout: 'V', gap: 10, px: 16, pt: 12,
        children: trashed.map(function (t) {
          return Card({
            name: 'Trashed/' + t.title, w: DEVICE.w - 32, layout: 'H', gap: 12, padding: 14, align: 'CENTER',
            children: [
              GROW(Frame({
                name: 'Labels', layout: 'V', gap: 2,
                children: [
                  Text(t.title, { style: 'bodyLarge', weight: 600, tracking: 0, color: S.onSurface }),
                  Text(t.when, { style: 'labelSmall', color: S.onSurfaceVariant }),
                ],
              })),
              Icon('restore', 22, S.primary),
              Icon('delete', 22, S.error),
            ],
          });
        }),
      }),
    ],
  });
}
