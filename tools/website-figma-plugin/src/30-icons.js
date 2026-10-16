// =============================================================================
// Icons
// -----------------------------------------------------------------------------
// The exact Material Symbols Rounded glyphs the website draws. build.js copies
// their path data from website/js/icons.js into WEB_ICONS at the top of
// code.js, so the boards and the real site can never use different icons.
// =============================================================================

// Icon('star', 24, S.primary, { fill: true })  — `fill` picks the filled variant.
function Icon(name, size, color, opts) {
  opts = opts || {};
  var key = opts.fill && WEB_ICONS[name + '-fill'] ? name + '-fill' : name;
  var d = WEB_ICONS[key];
  if (!d) d = WEB_ICONS['circle']; // a visible placeholder beats a silent hole
  return iconFromPath(d, 'icon/' + name, size, color, opts.opacity);
}

// Habit icons are stored by key in the database; habit/<key> holds the glyph.
function HabitIcon(key, size, color) {
  var d = WEB_ICONS['habit/' + key] || WEB_ICONS['habit/star'];
  return iconFromPath(d, 'icon/habit-' + key, size, color);
}

function iconFromPath(d, name, size, color, opacity) {
  var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size +
    '" viewBox="0 -960 960 960"><path d="' + d + '" fill="' + color + '"/></svg>';
  var node = figma.createNodeFromSvg(svg);
  node.name = name;
  node.fills = [];
  node.clipsContent = false;
  if (opacity !== undefined) node.opacity = opacity;
  return node;
}
