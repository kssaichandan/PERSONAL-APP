// =============================================================================
// Design tokens
// -----------------------------------------------------------------------------
// Mirrors website/css/app.css. Every number here is the CSS value in px, so a
// measurement taken in Figma is the number written in the stylesheet. Keep
// these in step with app.css if the website's tokens move.
// =============================================================================

var BOARD = { w: 1440, h: 900 };   // desktop viewport the boards are drawn at
var NAV_W = 256;                   // --nav-w, the sidebar
var MAIN_W = BOARD.w - NAV_W;      // the scrolling main column
var PAGE_GUTTER = 28;                   // --gutter
var CONTENT_W = MAIN_W - PAGE_GUTTER * 2;

var RADIUS = { card: 20, sheet: 28, btn: 21, input: 16, chip: 12 };

// The website's font stack is the system UI font; Figma draws it in Inter,
// the closest face Figma ships with every weight the stylesheet uses.
var WEIGHT_MAP = { 400: 400, 500: 500, 550: 500, 600: 600, 650: 600, 700: 700, 750: 700, 800: 800 };

// lib/features/calendar.dart — categories, mirrored in calendar.js catColor()
function categoryColor(category) {
  if (category === 'Work') return IS_DARK ? '#64B5F6' : '#1976D2';
  if (category === 'Personal') return IS_DARK ? '#81C784' : '#388E3C';
  if (category === 'Urgent') return IS_DARK ? '#E57373' : '#D32F2F';
  return S.primary;
}
var CATEGORY_ICON = { General: 'event_note', Work: 'work', Personal: 'person', Urgent: 'warning' };

// website/js/views/notes.js — priorityStyle()
function priorityStyle(p) {
  if (p === 3) return { fg: IS_DARK ? '#FF8A80' : '#B71C1C', bg: IS_DARK ? '#5C1D1D' : '#FFEBEE', border: '#E53935', label: 'High', icon: 'local_fire_department' };
  if (p === 2) return { fg: IS_DARK ? '#FFB74D' : '#8F5200', bg: IS_DARK ? '#5C3A1D' : '#FFF3E0', border: '#FB8C00', label: 'Med', icon: 'bolt' };
  return { fg: IS_DARK ? '#4DD0E1' : '#006978', bg: IS_DARK ? '#1D4A5C' : '#E0F7FA', border: '#00ACC1', label: 'Low', icon: 'arrow_downward' };
}
var PRIORITY_NAMES = ['No Priority', 'Low Priority', 'Medium Priority', 'High Priority'];

var NOTE_COLORS = ['#FFCDD2', '#FFE0B2', '#FFF9C4', '#C8E6C9', '#B2EBF2', '#BBDEFB', '#E1BEE7', '#F8BBD0', '#B2DFDB', '#D7CCC8'];
var HABIT_COLORS = ['#1E88E5', '#1565C0', '#0097A7', '#00897B', '#43A047', '#7CB342', '#F9A825', '#FFB300', '#FF8F00', '#E53935', '#D81B60', '#8E24AA'];
var ACCENTS = ['#2196F3', '#3F51B5', '#009688', '#00BCD4', '#4CAF50', '#8BC34A', '#FFC107', '#FF9800',
               '#FF5722', '#F44336', '#E91E63', '#9C27B0', '#673AB7', '#795548', '#607D8B', '#03A9F4'];
