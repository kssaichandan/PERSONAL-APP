// =============================================================================
// Low-fidelity wireframe tokens
// -----------------------------------------------------------------------------
// Deliberately greyscale. A lo-fi wireframe earns its keep by forcing attention
// onto structure, hierarchy and flow; the moment brand colour appears, reviews
// turn into conversations about the colour. Hierarchy here comes from size,
// weight and greyscale value only.
// =============================================================================

var INK        = '#1F2328'; // headings, primary buttons
var GREY_700   = '#5B626B'; // secondary text, active nav
var GREY_500   = '#8B929B'; // placeholder copy bars
var GREY_400   = '#A8AEB6'; // annotation text, muted glyphs
var GREY_300   = '#C9CED4'; // borders, dividers
var GREY_200   = '#E1E4E8'; // filled blocks, inactive chips
var GREY_100   = '#EFF1F3'; // panel surfaces
var GREY_50    = '#F7F8F9'; // page background
var WHITE      = '#FFFFFF';
var ANNOT      = '#7A8290'; // callout rules and numbers

// Viewport presets. Content is laid out against the same 8px grid at each.
var VIEWPORTS = {
  Desktop: { w: 1440, h: 1024 },
  Laptop:  { w: 1280, h: 900 },
  Tablet:  { w: 1024, h: 820 },
};

var GRID = 8;

// Web chrome
var BROWSER_H  = 44;   // fake browser bar, to place the screen in context
var SIDEBAR_W  = 240;  // persistent left navigation
var TOPBAR_H   = 72;   // page title + search + account

// Type ramp. Small, plain, and only four steps — anything finer is fidelity
// this artefact is not supposed to carry.
var T = {
  display: { size: 34, line: 42, weight: 700 },
  title:   { size: 20, line: 28, weight: 700 },
  section: { size: 15, line: 22, weight: 600 },
  body:    { size: 13, line: 20, weight: 400 },
  small:   { size: 11, line: 16, weight: 500 },
};

var R = {
  card: 8,
  control: 6,
  pill: 999,
};

// The six areas of the app, as website sections.
var NAV = [
  { key: 'notes',      label: 'Notes' },
  { key: 'habits',     label: 'Habits' },
  { key: 'calendar',   label: 'Calendar' },
  { key: 'calculator', label: 'Calculator' },
  { key: 'life',       label: 'Life' },
  { key: 'settings',   label: 'Settings' },
];
