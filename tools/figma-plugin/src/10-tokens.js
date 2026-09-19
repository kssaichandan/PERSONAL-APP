// =============================================================================
// Design tokens
// -----------------------------------------------------------------------------
// Mirrors lib/theme/app_theme.dart plus the Material 3 type scale Flutter falls
// back to (the app defines no TextTheme of its own, so the framework default
// applies). Keep these in step with app_theme.dart if the app's tokens move.
// =============================================================================

var DEVICE = { w: 412, h: 915 };          // Pixel-class Android viewport, in dp
var APPBAR_H = 64;                         // M3 small top app bar
var NAVBAR_H = 80;                         // navigationBarTheme.height
var STATUS_H = 28;

var RADIUS = {
  card: 20,      // AppTheme.cardRadius
  sheet: 28,     // AppTheme.sheetRadius
  button: 16,    // AppTheme.buttonRadius
  input: 16,     // AppTheme.inputRadius
  chip: 12,      // AppTheme.chipRadius
  snackBar: 16,  // AppTheme.snackBarRadius
};

// Material 3 2021 type scale.
var TYPE = {
  displayLarge:   { size: 57, line: 64, weight: 400, tracking: -0.25 },
  displayMedium:  { size: 45, line: 52, weight: 400, tracking: 0 },
  displaySmall:   { size: 36, line: 44, weight: 400, tracking: 0 },
  headlineLarge:  { size: 32, line: 40, weight: 400, tracking: 0 },
  headlineMedium: { size: 28, line: 36, weight: 400, tracking: 0 },
  headlineSmall:  { size: 24, line: 32, weight: 400, tracking: 0 },
  titleLarge:     { size: 22, line: 28, weight: 400, tracking: 0 },
  titleMedium:    { size: 16, line: 24, weight: 500, tracking: 0.15 },
  titleSmall:     { size: 14, line: 20, weight: 500, tracking: 0.1 },
  bodyLarge:      { size: 16, line: 24, weight: 400, tracking: 0.5 },
  bodyMedium:     { size: 14, line: 20, weight: 400, tracking: 0.25 },
  bodySmall:      { size: 12, line: 16, weight: 400, tracking: 0.4 },
  labelLarge:     { size: 14, line: 20, weight: 500, tracking: 0.1 },
  labelMedium:    { size: 12, line: 16, weight: 500, tracking: 0.5 },
  labelSmall:     { size: 11, line: 16, weight: 500, tracking: 0.5 },
};

// Outline hairlines are drawn at 40% in light and 35% in dark, matching the
// cardTheme / inputDecorationTheme side colours in app_theme.dart.
function outlineAlpha(isDark) { return isDark ? 0.35 : 0.4; }

// lib/features/calendar.dart — _categoryColor()
function categoryColor(category, isDark) {
  if (category === 'Work') return isDark ? '#64B5F6' : '#1976D2';
  if (category === 'Personal') return isDark ? '#81C784' : '#388E3C';
  if (category === 'Urgent') return isDark ? '#E57373' : '#D32F2F';
  return null; // General falls through to colorScheme.primary
}

// lib/features/notes.dart — _NoteCard.priorityTone() and its badge fills
function priorityTone(priority, isDark) {
  if (priority === 3) return isDark ? '#FF8A80' : '#B71C1C';
  if (priority === 2) return isDark ? '#FFB74D' : '#8F5200';
  return isDark ? '#4DD0E1' : '#006978';
}
function priorityFill(priority, isDark) {
  if (priority === 3) return isDark ? '#5C1D1D' : '#FFEBEE';
  if (priority === 2) return isDark ? '#5C3A1D' : '#FFF3E0';
  return isDark ? '#1D4A5C' : '#E0F7FA';
}
function priorityBorder(priority) {
  if (priority === 3) return '#E53935';
  if (priority === 2) return '#FB8C00';
  return '#00ACC1';
}
function priorityLabel(priority) {
  return priority === 3 ? 'High' : priority === 2 ? 'Med' : 'Low';
}

var HABIT_COLORS = ['#1E88E5','#1565C0','#0097A7','#00897B','#43A047','#7CB342',
                    '#F9A825','#FFB300','#FF8F00','#E53935','#D81B60','#8E24AA'];
var DEFAULT_HABIT_COLOR = '#1E88E5';
