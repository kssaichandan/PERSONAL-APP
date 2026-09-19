// =============================================================================
// Icon library
// -----------------------------------------------------------------------------
// Outlined 24x24 glyphs matching the Material Symbols the app uses. These are
// authored geometrically rather than lifted from Google's font, so they read as
// the same icon at the same optical weight without shipping third-party path
// data. `{C}` marks a spot that needs the resolved colour as a fill.
// =============================================================================

var ICONS = {
  // structure / navigation
  description:  '<path d="M6.5 3h7l5 5v13h-12z"/><path d="M13.5 3v5h5"/><path d="M9 12.5h6M9 16h6M9 19h4"/>',
  note_alt:     '<path d="M6.5 3h7l5 5v13h-12z"/><path d="M13.5 3v5h5"/><path d="M9 13h6M9 16.5h4"/>',
  check_circle: '<circle cx="12" cy="12" r="8.5"/><path d="M8.2 12.3l2.8 2.8 5-5.4"/>',
  checklist:    '<path d="M3.5 7l2 2 3.5-3.5M3.5 16l2 2 3.5-3.5M12 7.5h8.5M12 16.5h8.5"/>',
  calendar:     '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 9.8h17M8 3v3.6M16 3v3.6"/><circle cx="8.5" cy="13.8" r="1" fill="{C}" stroke="none"/><circle cx="12" cy="13.8" r="1" fill="{C}" stroke="none"/><circle cx="15.5" cy="13.8" r="1" fill="{C}" stroke="none"/>',
  calculate:    '<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M7.5 7.5h9M8 12.5h3M13 12.5h3M8 16.5h3M13 16.5h3"/>',
  hourglass:    '<path d="M7 3h10M7 21h10M7.8 3v3.4L12 11l4.2-4.6V3M7.8 21v-3.4L12 13l4.2 4.6V21"/>',
  settings:     '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.6v2.6M12 18.8v2.6M21.4 12h-2.6M5.2 12H2.6M18.6 5.4l-1.8 1.8M7.2 16.8l-1.8 1.8M18.6 18.6l-1.8-1.8M7.2 7.2L5.4 5.4"/>',
  dashboard:    '<rect x="3.5" y="3.5" width="7.5" height="7.5" rx="1.6"/><rect x="13" y="3.5" width="7.5" height="7.5" rx="1.6"/><rect x="3.5" y="13" width="7.5" height="7.5" rx="1.6"/><rect x="13" y="13" width="7.5" height="7.5" rx="1.6"/>',

  // actions
  add:          '<path d="M12 5v14M5 12h14"/>',
  add_circle:   '<circle cx="12" cy="12" r="8.5"/><path d="M12 8.2v7.6M8.2 12h7.6"/>',
  close:        '<path d="M6.2 6.2l11.6 11.6M17.8 6.2L6.2 17.8"/>',
  check:        '<path d="M4.5 12.6l5 5L19.5 6.8"/>',
  done_all:     '<path d="M2 12.6l3.8 3.8 7.2-7.4M8.8 12.6l3.8 3.8 8.6-8.8"/>',
  search:       '<circle cx="11" cy="11" r="6.6"/><path d="M15.9 15.9L21 21"/>',
  edit:         '<path d="M4 20l.9-4.4L16.3 4.2l3.5 3.5L8.4 19.1z"/><path d="M14.6 5.9l3.5 3.5"/>',
  delete:       '<path d="M4.8 6.8h14.4M10 6.8V4.4h4v2.4M6.6 6.8L7.6 20h8.8l1-13.2"/>',
  copy:         '<rect x="8" y="3" width="13" height="15" rx="2.5"/><path d="M5 6.6v12.9A1.5 1.5 0 0 0 6.5 21H16"/>',
  share:        '<circle cx="18" cy="5.6" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="18.4" r="2.6"/><path d="M8.3 10.7l7.4-3.8M8.3 13.3l7.4 3.8"/>',
  upload:       '<path d="M12 16.5V4M7 9l5-5 5 5M4 19.5h16"/>',
  download:     '<path d="M12 4v12.5M7 11.5l5 5 5-5M4 20h16"/>',
  refresh:      '<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v5h-5"/>',
  replay:       '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v5h5"/>',
  restore:      '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v5h5"/><circle cx="12" cy="12" r="2.2"/>',
  tune:         '<path d="M4 7.5h9M19 7.5h1.5M4 16.5h4.5M14.5 16.5h6"/><circle cx="16" cy="7.5" r="2.4"/><circle cx="11.5" cy="16.5" r="2.4"/>',
  sort:         '<path d="M4 7h16M6.5 12h11M9.5 17h5"/>',

  // indicators
  star:         '<path d="M12 3.2l2.7 6 6.5.6-4.9 4.3 1.5 6.4L12 17.1 6.2 20.5l1.5-6.4L2.8 9.8l6.5-.6z"/>',
  push_pin:     '<path d="M9 3.2h6l-.9 6.8 3.9 2.9v2H6v-2l3.9-2.9z"/><path d="M12 15v5.8"/>',
  flame:        '<path d="M12 2.6c0 4-4.2 5.6-4.2 9.9a4.2 4.2 0 0 0 8.4 0c0-2.3-1.5-3.7-1.5-3.7 0 1.9-1.1 2.8-1.1 2.8.7-3-1.6-6.3-1.6-9z"/>',
  trophy:       '<path d="M7.8 4h8.4v5.8a4.2 4.2 0 0 1-8.4 0z"/><path d="M7.8 5.6H4.8v1.5a3.2 3.2 0 0 0 3 3.2M16.2 5.6h3v1.5a3.2 3.2 0 0 1-3 3.2"/><path d="M12 14v3.2M8.6 20.2h6.8"/>',
  insights:     '<path d="M4 17.2l5.2-6.2 3.9 3.5L20 6.4"/><circle cx="20" cy="6.4" r="1.7" fill="{C}" stroke="none"/>',
  bolt:         '<path d="M13.2 2.4L5.4 13.2h5.6l-.9 8.4 7.9-11.2h-5.6z"/>',
  arrow_down:   '<path d="M12 4.2v15.6M6.2 14l5.8 5.8L17.8 14"/>',
  notifications:'<path d="M18 16.2v-5.7a6 6 0 0 0-12 0v5.7l-1.6 2h15.2z"/><path d="M9.9 20.8a2.3 2.3 0 0 0 4.2 0"/>',
  notif_active: '<path d="M18 16.2v-5.7a6 6 0 0 0-12 0v5.7l-1.6 2h15.2z"/><path d="M9.9 20.8a2.3 2.3 0 0 0 4.2 0"/><path d="M2.6 8.2A6.4 6.4 0 0 1 4.8 3.6M21.4 8.2a6.4 6.4 0 0 0-2.2-4.6"/>',
  info:         '<circle cx="12" cy="12" r="8.5"/><path d="M12 11.2v5.4"/><circle cx="12" cy="7.9" r="1.1" fill="{C}" stroke="none"/>',
  warning:      '<path d="M12 3.6L21.4 20H2.6z"/><path d="M12 9.6V14"/><circle cx="12" cy="17" r="1.1" fill="{C}" stroke="none"/>',
  error:        '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.4v5.4"/><circle cx="12" cy="16.4" r="1.1" fill="{C}" stroke="none"/>',

  // chevrons / arrows
  chevron_left: '<path d="M15 4.8L8 12l7 7.2"/>',
  chevron_right:'<path d="M9 4.8L16 12l-7 7.2"/>',
  arrow_back:   '<path d="M20 12H4M10 5.8L4 12l6 6.2"/>',
  expand_more:  '<path d="M5.5 9l6.5 6.5L18.5 9"/>',
  more_vert:    '<circle cx="12" cy="5" r="1.7" fill="{C}" stroke="none"/><circle cx="12" cy="12" r="1.7" fill="{C}" stroke="none"/><circle cx="12" cy="19" r="1.7" fill="{C}" stroke="none"/>',

  // feature-specific
  palette:      '<path d="M12 3.2a8.8 8.8 0 0 0 0 17.6c1.7 0 2.1-1.1 1.4-2-.7-1.1.1-2.3 1.4-2.3H17a4 4 0 0 0 4-4c0-4.1-4-6.1-9-6.1z"/><circle cx="7.9" cy="11.6" r="1.1" fill="{C}" stroke="none"/><circle cx="10.3" cy="7.7" r="1.1" fill="{C}" stroke="none"/><circle cx="15" cy="7.9" r="1.1" fill="{C}" stroke="none"/>',
  science:      '<path d="M9.4 3v6.6L4.7 18a2 2 0 0 0 1.8 3h11a2 2 0 0 0 1.8-3l-4.7-8.4V3"/><path d="M7.9 3h8.2M7.4 14.2h9.2"/>',
  functions:    '<path d="M18 4H7l6 8-6 8h11"/>',
  clock:        '<circle cx="12" cy="12" r="8.5"/><path d="M12 6.8V12l3.6 2.2"/>',
  timer:        '<circle cx="12" cy="13.6" r="7.6"/><path d="M12 9.6v4M9.4 2.6h5.2M19 6.2l1.4-1.4"/>',
  today:        '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 9.8h17M8 3v3.6M16 3v3.6"/><rect x="7" y="12.4" width="4.6" height="4" rx="1" fill="{C}" stroke="none"/>',
  date_range:   '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 9.8h17M8 3v3.6M16 3v3.6M7 13.4h10M7 17h6"/>',
  flag:         '<path d="M6 21V3.4"/><path d="M6 4.2h12l-2.4 4 2.4 4H6"/>',
  rocket:       '<path d="M12 2.4c3 2.6 4.6 6.1 4.6 9.7L14 15.6h-4l-2.6-3.5c0-3.6 1.6-7.1 4.6-9.7z"/><path d="M10 15.6L7.8 20.6l4.2-2 4.2 2-2.2-5"/><circle cx="12" cy="10" r="1.7"/>',
  sparkle:      '<path d="M11 2.8l1.7 5.1 5.1 1.7-5.1 1.7L11 16.4 9.3 11.3 4.2 9.6l5.1-1.7z"/><path d="M18.4 15l.9 2.5 2.5.9-2.5.9-.9 2.5-.9-2.5-2.5-.9 2.5-.9z"/>',
  person:       '<circle cx="12" cy="8" r="3.8"/><path d="M4.6 20.4a7.4 7.4 0 0 1 14.8 0"/>',
  work:         '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8.5 7V5.2A1.6 1.6 0 0 1 10.1 3.6h3.8A1.6 1.6 0 0 1 15.5 5.2V7"/>',
  code:         '<path d="M9 6.8L4 12l5 5.2M15 6.8L20 12l-5 5.2"/>',
  article:      '<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M8 9h8M8 13h8M8 17h5"/>',
  grid_view:    '<rect x="3.5" y="3.5" width="7.5" height="7.5" rx="1.6"/><rect x="13" y="3.5" width="7.5" height="7.5" rx="1.6"/><rect x="3.5" y="13" width="7.5" height="7.5" rx="1.6"/><rect x="13" y="13" width="7.5" height="7.5" rx="1.6"/>',
  view_list:    '<path d="M8.5 6.5h12M8.5 12h12M8.5 17.5h12"/><circle cx="4.6" cy="6.5" r="1.4" fill="{C}" stroke="none"/><circle cx="4.6" cy="12" r="1.4" fill="{C}" stroke="none"/><circle cx="4.6" cy="17.5" r="1.4" fill="{C}" stroke="none"/>',
  fitness:      '<path d="M3 9.2v5.6M6.2 6.8v10.4M17.8 6.8v10.4M21 9.2v5.6M6.2 12h11.6"/>',
  book:         '<path d="M4 4.6A2 2 0 0 1 6 3h13v15.6H6a2 2 0 0 0-2 2z"/><path d="M4 18.6A2 2 0 0 1 6 17.2h13"/>',
  water_drop:   '<path d="M12 3.2s-6.4 7.4-6.4 11.3a6.4 6.4 0 0 0 12.8 0C18.4 10.6 12 3.2 12 3.2z"/>',
  visibility:   '<path d="M2.6 12S6.2 5.6 12 5.6 21.4 12 21.4 12 17.8 18.4 12 18.4 2.6 12 2.6 12z"/><circle cx="12" cy="12" r="3.1"/>',
  save:         '<path d="M4 6.6A2.6 2.6 0 0 1 6.6 4H16l4 4v9.4A2.6 2.6 0 0 1 17.4 20H6.6A2.6 2.6 0 0 1 4 17.4z"/><path d="M8 4v5h7V4.6"/><rect x="8" y="13" width="8" height="7" rx="1"/>',
  folder:       '<path d="M3.5 6.4A1.9 1.9 0 0 1 5.4 4.5h3.7l2 2.4h7.5a1.9 1.9 0 0 1 1.9 1.9v9.3a1.9 1.9 0 0 1-1.9 1.9H5.4a1.9 1.9 0 0 1-1.9-1.9z"/>',
  shield:       '<path d="M12 3l7.5 3v6c0 4.4-3.1 8.1-7.5 9.4C7.6 20.1 4.5 16.4 4.5 12V6z"/><path d="M9 12.2l2.2 2.2 4-4.2"/>',
};

function Icon(name, size, color, opts) {
  opts = opts || {};
  var body = ICONS[name];
  if (!body) {
    // A visible placeholder beats a silent hole if a name is ever mistyped.
    body = '<circle cx="12" cy="12" r="8"/>';
  }
  body = body.split('{C}').join(color);
  var weight = opts.weight || 2;
  var svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24">' +
    '<g fill="none" stroke="' + color + '" stroke-width="' + weight + '" stroke-linecap="round" stroke-linejoin="round">' +
    body + '</g></svg>';
  var node = figma.createNodeFromSvg(svg);
  node.name = 'icon/' + name;
  node.fills = [];
  node.clipsContent = false;
  if (opts.opacity !== undefined) node.opacity = opts.opacity;
  return node;
}
