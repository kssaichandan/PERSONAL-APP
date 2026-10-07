// GENERATED FILE — do not edit directly.
// Built from figma/src/*.js by `node figma/build.js`.
// Sources, in order: 00-m3.js, 10-tokens.js, 20-helpers.js, 30-icons.js, 40-components.js, 50-notes.js, 51-habits.js, 52-calendar.js, 53-calculator.js, 54-life.js, 55-settings.js, 56-onboarding.js, 80-fidelity.js, 90-main.js

// =============================================================================
// SOURCE: src/00-m3.js
// =============================================================================

// =============================================================================
// Material 3 colour engine
// -----------------------------------------------------------------------------
// An independent implementation of the CAM16 / HCT pipeline that Flutter's
// `ColorScheme.fromSeed` runs through `material_color_utilities`. Given a seed
// colour it reproduces the same tonal palettes and the same role mapping, so a
// frame drawn by this plugin carries the colours the running app would.
//
// The app calls `ColorScheme.fromSeed(seedColor: ..., brightness: ...)`, which
// on Flutter 3.22+ resolves to the `tonalSpot` dynamic scheme. That variant
// fixes palette chroma at 36 / 16 / 24 / 6 / 8 rather than deriving it from the
// seed, which is why a vivid seed still yields a calm neutral surface.
// =============================================================================

// --- sRGB <-> XYZ ------------------------------------------------------------

var SRGB_TO_XYZ = [
  [0.41233895, 0.35762064, 0.18051042],
  [0.2126, 0.7152, 0.0722],
  [0.01932141, 0.11916382, 0.95034478],
];

var XYZ_TO_SRGB = [
  [3.2413774792388685, -1.5376652402851851, -0.49885366846268053],
  [-0.9691452513005321, 1.8758853451067872, 0.04156585616912061],
  [0.05562093689691305, -0.20395524564742123, 1.0571799111220335],
];

var WHITE_POINT_D65 = [95.047, 100.0, 108.883];

function matMul(row, matrix) {
  return [
    row[0] * matrix[0][0] + row[1] * matrix[0][1] + row[2] * matrix[0][2],
    row[0] * matrix[1][0] + row[1] * matrix[1][1] + row[2] * matrix[1][2],
    row[0] * matrix[2][0] + row[1] * matrix[2][1] + row[2] * matrix[2][2],
  ];
}

// 8-bit sRGB channel -> linear, on material's 0..100 scale.
function linearized(rgb8) {
  var normalized = rgb8 / 255.0;
  if (normalized <= 0.040449936) return (normalized / 12.92) * 100.0;
  return Math.pow((normalized + 0.055) / 1.055, 2.4) * 100.0;
}

// linear (0..100) -> 8-bit sRGB channel.
function delinearized(rgbLinear) {
  var normalized = rgbLinear / 100.0;
  var delin;
  if (normalized <= 0.0031308) delin = normalized * 12.92;
  else delin = 1.055 * Math.pow(normalized, 1.0 / 2.4) - 0.055;
  return Math.max(0, Math.min(255, Math.round(delin * 255.0)));
}

function labF(t) {
  var e = 216.0 / 24389.0;
  var kappa = 24389.0 / 27.0;
  if (t > e) return Math.pow(t, 1.0 / 3.0);
  return (kappa * t + 16.0) / 116.0;
}

function labInvf(ft) {
  var e = 216.0 / 24389.0;
  var kappa = 24389.0 / 27.0;
  var ft3 = ft * ft * ft;
  if (ft3 > e) return ft3;
  return (116.0 * ft - 16.0) / kappa;
}

// L* is a pure function of Y, which is what makes tone exactly solvable below.
function yFromLstar(lstar) {
  return 100.0 * labInvf((lstar + 16.0) / 116.0);
}

function lstarFromY(y) {
  return 116.0 * labF(y / 100.0) - 16.0;
}

function argbFromRgb(r, g, b) {
  return ((255 << 24) | ((r & 255) << 16) | ((g & 255) << 8) | (b & 255)) >>> 0;
}

function redFromArgb(argb) { return (argb >> 16) & 255; }
function greenFromArgb(argb) { return (argb >> 8) & 255; }
function blueFromArgb(argb) { return argb & 255; }

function xyzFromArgb(argb) {
  return matMul(
    [linearized(redFromArgb(argb)), linearized(greenFromArgb(argb)), linearized(blueFromArgb(argb))],
    SRGB_TO_XYZ
  );
}

// A neutral grey at the requested tone; used when chroma is unreachable.
function argbFromLstar(lstar) {
  var component = delinearized(yFromLstar(lstar));
  return argbFromRgb(component, component, component);
}

function sanitizeDegrees(degrees) {
  degrees = degrees % 360.0;
  if (degrees < 0) degrees += 360.0;
  return degrees;
}

// --- CAM16 viewing conditions ------------------------------------------------

function makeViewingConditions() {
  var whitePoint = WHITE_POINT_D65;
  var adaptingLuminance = (200.0 / Math.PI) * yFromLstar(50.0) / 100.0;
  var backgroundLstar = 50.0;
  var surround = 2.0;

  var rW = whitePoint[0] * 0.401288 + whitePoint[1] * 0.650173 + whitePoint[2] * -0.051461;
  var gW = whitePoint[0] * -0.250268 + whitePoint[1] * 1.204414 + whitePoint[2] * 0.045854;
  var bW = whitePoint[0] * -0.002079 + whitePoint[1] * 0.048952 + whitePoint[2] * 0.953127;

  var f = 0.8 + surround / 10.0;
  var c = f >= 0.9
    ? 0.59 + (0.69 - 0.59) * ((f - 0.9) * 10.0)
    : 0.525 + (0.59 - 0.525) * ((f - 0.8) * 10.0);
  var d = 1.0 - (1.0 / 3.6) * Math.exp((-adaptingLuminance - 42.0) / 92.0);
  d = d > 1.0 ? 1.0 : (d < 0.0 ? 0.0 : d);
  var nc = f;

  var rgbD = [
    d * (100.0 / rW) + 1.0 - d,
    d * (100.0 / gW) + 1.0 - d,
    d * (100.0 / bW) + 1.0 - d,
  ];

  var k = 1.0 / (5.0 * adaptingLuminance + 1.0);
  var k4 = k * k * k * k;
  var k4F = 1.0 - k4;
  var fl = k4 * adaptingLuminance + 0.1 * k4F * k4F * Math.pow(5.0 * adaptingLuminance, 1.0 / 3.0);

  var n = yFromLstar(backgroundLstar) / whitePoint[1];
  var z = 1.48 + Math.sqrt(n);
  var nbb = 0.725 / Math.pow(n, 0.2);
  var ncb = nbb;

  var rgbAFactors = [
    Math.pow((fl * rgbD[0] * rW) / 100.0, 0.42),
    Math.pow((fl * rgbD[1] * gW) / 100.0, 0.42),
    Math.pow((fl * rgbD[2] * bW) / 100.0, 0.42),
  ];
  var rgbA = [
    (400.0 * rgbAFactors[0]) / (rgbAFactors[0] + 27.13),
    (400.0 * rgbAFactors[1]) / (rgbAFactors[1] + 27.13),
    (400.0 * rgbAFactors[2]) / (rgbAFactors[2] + 27.13),
  ];
  var aw = ((40.0 * rgbA[0] + 20.0 * rgbA[1] + rgbA[2]) / 20.0) * nbb;

  return { n: n, aw: aw, nbb: nbb, ncb: ncb, c: c, nc: nc, rgbD: rgbD, fl: fl,
           flRoot: Math.pow(fl, 0.25), z: z };
}

var VC = makeViewingConditions();

// --- forward: ARGB -> HCT ----------------------------------------------------

function cam16FromXyz(x, y, z) {
  var rC = 0.401288 * x + 0.650173 * y - 0.051461 * z;
  var gC = -0.250268 * x + 1.204414 * y + 0.045854 * z;
  var bC = -0.002079 * x + 0.048952 * y + 0.953127 * z;

  var rD = VC.rgbD[0] * rC, gD = VC.rgbD[1] * gC, bD = VC.rgbD[2] * bC;

  var rAF = Math.pow((VC.fl * Math.abs(rD)) / 100.0, 0.42);
  var gAF = Math.pow((VC.fl * Math.abs(gD)) / 100.0, 0.42);
  var bAF = Math.pow((VC.fl * Math.abs(bD)) / 100.0, 0.42);

  var rA = (Math.sign(rD) * 400.0 * rAF) / (rAF + 27.13);
  var gA = (Math.sign(gD) * 400.0 * gAF) / (gAF + 27.13);
  var bA = (Math.sign(bD) * 400.0 * bAF) / (bAF + 27.13);

  var a = (11.0 * rA + -12.0 * gA + bA) / 11.0;
  var b = (rA + gA - 2.0 * bA) / 9.0;
  var u = (20.0 * rA + 20.0 * gA + 21.0 * bA) / 20.0;
  var p2 = (40.0 * rA + 20.0 * gA + bA) / 20.0;

  var atanDegrees = (Math.atan2(b, a) * 180.0) / Math.PI;
  var hue = sanitizeDegrees(atanDegrees);
  var hueRadians = (hue * Math.PI) / 180.0;

  var ac = p2 * VC.nbb;
  var J = 100.0 * Math.pow(ac / VC.aw, VC.c * VC.z);

  var huePrime = hue < 20.14 ? hue + 360.0 : hue;
  var eHue = 0.25 * (Math.cos((huePrime * Math.PI) / 180.0 + 2.0) + 3.8);
  var p1 = ((50000.0 / 13.0) * eHue * VC.nc * VC.ncb);
  var t = (p1 * Math.sqrt(a * a + b * b)) / (u + 0.305);
  var alpha = Math.pow(t, 0.9) * Math.pow(1.64 - Math.pow(0.29, VC.n), 0.73);
  var C = alpha * Math.sqrt(J / 100.0);

  return { hue: hue, chroma: C, j: J };
}

function hctFromArgb(argb) {
  var xyz = xyzFromArgb(argb);
  var cam = cam16FromXyz(xyz[0], xyz[1], xyz[2]);
  return { hue: cam.hue, chroma: cam.chroma, tone: lstarFromY(xyz[1]) };
}

// --- inverse: CAM16 (J, C, h) -> XYZ ----------------------------------------

function xyzFromCam16(J, C, h) {
  var hRad = (h * Math.PI) / 180.0;
  var alpha = J === 0.0 ? 0.0 : C / Math.sqrt(J / 100.0);
  var t = Math.pow(alpha / Math.pow(1.64 - Math.pow(0.29, VC.n), 0.73), 1.0 / 0.9);
  var eHue = 0.25 * (Math.cos(hRad + 2.0) + 3.8);
  var ac = VC.aw * Math.pow(J / 100.0, 1.0 / VC.c / VC.z);
  var p1 = eHue * (50000.0 / 13.0) * VC.nc * VC.ncb;
  var p2 = ac / VC.nbb;

  var hSin = Math.sin(hRad), hCos = Math.cos(hRad);
  var gamma = (23.0 * (p2 + 0.305) * t) / (23.0 * p1 + 11.0 * t * hCos + 108.0 * t * hSin);
  var a = gamma * hCos;
  var b = gamma * hSin;

  var rA = (460.0 * p2 + 451.0 * a + 288.0 * b) / 1403.0;
  var gA = (460.0 * p2 - 891.0 * a - 261.0 * b) / 1403.0;
  var bA = (460.0 * p2 - 220.0 * a - 6300.0 * b) / 1403.0;

  function inverseAdapt(component) {
    var base = Math.max(0, (27.13 * Math.abs(component)) / (400.0 - Math.abs(component)));
    return Math.sign(component) * (100.0 / VC.fl) * Math.pow(base, 1.0 / 0.42);
  }

  var rC = inverseAdapt(rA), gC = inverseAdapt(gA), bC = inverseAdapt(bA);
  var rF = rC / VC.rgbD[0], gF = gC / VC.rgbD[1], bF = bC / VC.rgbD[2];

  var x = 1.86206786 * rF - 1.01125463 * gF + 0.14918677 * bF;
  var y = 0.38752654 * rF + 0.62144744 * gF - 0.00897398 * bF;
  var z = -0.01584150 * rF - 0.03412294 * gF + 1.04996444 * bF;
  return [x, y, z];
}

// --- HCT -> ARGB -------------------------------------------------------------
//
// Y (and therefore tone) rises monotonically with J at fixed hue and chroma, so
// the lightness half is solved exactly by bisecting J. Only chroma can be
// unreachable in sRGB, so that half bisects downward for the most saturated
// value the gamut still holds. Together they hit the requested tone exactly and
// give up only the chroma that no sRGB colour could have carried.

function linrgbFromXyz(xyz) {
  return matMul(xyz, XYZ_TO_SRGB);
}

function inGamut(linrgb) {
  for (var i = 0; i < 3; i++) {
    if (linrgb[i] < -0.02 || linrgb[i] > 100.02) return false;
  }
  return true;
}

function solveJForTone(chroma, hue, targetY) {
  var lo = 0.0, hi = 100.0;
  for (var i = 0; i < 48; i++) {
    var mid = (lo + hi) / 2.0;
    var xyz = xyzFromCam16(mid, chroma, hue);
    if (xyz[1] < targetY) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2.0;
}

function argbFromHct(hue, chroma, tone) {
  if (chroma < 1.0 || Math.round(tone) <= 0.0 || Math.round(tone) >= 100.0) {
    return argbFromLstar(tone);
  }
  hue = sanitizeDegrees(hue);
  var targetY = yFromLstar(tone);

  var low = 0.0, high = chroma, best = null;
  for (var i = 0; i < 24 && high - low > 0.01; i++) {
    var mid = (low + high) / 2.0;
    var j = solveJForTone(mid, hue, targetY);
    var linrgb = linrgbFromXyz(xyzFromCam16(j, mid, hue));
    if (inGamut(linrgb)) { best = linrgb; low = mid; } else { high = mid; }
  }
  if (best === null) return argbFromLstar(tone);
  return argbFromRgb(delinearized(best[0]), delinearized(best[1]), delinearized(best[2]));
}

// --- tonal palettes and the tonalSpot scheme ---------------------------------

function TonalPalette(hue, chroma) {
  this.hue = hue;
  this.chroma = chroma;
  this.cache = {};
}
TonalPalette.prototype.tone = function (t) {
  if (this.cache[t] === undefined) this.cache[t] = argbFromHct(this.hue, this.chroma, t);
  return this.cache[t];
};

function hexFromArgb(argb) {
  var r = redFromArgb(argb).toString(16).padStart(2, '0');
  var g = greenFromArgb(argb).toString(16).padStart(2, '0');
  var b = blueFromArgb(argb).toString(16).padStart(2, '0');
  return ('#' + r + g + b).toUpperCase();
}

function argbFromHex(hex) {
  var h = hex.replace('#', '');
  if (h.length === 8) h = h.slice(2); // drop an ARGB alpha prefix
  return argbFromRgb(parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16));
}

// Palette chroma values are the tonalSpot constants, not seed-derived.
function buildScheme(seedHex, isDark) {
  var seedHct = hctFromArgb(argbFromHex(seedHex));
  var hue = seedHct.hue;

  var primary = new TonalPalette(hue, 36.0);
  var secondary = new TonalPalette(hue, 16.0);
  var tertiary = new TonalPalette(sanitizeDegrees(hue + 60.0), 24.0);
  var neutral = new TonalPalette(hue, 6.0);
  var neutralVariant = new TonalPalette(hue, 8.0);
  var error = new TonalPalette(25.0, 84.0);

  function t(palette, lightTone, darkTone) {
    return hexFromArgb(palette.tone(isDark ? darkTone : lightTone));
  }

  return {
    primary: t(primary, 40, 80),
    onPrimary: t(primary, 100, 20),
    primaryContainer: t(primary, 90, 30),
    onPrimaryContainer: t(primary, 10, 90),
    inversePrimary: t(primary, 80, 40),

    secondary: t(secondary, 40, 80),
    onSecondary: t(secondary, 100, 20),
    secondaryContainer: t(secondary, 90, 30),
    onSecondaryContainer: t(secondary, 10, 90),

    tertiary: t(tertiary, 40, 80),
    onTertiary: t(tertiary, 100, 20),
    tertiaryContainer: t(tertiary, 90, 30),
    onTertiaryContainer: t(tertiary, 10, 90),

    error: t(error, 40, 80),
    onError: t(error, 100, 20),
    errorContainer: t(error, 90, 30),
    onErrorContainer: t(error, 10, 90),

    surface: t(neutral, 98, 6),
    onSurface: t(neutral, 10, 90),
    surfaceDim: t(neutral, 87, 6),
    surfaceBright: t(neutral, 98, 24),
    surfaceContainerLowest: t(neutral, 100, 4),
    surfaceContainerLow: t(neutral, 96, 10),
    surfaceContainer: t(neutral, 94, 12),
    surfaceContainerHigh: t(neutral, 92, 17),
    surfaceContainerHighest: t(neutral, 90, 22),
    inverseSurface: t(neutral, 20, 90),
    onInverseSurface: t(neutral, 95, 20),

    surfaceVariant: t(neutralVariant, 90, 30),
    onSurfaceVariant: t(neutralVariant, 30, 80),
    outline: t(neutralVariant, 50, 60),
    outlineVariant: t(neutralVariant, 80, 30),

    shadow: '#000000',
    scrim: '#000000',
    surfaceTint: t(primary, 40, 80),
  };
}


// =============================================================================
// SOURCE: src/10-tokens.js
// =============================================================================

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


// =============================================================================
// SOURCE: src/20-helpers.js
// =============================================================================

// =============================================================================
// Figma scene helpers
// -----------------------------------------------------------------------------
// Thin wrappers over the scene API so the screen builders below read like the
// widget trees they mirror. Auto Layout is used throughout, so the generated
// file stays editable by hand rather than being a grid of frozen coordinates.
// =============================================================================

var FONT = null; // resolved in resolveFonts()

// Figma ships Inter and Roboto. Roboto is what the app actually renders on
// Android, but Figma's cut has no Semi Bold, so the 600-weight text the app
// uses would round down. Prefer Roboto when its full range loads, else Inter.
function resolveFonts() {
  var families = [
    { family: 'Roboto', map: { 400: 'Regular', 500: 'Medium', 600: 'Medium', 700: 'Bold', 800: 'Bold', 900: 'Black' } },
    { family: 'Inter',  map: { 400: 'Regular', 500: 'Medium', 600: 'Semi Bold', 700: 'Bold', 800: 'Bold', 900: 'Black' } },
  ];

  function attempt(index) {
    if (index >= families.length) {
      return Promise.reject(new Error('Neither Roboto nor Inter could be loaded in this file.'));
    }
    var candidate = families[index];
    var styles = [];
    for (var key in candidate.map) {
      if (styles.indexOf(candidate.map[key]) === -1) styles.push(candidate.map[key]);
    }
    return Promise.all(styles.map(function (style) {
      return figma.loadFontAsync({ family: candidate.family, style: style });
    })).then(function () {
      FONT = candidate;
      return candidate;
    }).catch(function () {
      return attempt(index + 1);
    });
  }
  return attempt(0);
}

function fontFor(weight) {
  var w = weight || 400;
  var style = FONT.map[w] || FONT.map[400];
  return { family: FONT.family, style: style };
}

function hexToRgb(hex) {
  var h = String(hex).replace('#', '');
  if (h.length === 8) h = h.slice(2);
  return {
    r: parseInt(h.slice(0, 2), 16) / 255,
    g: parseInt(h.slice(2, 4), 16) / 255,
    b: parseInt(h.slice(4, 6), 16) / 255,
  };
}

function solid(hex, opacity) {
  return { type: 'SOLID', color: hexToRgb(hex), opacity: opacity === undefined ? 1 : opacity };
}

// Alpha-aware variant, for scrims and the colour picker's value shade.
function gradientA(fromHex, toHex, fromA, toA, diagonal) {
  var transform = diagonal
    ? [[0.7, 0.7, 0], [-0.7, 0.7, 0.5]]
    : [[0, 1, 0], [-1, 0, 1]];
  return {
    type: 'GRADIENT_LINEAR',
    gradientTransform: transform,
    gradientStops: [
      { position: 0, color: Object.assign({}, hexToRgb(fromHex), { a: fromA }) },
      { position: 1, color: Object.assign({}, hexToRgb(toHex), { a: toA }) },
    ],
  };
}

function gradient(fromHex, toHex, diagonal) {
  // Figma expresses gradients as a transform; this is the topLeft -> bottomRight
  // and top -> bottom pair the app uses via LinearGradient.
  var transform = diagonal
    ? [[0.7, 0.7, 0], [-0.7, 0.7, 0.5]]
    : [[0, 1, 0], [-1, 0, 1]];
  return {
    type: 'GRADIENT_LINEAR',
    gradientTransform: transform,
    gradientStops: [
      { position: 0, color: Object.assign({}, hexToRgb(fromHex), { a: 1 }) },
      { position: 1, color: Object.assign({}, hexToRgb(toHex), { a: 1 }) },
    ],
  };
}

function shadow(hex, alpha, blur, dy, spread) {
  return {
    type: 'DROP_SHADOW',
    color: Object.assign({}, hexToRgb(hex), { a: alpha }),
    offset: { x: 0, y: dy === undefined ? 2 : dy },
    radius: blur === undefined ? 8 : blur,
    spread: spread || 0,
    visible: true,
    blendMode: 'NORMAL',
  };
}

// --- child sizing descriptors ------------------------------------------------
// Applied after appendChild, because Figma rejects layout sizing on a node that
// is not yet inside an Auto Layout parent.

function FILL(node) { return { __desc: true, node: node, stretch: true }; }
function GROW(node) { return { __desc: true, node: node, grow: true }; }
function BOTH(node) { return { __desc: true, node: node, stretch: true, grow: true }; }

function appendChildren(parent, children) {
  (children || []).forEach(function (child) {
    if (!child) return;
    var node = child.__desc ? child.node : child;
    parent.appendChild(node);
    if (child.__desc) {
      if (child.stretch) node.layoutAlign = 'STRETCH';
      if (child.grow) node.layoutGrow = 1;
    }
  });
}

function pad(o) {
  var all = o.padding || 0;
  return {
    l: o.pl !== undefined ? o.pl : (o.px !== undefined ? o.px : all),
    r: o.pr !== undefined ? o.pr : (o.px !== undefined ? o.px : all),
    t: o.pt !== undefined ? o.pt : (o.py !== undefined ? o.py : all),
    b: o.pb !== undefined ? o.pb : (o.py !== undefined ? o.py : all),
  };
}

function Frame(o) {
  o = o || {};
  var f = figma.createFrame();
  f.name = o.name || 'Frame';
  f.fills = o.fill ? [typeof o.fill === 'string' ? solid(o.fill, o.fillOpacity) : o.fill] : [];

  if (o.layout) {
    f.layoutMode = o.layout === 'H' ? 'HORIZONTAL' : 'VERTICAL';
    f.itemSpacing = o.gap || 0;
    var p = pad(o);
    f.paddingLeft = p.l; f.paddingRight = p.r; f.paddingTop = p.t; f.paddingBottom = p.b;
    f.primaryAxisSizingMode = o.w && o.layout === 'H' ? 'FIXED' : (o.h && o.layout === 'V' ? 'FIXED' : 'AUTO');
    f.counterAxisSizingMode = o.layout === 'H' ? (o.h ? 'FIXED' : 'AUTO') : (o.w ? 'FIXED' : 'AUTO');
    if (o.justify) f.primaryAxisAlignItems = o.justify;
    if (o.align) f.counterAxisAlignItems = o.align;
    if (o.wrap) f.layoutWrap = 'WRAP';
  }

  appendChildren(f, o.children);

  if (o.w !== undefined || o.h !== undefined) {
    f.resize(o.w !== undefined ? o.w : f.width, o.h !== undefined ? o.h : f.height);
    if (o.layout) {
      if (o.w !== undefined) {
        if (o.layout === 'H') f.primaryAxisSizingMode = 'FIXED'; else f.counterAxisSizingMode = 'FIXED';
      }
      if (o.h !== undefined) {
        if (o.layout === 'H') f.counterAxisSizingMode = 'FIXED'; else f.primaryAxisSizingMode = 'FIXED';
      }
    }
  }

  if (o.radius !== undefined) f.cornerRadius = o.radius;
  if (o.radiusTop !== undefined) {
    f.topLeftRadius = o.radiusTop; f.topRightRadius = o.radiusTop;
    f.bottomLeftRadius = 0; f.bottomRightRadius = 0;
  }
  if (o.stroke) {
    f.strokes = [solid(o.stroke, o.strokeOpacity)];
    f.strokeWeight = o.strokeWeight || 1;
    f.strokeAlign = 'INSIDE';
  }
  if (o.strokeTop) {
    f.strokes = [solid(o.strokeTop, o.strokeOpacity)];
    f.strokeWeight = 0;
    f.strokeTopWeight = o.strokeWeight || 1;
    f.strokeAlign = 'INSIDE';
  }
  if (o.effects) f.effects = o.effects;
  f.clipsContent = o.clip !== false;
  if (o.opacity !== undefined) f.opacity = o.opacity;
  return f;
}

function Text(chars, o) {
  o = o || {};
  var scale = o.style ? TYPE[o.style] : null;
  var size = o.size !== undefined ? o.size : (scale ? scale.size : 14);
  var weight = o.weight !== undefined ? o.weight : (scale ? scale.weight : 400);

  var t = figma.createText();
  t.fontName = fontFor(weight);
  t.characters = String(chars);
  t.fontSize = size;

  var line = o.line !== undefined ? o.line : (scale ? scale.line : null);
  if (line) t.lineHeight = { value: line, unit: 'PIXELS' };

  var tracking = o.tracking !== undefined ? o.tracking : (scale ? scale.tracking : 0);
  if (tracking) t.letterSpacing = { value: tracking, unit: 'PIXELS' };

  t.fills = [solid(o.color || '#000000', o.opacity)];
  if (o.align) t.textAlignHorizontal = o.align;
  if (o.w !== undefined) {
    // The resize mode is set *after* the width, so the final state never
    // depends on how resize() treats the mode it found:
    //  - a fixed height (or a single line) is a fixed box that truncates with
    //    an ellipsis, like the app's maxLines + TextOverflow.ellipsis. Figma
    //    never grows a fixed box, so untruncated extra lines would spill over
    //    whatever sits below it (the overlap seen on Notes / Grid);
    //  - otherwise the box keeps its width and grows to fit the wrapped text.
    var lineH = line || size * 1.35;
    var fixed = o.h !== undefined || o.maxLines === 1;
    var limit = o.maxLines || (o.h !== undefined ? Math.max(1, Math.floor(o.h / lineH + 0.001)) : 0);
    t.resize(o.w, t.height);
    t.textAutoResize = fixed ? 'NONE' : 'HEIGHT';
    if (fixed) t.resize(o.w, o.h !== undefined ? o.h : lineH * limit);
    if (limit) {
      t.textTruncation = 'ENDING';
      t.maxLines = limit;
    }
  } else {
    t.textAutoResize = 'WIDTH_AND_HEIGHT';
  }
  if (o.name) t.name = o.name;
  return t;
}

function Rect(o) {
  var r = figma.createRectangle();
  r.name = o.name || 'Rect';
  r.resize(o.w, o.h);
  r.fills = o.fill ? [typeof o.fill === 'string' ? solid(o.fill, o.fillOpacity) : o.fill] : [];
  if (o.radius !== undefined) r.cornerRadius = o.radius;
  if (o.stroke) {
    r.strokes = [solid(o.stroke, o.strokeOpacity)];
    r.strokeWeight = o.strokeWeight || 1;
    r.strokeAlign = 'INSIDE';
  }
  if (o.effects) r.effects = o.effects;
  return r;
}

function Circle(o) {
  var e = figma.createEllipse();
  e.name = o.name || 'Circle';
  e.resize(o.size, o.size);
  e.fills = o.fill ? [solid(o.fill, o.fillOpacity)] : [];
  if (o.stroke) {
    e.strokes = [solid(o.stroke, o.strokeOpacity)];
    e.strokeWeight = o.strokeWeight || 1;
    e.strokeAlign = 'INSIDE';
  }
  if (o.effects) e.effects = o.effects;
  return e;
}

// A fixed-size spacer; auto-layout gaps cover most cases, this covers the rest.
function Gap(size, horizontal) {
  var f = Frame({ name: 'Gap', w: horizontal ? size : 1, h: horizontal ? 1 : size });
  f.fills = [];
  return f;
}

// Pushes siblings apart inside a horizontal Auto Layout row (Flutter's Spacer).
function Spacer() {
  var f = Frame({ name: 'Spacer', w: 1, h: 1 });
  f.fills = [];
  return GROW(f);
}

// A determinate ring, drawn as an arc, for the habits gauge and life meter.
function Ring(o) {
  var e = figma.createEllipse();
  e.name = o.name || 'Ring';
  e.resize(o.size, o.size);
  e.fills = [];
  e.strokes = [solid(o.color)];
  e.strokeWeight = o.thickness || 6;
  e.arcData = { startingAngle: -Math.PI / 2, endingAngle: -Math.PI / 2 + Math.PI * 2 * o.value, innerRadius: 0 };
  return e;
}


// =============================================================================
// SOURCE: src/30-icons.js
// =============================================================================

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


// =============================================================================
// SOURCE: src/40-components.js
// =============================================================================

// =============================================================================
// Shared chrome and reusable pieces
// -----------------------------------------------------------------------------
// One function per recurring widget in the app, so a screen builder below is
// mostly a list of these rather than a wall of frame properties.
// =============================================================================

var S = null;       // active ColorScheme, set by buildAll()
var IS_DARK = false;

function oa() { return outlineAlpha(IS_DARK); }

// --- device chrome -----------------------------------------------------------

function StatusBar() {
  return Frame({
    name: 'Status bar', w: DEVICE.w, h: STATUS_H, layout: 'H', px: 18, align: 'CENTER',
    fill: S.surface, gap: 6,
    children: [
      Text('9:41', { size: 12, weight: 600, color: S.onSurface }),
      Spacer(),
      Icon('notifications', 12, S.onSurface),
      Text('100%', { size: 11, weight: 500, color: S.onSurface }),
    ],
  });
}

// appBarTheme: surface background, 20/w700 title, onSurface icons.
function AppBar(title, opts) {
  opts = opts || {};
  var leading = opts.leading
    ? [Frame({ name: 'Leading', w: 48, h: 48, layout: 'H', justify: 'CENTER', align: 'CENTER',
               children: [Icon(opts.leading, 24, S.onSurface)] })]
    : [Frame({ name: 'Spacer', w: 8, h: 48 })];

  var actions = (opts.actions || []).map(function (name) {
    return Frame({ name: 'Action', w: 48, h: 48, layout: 'H', justify: 'CENTER', align: 'CENTER',
                   children: [Icon(name, 24, S.onSurface)] });
  });
  if (!actions.length) actions.push(Frame({ name: 'Spacer', w: 8, h: 48 }));

  var titleNode = opts.titleNode || Text(title, {
    size: 20, weight: 700, line: 28, tracking: -0.3, color: S.onSurface,
  });

  return Frame({
    name: 'AppBar', w: DEVICE.w, h: APPBAR_H, layout: 'H', align: 'CENTER', fill: S.surface,
    children: leading.concat([
      GROW(Frame({ name: 'Title', h: 48, layout: 'H', justify: 'CENTER', align: 'CENTER',
                   children: [titleNode] })),
    ]).concat(actions),
  });
}

var NAV_ITEMS = [
  { label: 'Notes', icon: 'description' },
  { label: 'Habits', icon: 'check_circle' },
  { label: 'Calendar', icon: 'calendar' },
  { label: 'Calc', icon: 'calculate' },
  { label: 'Life', icon: 'hourglass' },
  { label: 'Settings', icon: 'settings' },
];

// navigationBarTheme: 80 tall, surfaceContainer, 12dp-radius primaryContainer
// indicator, labels always shown at 11px.
function NavBar(activeIndex) {
  var items = NAV_ITEMS.map(function (item, i) {
    var selected = i === activeIndex;
    var indicator = Frame({
      name: 'Indicator', w: 56, h: 32, radius: 12, layout: 'H', justify: 'CENTER', align: 'CENTER',
      fill: selected ? S.primaryContainer : undefined,
      children: [Icon(item.icon, 24, selected ? S.onPrimaryContainer : S.onSurfaceVariant)],
    });
    return GROW(Frame({
      name: 'Dest/' + item.label, h: 80, layout: 'V', gap: 4, py: 12, justify: 'CENTER', align: 'CENTER',
      children: [
        indicator,
        Text(item.label, {
          size: 11, weight: selected ? 700 : 600, line: 16, tracking: 0,
          color: selected ? S.primary : S.onSurfaceVariant,
        }),
      ],
    }));
  });

  return Frame({
    name: 'NavigationBar', w: DEVICE.w, h: NAVBAR_H, layout: 'H', fill: S.surfaceContainer,
    strokeTop: S.outlineVariant, strokeOpacity: 0.3, strokeWeight: 1,
    children: items,
  });
}

// floatingActionButtonTheme: primaryContainer on a 16dp radius.
function Fab(icon, label) {
  var children = [Icon(icon, 24, S.onPrimaryContainer)];
  if (label) children.push(Text(label, { style: 'labelLarge', weight: 600, color: S.onPrimaryContainer }));
  return Frame({
    name: 'FAB', h: 56, radius: RADIUS.button, layout: 'H', gap: 8, px: label ? 20 : 16,
    justify: 'CENTER', align: 'CENTER', w: label ? undefined : 56,
    fill: S.primaryContainer, effects: [shadow('#000000', 0.18, 8, 3)],
    children: children,
  });
}

// --- surfaces ----------------------------------------------------------------

// cardTheme: surfaceContainerLow, 20dp radius, hairline outlineVariant border.
function Card(o) {
  return Frame({
    name: o.name || 'Card', layout: o.layout || 'V', gap: o.gap || 0,
    padding: o.padding !== undefined ? o.padding : 16,
    pl: o.pl, pr: o.pr, pt: o.pt, pb: o.pb, px: o.px, py: o.py,
    w: o.w, h: o.h, justify: o.justify, align: o.align,
    fill: o.fill !== undefined ? o.fill : S.surfaceContainerLow, fillOpacity: o.fillOpacity,
    radius: o.radius !== undefined ? o.radius : RADIUS.card,
    stroke: o.stroke !== undefined ? o.stroke : S.outlineVariant,
    strokeOpacity: o.strokeOpacity !== undefined ? o.strokeOpacity : oa(),
    strokeWeight: o.strokeWeight, effects: o.effects, children: o.children,
  });
}

// lib/features/settings.dart — _SettingsSectionCard (surface, not container).
function SectionCard(children) {
  return Card({ name: 'SectionCard', w: DEVICE.w - 32, fill: S.surface, layout: 'V', padding: 16,
                children: children });
}

// lib/features/settings.dart — _SectionHeader
function SectionHeader(icon, title) {
  return Frame({
    name: 'SectionHeader', layout: 'H', gap: 10, align: 'CENTER', pl: 4, pb: 12,
    children: [
      Frame({ name: 'IconChip', padding: 6, radius: 10, layout: 'H', fill: S.primary, fillOpacity: 0.12,
              children: [Icon(icon, 18, S.primary)] }),
      Text(String(title).toUpperCase(), {
        style: 'titleSmall', weight: 700, tracking: 1.1, color: S.onSurfaceVariant,
      }),
    ],
  });
}

function ListTile(o) {
  var tileW = o.w || (DEVICE.w - 64);
  var lead = o.icon
    ? [Frame({ name: 'Lead', w: 40, h: 40, layout: 'H', justify: 'CENTER', align: 'CENTER',
               children: [Icon(o.icon, 24, o.iconColor || S.onSurfaceVariant)] })]
    : [];
  var trail = o.trailing ? [o.trailing] : [];

  // The label column takes whatever the leading icon and trailing control
  // leave, so long subtitles wrap inside the tile instead of widening it.
  var trailW = trail.length ? (o.trailing.width || 24) : 0;
  var gaps = 12 * ((lead.length ? 1 : 0) + (trail.length ? 1 : 0));
  var labelW = Math.max(80, tileW - (lead.length ? 40 : 0) - trailW - gaps);

  var texts = [Text(o.title, { style: 'bodyLarge', tracking: 0, color: o.titleColor || S.onSurface, w: labelW })];
  if (o.subtitle) {
    texts.push(Text(o.subtitle, { style: 'bodyMedium', tracking: 0, color: S.onSurfaceVariant, w: labelW }));
  }

  return Frame({
    name: 'ListTile', w: tileW, layout: 'H', gap: 12, align: 'CENTER', py: 8,
    children: lead.concat([
      Frame({ name: 'Labels', w: labelW, layout: 'V', gap: 2, children: texts }),
    ]).concat(trail),
  });
}

// M3 switch: 52x32 track, 24dp thumb on, 16dp thumb off. The leading and
// trailing insets are set separately so the thumb lands on the right edge when
// on and the left when off, without the pair exceeding the 52dp track.
function Switch(on) {
  var thumb = Circle({
    size: on ? 24 : 16,
    fill: on ? S.onPrimary : S.outline,
  });
  return Frame({
    name: 'Switch', w: 52, h: 32, radius: 16, layout: 'H', align: 'CENTER',
    pl: on ? 24 : 6, pr: on ? 4 : 30,
    fill: on ? S.primary : S.surfaceContainerHighest,
    stroke: on ? undefined : S.outline, strokeWeight: 2,
    children: [thumb],
  });
}

function SwitchTile(o) {
  return ListTile({
    icon: o.icon, iconColor: o.iconColor, title: o.title, subtitle: o.subtitle,
    subtitleW: o.subtitleW, trailing: Switch(o.on),
  });
}

// chipTheme: 12dp radius, surfaceContainerHighest at 50%, primaryContainer when selected.
function Chip(label, o) {
  o = o || {};
  var children = [];
  if (o.icon) children.push(Icon(o.icon, 16, o.selected ? S.onPrimaryContainer : S.onSurfaceVariant));
  children.push(Text(label, {
    style: 'labelLarge', tracking: 0.1,
    weight: o.weight || 500,
    color: o.color || (o.selected ? S.onPrimaryContainer : S.onSurfaceVariant),
  }));
  return Frame({
    name: 'Chip/' + label, h: o.h || 32, radius: o.radius !== undefined ? o.radius : RADIUS.chip,
    layout: 'H', gap: 6, px: o.px !== undefined ? o.px : 12, align: 'CENTER', justify: 'CENTER',
    fill: o.fill !== undefined ? o.fill : (o.selected ? S.primaryContainer : S.surfaceContainerHighest),
    fillOpacity: o.fillOpacity !== undefined ? o.fillOpacity : (o.selected ? 1 : 0.5),
    stroke: o.stroke, strokeOpacity: o.strokeOpacity, children: children,
  });
}

function FilledButton(label, o) {
  o = o || {};
  var children = [];
  if (o.icon) children.push(Icon(o.icon, 18, o.fg || S.onPrimary));
  children.push(Text(label, { style: 'labelLarge', weight: 600, color: o.fg || S.onPrimary }));
  return Frame({
    name: 'Button/' + label, h: o.h || 48, radius: RADIUS.button, layout: 'H', gap: 8,
    px: o.px || 24, justify: 'CENTER', align: 'CENTER', w: o.w,
    fill: o.bg || S.primary, children: children,
  });
}

function TextButton(label, o) {
  o = o || {};
  return Frame({
    name: 'TextButton/' + label, h: 40, layout: 'H', px: 12, justify: 'CENTER', align: 'CENTER',
    children: [Text(label, { style: 'labelLarge', weight: 600, color: o.color || S.primary })],
  });
}

// inputDecorationTheme: filled surfaceContainerHighest @40%, 16dp radius.
function TextField(o) {
  return Frame({
    name: 'TextField', layout: 'V', gap: 4, px: 18, py: 14, radius: RADIUS.input, w: o.w,
    fill: S.surfaceContainerHighest, fillOpacity: 0.4,
    stroke: o.focused ? S.primary : S.outlineVariant,
    strokeWeight: o.focused ? 1.8 : 1, strokeOpacity: o.focused ? 1 : oa(),
    children: [
      o.label ? Text(o.label, { style: 'bodySmall', color: o.focused ? S.primary : S.onSurfaceVariant }) : null,
      Text(o.value || o.hint || '', {
        style: 'bodyLarge', tracking: 0,
        color: o.value ? S.onSurface : S.onSurfaceVariant,
        opacity: o.value ? 1 : 0.7,
        w: o.w ? o.w - 36 : undefined,
      }),
    ].filter(Boolean),
  });
}

// --- screen scaffolding ------------------------------------------------------

// Frames record themselves as they are built; buildAll() lays the whole set out
// afterwards, so each feature gets its own labelled band.
var BUILT = [];
var CURRENT_GROUP = 'Screens';
var CURRENT_SCREEN = null;

function setGroup(name) { CURRENT_GROUP = name; }
function setScreen(id) { CURRENT_SCREEN = id; }

function placeFrame(frame) {
  BUILT.push({ frame: frame, group: CURRENT_GROUP, screen: CURRENT_SCREEN });
}

// Body content sits between the app bar and the nav bar; `scroll` draws a long
// screen inside a phone-sized viewport (see below) instead of a taller board.
function Screen(o) {
  var parts = [];
  if (o.statusBar !== false) parts.push(StatusBar());
  if (o.appBar) parts.push(o.appBar);

  var bodyH = DEVICE.h - (o.statusBar === false ? 0 : STATUS_H)
                       - (o.appBar ? APPBAR_H : 0)
                       - (o.navIndex === undefined ? 0 : NAVBAR_H);

  var body;
  if (o.scroll) {
    // A scrolling screen is still drawn at phone size: its content sits in a
    // clipped viewport, shifted by `scrollPage` screenfuls, exactly as the
    // phone shows it. Every board therefore has the same 412 x 915 frame.
    var content = Frame({
      name: 'Content', w: DEVICE.w,
      layout: 'V', gap: o.gap || 0,
      padding: o.padding, px: o.px, py: o.py, pt: o.pt, pb: o.pb, pl: o.pl, pr: o.pr,
      justify: o.justify, align: o.align,
      fill: o.bodyFill || S.surface, clip: false,
      children: o.children,
    });
    body = Frame({ name: 'Body', w: DEVICE.w, h: bodyH, fill: o.bodyFill || S.surface, clip: true });
    body.appendChild(content);
    var maxOffset = Math.max(0, content.height - bodyH);
    // Consecutive pages overlap by 48dp so the eye can follow the scroll.
    var offset = Math.min((o.scrollPage || 0) * (bodyH - 48), maxOffset);
    content.x = 0;
    content.y = -offset;
  } else {
    body = Frame({
      name: 'Body', w: DEVICE.w, h: bodyH,
      layout: 'V', gap: o.gap || 0,
      padding: o.padding, px: o.px, py: o.py, pt: o.pt, pb: o.pb, pl: o.pl, pr: o.pr,
      justify: o.justify, align: o.align,
      fill: o.bodyFill || S.surface, clip: false,
      children: o.children,
    });
  }
  parts.push(body);
  if (o.navIndex !== undefined) parts.push(NavBar(o.navIndex));

  var screen = Frame({
    name: o.name, w: DEVICE.w, h: DEVICE.h,
    layout: 'V', fill: S.surface, clip: true, children: parts,
  });

  // A floating action button is positioned rather than laid out, so it overlaps
  // the list the way it does in the app.
  if (o.fab) {
    screen.appendChild(o.fab);
    o.fab.layoutPositioning = 'ABSOLUTE';
    o.fab.x = DEVICE.w - o.fab.width - 16;
    o.fab.y = DEVICE.h - NAVBAR_H - o.fab.height - 16;
  }
  if (o.overlay) {
    o.overlay.forEach(function (node) {
      screen.appendChild(node);
      node.layoutPositioning = 'ABSOLUTE';
    });
  }
  placeFrame(screen);
  return screen;
}

// A modal bottom sheet over a dimmed scrim, drawn as its own board.
function SheetScreen(o) {
  var scrim = Rect({ name: 'Scrim', w: DEVICE.w, h: DEVICE.h, fill: S.scrim, fillOpacity: 0.4 });

  var handle = Frame({
    name: 'DragHandle', w: DEVICE.w, h: 22, layout: 'H', justify: 'CENTER', align: 'CENTER',
    children: [Rect({ name: 'Grip', w: 32, h: 4, radius: 2, fill: S.onSurfaceVariant, fillOpacity: 0.4 })],
  });

  var sheet = Frame({
    name: 'Sheet', w: DEVICE.w, layout: 'V', gap: o.gap || 0, radiusTop: RADIUS.sheet,
    fill: S.surfaceContainerLow, pb: o.pb !== undefined ? o.pb : 28,
    pt: 0, px: 0, clip: true,
    children: [handle].concat(o.children || []),
  });

  var screen = Frame({ name: o.name, w: DEVICE.w, h: DEVICE.h, fill: S.surface, clip: true });
  if (o.behind) screen.appendChild(o.behind);
  screen.appendChild(scrim);
  screen.appendChild(sheet);
  sheet.x = 0;
  sheet.y = DEVICE.h - sheet.height;
  placeFrame(screen);
  return screen;
}

// dialogTheme: surfaceContainerHigh on a 28dp radius, centred icon + title.
function DialogScreen(o) {
  var scrim = Rect({ name: 'Scrim', w: DEVICE.w, h: DEVICE.h, fill: S.scrim, fillOpacity: 0.4 });

  var head = [];
  if (o.icon) {
    head.push(Frame({ name: 'DialogIcon', layout: 'H', justify: 'CENTER', align: 'CENTER',
                      children: [Icon(o.icon, o.iconSize || 36, o.iconColor || S.primary)] }));
  }
  head.push(Text(o.title, { size: 20, weight: 700, line: 28, tracking: -0.3, color: S.onSurface,
                            align: o.icon ? 'CENTER' : 'LEFT', w: o.icon ? 256 : undefined }));

  var body = o.bodyNode
    ? [o.bodyNode]
    : [Text(o.body, { style: 'bodyMedium', tracking: 0, color: S.onSurfaceVariant, w: 256,
                      align: o.icon ? 'CENTER' : 'LEFT' })];

  var actions = Frame({
    name: 'Actions', layout: 'H', gap: 8, justify: 'MAX', align: 'CENTER', w: 256,
    children: (o.actions || []).map(function (a) {
      return TextButton(a.label, { color: a.danger ? S.error : S.primary });
    }),
  });

  var dialog = Frame({
    name: 'Dialog', layout: 'V', gap: 16, padding: 24, radius: RADIUS.sheet,
    fill: S.surfaceContainerHigh, effects: [shadow('#000000', 0.3, 24, 6)],
    align: 'CENTER',
    children: head.concat(body).concat([actions]),
  });

  var screen = Frame({ name: o.name, w: DEVICE.w, h: DEVICE.h, fill: S.surface, clip: true });
  if (o.behind) screen.appendChild(o.behind);
  screen.appendChild(scrim);
  screen.appendChild(dialog);
  dialog.x = Math.round((DEVICE.w - dialog.width) / 2);
  dialog.y = Math.round((DEVICE.h - dialog.height) / 2);
  placeFrame(screen);
  return screen;
}


// =============================================================================
// SOURCE: src/50-notes.js
// =============================================================================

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


// =============================================================================
// SOURCE: src/51-habits.js
// =============================================================================

// =============================================================================
// Habits — lib/features/habits.dart
// =============================================================================

var SAMPLE_HABITS = [
  { name: 'Morning run',      icon: 'fitness',     color: '#43A047', done: true,  streak: 12, type: 'yes_no' },
  { name: 'Read 20 pages',    icon: 'book',        color: '#1E88E5', done: true,  streak: 34, type: 'yes_no' },
  { name: 'Drink water',      icon: 'water_drop',  color: '#0097A7', done: false, streak: 5,  type: 'count_target', count: 4, target: 8 },
  { name: 'Meditate',         icon: 'person',      color: '#8E24AA', done: false, streak: 2,  type: 'yes_no' },
  { name: 'No phone in bed',  icon: 'clock',       color: '#F9A825', done: true,  streak: 7,  type: 'yes_no' },
  { name: 'Practise guitar',  icon: 'star',        color: '#D81B60', done: false, streak: 0,  type: 'free_count', count: 0 },
];

function streakTier(days) {
  if (days >= 30) return { label: 'Cosmic', icon: 'sparkle' };
  if (days >= 7)  return { label: 'Inferno', icon: 'flame' };
  if (days >= 3)  return { label: 'Blaze', icon: 'flame' };
  if (days >= 1)  return { label: 'Spark', icon: 'bolt' };
  return null;
}

// _TodayProgressCard — primaryContainer -> surfaceContainerHigh diagonal wash.
function TodayProgressCard(done, total) {
  var progress = total ? done / total : 0;
  var complete = progress === 1;
  var accent = complete ? S.tertiary : S.primary;
  var motivational = progress === 0 ? "Let's build momentum today!"
    : progress < 0.5 ? 'Off to a great start, keep going!'
    : progress < 1 ? 'Over halfway there! Finish strong!'
    : 'Flawless execution! All habits done!';

  // Plain frame, not Auto Layout: the two rings and the glyph are stacked at
  // the same origin rather than flowed side by side.
  var gauge = Frame({ name: 'Gauge', w: 72, h: 72, clip: false });
  var track = Ring({ size: 72, value: 1, color: S.surfaceContainerHighest, thickness: 7 });
  var fill = Ring({ size: 72, value: progress, color: accent, thickness: 7 });
  gauge.appendChild(track); track.x = 0; track.y = 0;
  gauge.appendChild(fill); fill.x = 0; fill.y = 0;
  var glyph = Icon(complete ? 'trophy' : 'flame', 30, accent);
  gauge.appendChild(glyph); glyph.x = 21; glyph.y = 21;

  return Frame({
    name: 'TodayProgressCard', w: DEVICE.w - 32, layout: 'H', gap: 14, padding: 16, radius: 20,
    align: 'CENTER',
    fill: gradient(S.primaryContainer, S.surfaceContainerHigh, true),
    stroke: S.outlineVariant, strokeOpacity: oa(),
    effects: [shadow(S.primary, 0.06, 12, 4)],
    children: [
      gauge,
      GROW(Frame({
        name: 'Copy', layout: 'V', gap: 4,
        children: [
          Frame({
            name: 'Headline', layout: 'H', gap: 8, align: 'CENTER', w: DEVICE.w - 32 - 32 - 72 - 14,
            children: [
              GROW(Text(done + ' of ' + total + ' Habits Done', {
                size: 16, weight: 800, line: 24, tracking: -0.2, color: S.onSurface,
              })),
              Text(Math.round(progress * 100) + '%', { size: 20, weight: 900, line: 24, color: accent }),
            ],
          }),
          Text(motivational, { style: 'bodySmall', weight: 500, color: S.onSurfaceVariant }),
        ],
      })),
    ],
  });
}

// The Today / Details segmented toggle — 48 tall, 18dp radius.
function HabitViewToggle(detail) {
  function seg(label, icon, on) {
    return Frame({
      name: 'Seg/' + label, h: 48, radius: 18, layout: 'H', gap: 4, px: 14, align: 'CENTER', justify: 'CENTER',
      fill: on ? S.primary : undefined,
      children: [
        Icon(icon, 16, on ? S.onPrimary : S.onSurfaceVariant),
        Text(label, { size: 12, weight: 700, line: 16, color: on ? S.onPrimary : S.onSurfaceVariant }),
      ],
    });
  }
  return Frame({
    name: 'ViewToggle', h: 48, radius: 18, layout: 'H',
    fill: S.surfaceContainerHighest, fillOpacity: 0.5,
    children: [seg('Today', 'checklist', !detail), seg('Details', 'insights', detail)],
  });
}

function HabitsHeaderRow(detail) {
  return Frame({
    name: 'SectionRow', w: DEVICE.w, px: 16, py: 8, layout: 'H', align: 'CENTER',
    children: [
      GROW(Text(detail ? 'Habit Analytics' : "Today's Checklist", {
        style: 'titleMedium', weight: 700, tracking: 0, color: S.onSurface,
      })),
      HabitViewToggle(detail),
    ],
  });
}

// Today's checklist row — tinted fill and coloured hairline once complete.
function HabitChecklistRow(habit) {
  var w = DEVICE.w - 32;
  var tier = streakTier(habit.streak);
  var isCount = habit.type !== 'yes_no';

  var meta = [];
  if (tier) {
    meta.push(Frame({
      name: 'Streak', layout: 'H', gap: 2, align: 'CENTER',
      children: [
        Icon(tier.icon, 13, habit.color),
        Text(habit.streak + 'd', { size: 11, weight: 700, line: 14, color: habit.color }),
      ],
    }));
  }
  if (isCount) {
    meta.push(Text(
      habit.type === 'count_target' ? habit.count + ' / ' + habit.target : habit.count + ' logged',
      { size: 11, weight: 600, line: 14, color: S.onSurfaceVariant }));
  }
  if (!meta.length) {
    meta.push(Text('No streak yet', { size: 11, weight: 500, line: 14, color: S.onSurfaceVariant }));
  }

  var trailing = isCount
    ? Frame({
        name: 'Counter', layout: 'H', gap: 8, align: 'CENTER',
        children: [
          Frame({ name: 'Minus', w: 34, h: 34, radius: 17, layout: 'H', justify: 'CENTER', align: 'CENTER',
                  fill: S.surfaceContainerHighest, fillOpacity: 0.6,
                  children: [Icon('close', 16, S.onSurfaceVariant)] }),
          Text(String(habit.count), { style: 'titleMedium', weight: 700, color: habit.color }),
          Frame({ name: 'Plus', w: 34, h: 34, radius: 17, layout: 'H', justify: 'CENTER', align: 'CENTER',
                  fill: habit.color, fillOpacity: 0.18,
                  children: [Icon('add', 16, habit.color)] }),
        ],
      })
    : Frame({
        name: 'Check', w: 34, h: 34, radius: 17, layout: 'H', justify: 'CENTER', align: 'CENTER',
        fill: habit.done ? habit.color : undefined,
        stroke: habit.done ? undefined : S.outline, strokeWeight: 2,
        children: habit.done ? [Icon('check', 20, '#FFFFFF')] : [],
      });

  return Frame({
    name: 'Habit/' + habit.name, w: w, layout: 'H', gap: 12, px: 14, py: 12, radius: 16, align: 'CENTER',
    fill: habit.done ? habit.color : S.surface,
    fillOpacity: habit.done ? (IS_DARK ? 0.15 : 0.08) : 1,
    stroke: habit.done ? habit.color : S.outlineVariant,
    strokeOpacity: habit.done ? 0.45 : oa(),
    strokeWeight: habit.done ? 1.5 : 1,
    children: [
      Frame({ name: 'IconTile', w: 42, h: 42, radius: 12, layout: 'H', justify: 'CENTER', align: 'CENTER',
              fill: habit.color, fillOpacity: 0.18, children: [Icon(habit.icon, 22, habit.color)] }),
      GROW(Frame({
        name: 'Labels', layout: 'V', gap: 4,
        children: [
          Text(habit.name, {
            style: 'titleSmall', weight: 700, tracking: 0,
            color: S.onSurface, opacity: habit.done ? 0.7 : 1,
          }),
          Frame({ name: 'Meta', layout: 'H', gap: 8, align: 'CENTER', children: meta }),
        ],
      })),
      trailing,
    ],
  });
}

function buildHabitsToday() {
  var doneCount = SAMPLE_HABITS.filter(function (h) { return h.done; }).length;
  return Screen({
    name: 'Habits / Today', navIndex: 1,
    appBar: AppBar('Habit Tracker', { actions: ['done_all', 'search', 'add_circle'] }),
    children: [
      Frame({ name: 'ProgressPad', w: DEVICE.w, pl: 16, pr: 16, pt: 10, pb: 8, layout: 'V',
              children: [TodayProgressCard(doneCount, SAMPLE_HABITS.length)] }),
      HabitsHeaderRow(false),
      Frame({
        name: 'Checklist', w: DEVICE.w, layout: 'V', gap: 8, px: 16, py: 4, clip: true,
        children: SAMPLE_HABITS.map(HabitChecklistRow),
      }),
    ],
  });
}

// _MonthlyLogCalendar — 42dp cells holding a 36dp circle.
function HabitHeatmap(habit) {
  var w = DEVICE.w - 32;
  var dayNames = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  var daysInMonth = 30;
  var startWeekday = 5; // month opens on a Friday
  var logged = { 1:1,2:1,3:1,5:1,6:1,7:1,8:1,9:1,12:1,13:1,14:1,15:1,16:1,
                 17:1,18:1,20:1,21:1,22:1,23:1,24:1,25:1,26:1,27:1 };

  var cells = [];
  for (var i = 1; i < startWeekday; i++) {
    cells.push(Frame({ name: 'Blank', w: 42, h: 42 }));
  }
  for (var day = 1; day <= daysInMonth; day++) {
    var on = !!logged[day];
    cells.push(Frame({
      name: 'Day/' + day, w: 42, h: 42, layout: 'H', justify: 'CENTER', align: 'CENTER',
      children: [
        Frame({
          name: 'Cell', w: 36, h: 36, radius: 18, layout: 'H', justify: 'CENTER', align: 'CENTER',
          fill: on ? habit.color : undefined, fillOpacity: on ? 0.2 : 0,
          stroke: on ? habit.color : S.outlineVariant,
          strokeWeight: on ? 1.5 : 1,
          children: [Text(String(day), {
            size: 12, weight: on ? 700 : 400, line: 16,
            color: on ? habit.color : S.onSurface,
          })],
        }),
      ],
    }));
  }

  var rows = [];
  for (var r = 0; r < Math.ceil(cells.length / 7); r++) {
    rows.push(Frame({
      name: 'Week ' + (r + 1), layout: 'H', gap: 0, justify: 'CENTER',
      children: cells.slice(r * 7, r * 7 + 7),
    }));
  }

  return Card({
    name: 'MonthlyLog', w: w, layout: 'V', gap: 8, padding: 16, align: 'CENTER',
    children: [
      Frame({
        name: 'MonthNav', w: w - 32, layout: 'H', align: 'CENTER', justify: 'SPACE_BETWEEN',
        children: [
          Frame({ name: 'Prev', w: 40, h: 40, layout: 'H', justify: 'CENTER', align: 'CENTER',
                  children: [Icon('chevron_left', 22, S.onSurfaceVariant)] }),
          Text('September 2026', { style: 'titleSmall', weight: 700, color: S.onSurface }),
          Frame({ name: 'Next', w: 40, h: 40, layout: 'H', justify: 'CENTER', align: 'CENTER',
                  children: [Icon('chevron_right', 22, S.onSurfaceVariant)] }),
        ],
      }),
      Frame({
        name: 'DayNames', layout: 'H', gap: 0, justify: 'CENTER',
        children: dayNames.map(function (d) {
          return Frame({ name: 'DN', w: 42, h: 20, layout: 'H', justify: 'CENTER', align: 'CENTER',
                         children: [Text(d, { style: 'labelSmall', weight: 700, color: S.onSurfaceVariant })] });
        }),
      }),
    ].concat(rows),
  });
}

function StatBlock(icon, title, value, subtitle, color) {
  var children = [
    Frame({ name: 'Avatar', w: 36, h: 36, radius: 18, layout: 'H', justify: 'CENTER', align: 'CENTER',
            fill: color, fillOpacity: 0.12, children: [Icon(icon, 20, color)] }),
    Gap(4),
    Text(title, { style: 'labelSmall', color: S.onSurfaceVariant }),
    Text(value, { style: 'bodyMedium', weight: 700, tracking: 0, color: S.onSurface }),
  ];
  if (subtitle) children.push(Text(subtitle, { style: 'labelSmall', weight: 600, color: color }));
  return Frame({ name: 'Stat/' + title, layout: 'V', gap: 0, align: 'CENTER', children: children });
}

function buildHabitsAnalytics() {
  var habit = SAMPLE_HABITS[1]; // Read 20 pages — a 34-day streak
  var w = DEVICE.w - 32;

  var strip = Frame({
    name: 'HabitStrip', w: DEVICE.w, h: 96, layout: 'H', gap: 8, px: 16, py: 8, clip: true,
    children: SAMPLE_HABITS.map(function (h, i) {
      var sel = i === 1;
      return Frame({
        name: 'Pick/' + h.name, w: 90, h: 80, radius: 16, layout: 'V', gap: 4,
        justify: 'CENTER', align: 'CENTER',
        fill: sel ? S.primaryContainer : S.surfaceContainerHighest,
        fillOpacity: sel ? 1 : 0.5,
        stroke: sel ? h.color : undefined, strokeWeight: 2,
        children: [
          Icon(h.icon, 22, h.color),
          Text(h.name, { size: 10, weight: 600, line: 13, align: 'CENTER', w: 78,
                         color: sel ? S.onPrimaryContainer : S.onSurfaceVariant }),
        ],
      });
    }),
  });

  return Screen({
    name: 'Habits / Analytics', navIndex: 1, scroll: true,
    appBar: AppBar('Habit Tracker', { actions: ['done_all', 'search', 'add_circle'] }),
    children: [
      Frame({ name: 'ProgressPad', w: DEVICE.w, pl: 16, pr: 16, pt: 10, pb: 8, layout: 'V',
              children: [TodayProgressCard(3, SAMPLE_HABITS.length)] }),
      HabitsHeaderRow(true),
      strip,
      Frame({
        name: 'StatsPad', w: DEVICE.w, px: 16, pb: 12, layout: 'V',
        children: [
          Card({
            name: 'StatsCard', w: w, layout: 'H', padding: 16, justify: 'SPACE_BETWEEN',
            children: [
              StatBlock('flame', 'Current', '34', 'days', habit.color),
              StatBlock('trophy', 'Best', '41', 'days', S.tertiary),
              StatBlock('today', 'This month', '23', 'of 30', S.primary),
              StatBlock('insights', 'Rate', '77%', null, S.secondary),
            ],
          }),
        ],
      }),
      Frame({ name: 'HeatPad', w: DEVICE.w, px: 16, pb: 16, layout: 'V', children: [HabitHeatmap(habit)] }),
    ],
  });
}

function buildHabitsEmpty() {
  return Screen({
    name: 'Habits / Empty', navIndex: 1,
    appBar: AppBar('Habit Tracker', { actions: ['done_all', 'search', 'add_circle'] }),
    justify: 'CENTER', align: 'CENTER', px: 32,
    children: [
      Frame({
        name: 'EmptyState', layout: 'V', gap: 0, align: 'CENTER', w: DEVICE.w - 64,
        children: [
          Frame({ name: 'IconHalo', padding: 20, radius: 999, layout: 'H',
                  fill: S.primaryContainer, fillOpacity: 0.5,
                  children: [Icon('checklist', 48, S.primary)] }),
          Gap(16),
          Text('No habits yet', { style: 'titleMedium', weight: 700, tracking: 0, color: S.onSurface }),
          Gap(6),
          Text('Start with one small thing you want to do every day. Streaks build from there.', {
            style: 'bodyMedium', tracking: 0, color: S.onSurfaceVariant, align: 'CENTER', w: DEVICE.w - 64,
          }),
          Gap(20),
          FilledButton('Create First Habit', { icon: 'add' }),
        ],
      }),
    ],
  });
}

function buildAddHabitSheet() {
  var w = DEVICE.w - 32;
  var types = [
    { label: 'Yes / No', icon: 'check_circle', on: true },
    { label: 'Count to target', icon: 'insights', on: false },
    { label: 'Free count', icon: 'add_circle', on: false },
  ];
  var days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  return SheetScreen({
    name: 'Habits / Add habit sheet',
    children: [
      Frame({
        name: 'SheetHead', w: DEVICE.w, px: 20, pt: 4, pb: 14, layout: 'H', align: 'CENTER',
        children: [
          Text('New habit', { style: 'titleLarge', weight: 700, tracking: -0.2, color: S.onSurface }),
          Spacer(),
          Icon('close', 22, S.onSurfaceVariant),
        ],
      }),
      Frame({
        name: 'SheetBody', w: DEVICE.w, layout: 'V', gap: 16, px: 16,
        children: [
          TextField({ w: w, label: 'Habit name', value: 'Read 20 pages', focused: true }),
          Frame({
            name: 'TypeRow', layout: 'V', gap: 8, w: w,
            children: [
              Text('Type', { style: 'labelLarge', weight: 700, color: S.onSurfaceVariant }),
              Frame({ name: 'Types', layout: 'H', gap: 8, wrap: true, w: w,
                      children: types.map(function (t) {
                        return Chip(t.label, { icon: t.icon, selected: t.on, h: 40, px: 14,
                                               weight: t.on ? 700 : 500 });
                      }) }),
            ],
          }),
          Frame({
            name: 'IconRow', layout: 'V', gap: 8, w: w,
            children: [
              Text('Icon', { style: 'labelLarge', weight: 700, color: S.onSurfaceVariant }),
              Frame({
                name: 'Icons', layout: 'H', gap: 8, w: w, clip: true,
                children: ['book', 'fitness', 'water_drop', 'person', 'clock', 'star', 'code', 'palette']
                  .map(function (n, i) {
                    return Frame({
                      name: 'IconOpt/' + n, w: 48, h: 48, radius: 14, layout: 'H',
                      justify: 'CENTER', align: 'CENTER',
                      fill: i === 0 ? S.primaryContainer : S.surfaceContainerHighest,
                      fillOpacity: i === 0 ? 1 : 0.5,
                      stroke: i === 0 ? S.primary : undefined, strokeWeight: 2,
                      children: [Icon(n, 24, i === 0 ? S.onPrimaryContainer : S.onSurfaceVariant)],
                    });
                  }),
              }),
            ],
          }),
          Frame({
            name: 'ColorRow', layout: 'V', gap: 8, w: w,
            children: [
              Text('Colour', { style: 'labelLarge', weight: 700, color: S.onSurfaceVariant }),
              Frame({
                name: 'Swatches', layout: 'H', gap: 10, wrap: true, w: w,
                children: HABIT_COLORS.map(function (c, i) {
                  var sel = i === 0;
                  return Frame({
                    name: 'Swatch', w: 40, h: 40, radius: 20, layout: 'H', justify: 'CENTER', align: 'CENTER',
                    fill: c, stroke: sel ? S.onSurface : undefined, strokeWeight: 3,
                    children: sel ? [Icon('check', 18, '#FFFFFF')] : [],
                  });
                }),
              }),
            ],
          }),
          Frame({
            name: 'ReminderRow', layout: 'V', gap: 8, w: w,
            children: [
              Text('Reminder', { style: 'labelLarge', weight: 700, color: S.onSurfaceVariant }),
              Frame({
                name: 'ReminderPick', w: w, layout: 'H', gap: 12, px: 16, py: 12, radius: RADIUS.input,
                align: 'CENTER', fill: S.surfaceContainerHighest, fillOpacity: 0.4,
                children: [
                  Icon('clock', 20, S.primary),
                  Text('07:30', { style: 'titleMedium', weight: 700, color: S.onSurface }),
                  Spacer(),
                  Switch(true),
                ],
              }),
              Frame({
                name: 'Days', layout: 'H', gap: 6, w: w,
                children: days.map(function (d, i) {
                  var on = i < 5;
                  return Frame({
                    name: 'Day', w: 40, h: 40, radius: 20, layout: 'H', justify: 'CENTER', align: 'CENTER',
                    fill: on ? S.primary : S.surfaceContainerHighest, fillOpacity: on ? 1 : 0.5,
                    children: [Text(d, { size: 12, weight: 700, color: on ? S.onPrimary : S.onSurfaceVariant })],
                  });
                }),
              }),
            ],
          }),
          Frame({
            name: 'Actions', w: w, layout: 'H', gap: 12, justify: 'MAX', align: 'CENTER', pt: 4,
            children: [TextButton('Cancel'), FilledButton('Save habit', { px: 28 })],
          }),
        ],
      }),
    ],
  });
}

function buildHabitColorDialog() {
  // lib/widgets/app_color_picker.dart — 2D saturation/value field plus a hue
  // rail and a live hex field.
  var fieldW = 256, fieldH = 170;
  var field = Frame({ name: 'SVField', w: fieldW, h: fieldH, radius: 14, clip: true,
                      fill: gradient('#FFFFFF', '#1E88E5', false) });
  var shade = Rect({ name: 'ValueShade', w: fieldW, h: fieldH, radius: 14,
                     fill: gradientA('#000000', '#000000', 0, 1, false) });
  field.appendChild(shade); shade.x = 0; shade.y = 0;
  var knob = Circle({ size: 18, stroke: '#FFFFFF', strokeWeight: 3 });
  field.appendChild(knob); knob.x = 182; knob.y = 54;

  var hueRail = Frame({ name: 'HueRail', w: fieldW, h: 20, radius: 10, clip: true });
  var stops = ['#FF0000', '#FFFF00', '#00FF00', '#00FFFF', '#0000FF', '#FF00FF', '#FF0000'];
  for (var i = 0; i < stops.length - 1; i++) {
    var seg = Rect({ name: 'Hue', w: Math.ceil(fieldW / 6), h: 20,
                     fill: gradient(stops[i], stops[i + 1], false) });
    hueRail.appendChild(seg);
    seg.x = i * (fieldW / 6); seg.y = 0;
  }

  var body = Frame({
    name: 'PickerBody', layout: 'V', gap: 14, align: 'CENTER',
    children: [
      field,
      hueRail,
      Frame({
        name: 'HexRow', w: fieldW, layout: 'H', gap: 12, align: 'CENTER',
        children: [
          Frame({ name: 'Preview', w: 44, h: 44, radius: 12, fill: '#1E88E5',
                  stroke: S.outlineVariant, strokeOpacity: oa() }),
          GROW(TextField({ label: 'Hex', value: '#1E88E5' })),
        ],
      }),
      Frame({
        name: 'Presets', w: fieldW, layout: 'H', gap: 8, wrap: true,
        children: HABIT_COLORS.slice(0, 8).map(function (c) {
          return Frame({ name: 'Preset', w: 28, h: 28, radius: 14, fill: c });
        }),
      }),
    ],
  });

  return DialogScreen({
    name: 'Habits / Colour picker',
    title: 'Pick a colour',
    bodyNode: body,
    actions: [{ label: 'Cancel' }, { label: 'Select' }],
  });
}


// =============================================================================
// SOURCE: src/52-calendar.js
// =============================================================================

// =============================================================================
// Calendar — lib/features/calendar.dart
// =============================================================================

var SAMPLE_EVENTS = [
  { title: 'Design review',        time: '09:30', dur: '45m', cat: 'Work',     notes: 'Bring the sync spec and the migration timeline.' },
  { title: 'Dentist',              time: '11:15', dur: '30m', cat: 'Personal', notes: 'Bramley Road surgery — arrive 10 minutes early.' },
  { title: 'Lunch with Priya',     time: '13:00', dur: '1h',  cat: 'Personal', notes: '' },
  { title: 'Submit tax return',    time: '16:00', dur: '',    cat: 'Urgent',   notes: 'Deadline is today. Everything is in the shared folder.' },
  { title: 'Team retro',           time: '17:30', dur: '1h',  cat: 'Work',     notes: 'Recurring weekly' },
];

function catColor(cat) {
  return categoryColor(cat, IS_DARK) || S.primary;
}
function catIcon(cat) {
  return cat === 'Work' ? 'work' : cat === 'Personal' ? 'person' : cat === 'Urgent' ? 'warning' : 'article';
}

// _ViewSegmentTab — 17dp radius pill, primary when selected.
function CalendarViewTabs(active) {
  var tabs = [
    { label: 'Month', icon: 'calendar' },
    { label: 'Week', icon: 'date_range' },
    { label: 'Day', icon: 'today' },
    { label: 'Agenda', icon: 'view_list' },
  ];
  return Frame({
    name: 'ViewTabs', w: DEVICE.w - 32, h: 42, radius: 17, layout: 'H', padding: 3,
    fill: S.surfaceContainerHighest, fillOpacity: 0.5,
    children: tabs.map(function (t) {
      var on = t.label === active;
      return GROW(Frame({
        name: 'Tab/' + t.label, h: 36, radius: 17, layout: 'H', gap: 4,
        justify: 'CENTER', align: 'CENTER',
        fill: on ? S.primary : undefined,
        effects: on ? [shadow(S.primary, 0.3, 6, 2)] : [],
        children: [
          Icon(t.icon, 15, on ? S.onPrimary : S.onSurfaceVariant),
          Text(t.label, { size: 12, weight: 700, line: 16, color: on ? S.onPrimary : S.onSurfaceVariant }),
        ],
      }));
    }),
  });
}

function MonthHeader(label) {
  return Frame({
    name: 'MonthHeader', w: DEVICE.w, h: 52, layout: 'H', px: 8, align: 'CENTER',
    children: [
      Frame({ name: 'Prev', w: 44, h: 44, layout: 'H', justify: 'CENTER', align: 'CENTER',
              children: [Icon('chevron_left', 22, S.onSurfaceVariant)] }),
      GROW(Frame({ name: 'Label', h: 44, layout: 'H', justify: 'CENTER', align: 'CENTER',
                   children: [Text(label, { style: 'titleLarge', weight: 700, tracking: -0.2, color: S.onSurface })] })),
      Frame({ name: 'Today', h: 34, radius: 17, px: 12, layout: 'H', justify: 'CENTER', align: 'CENTER',
              fill: S.primaryContainer,
              children: [Text('Today', { size: 12, weight: 700, color: S.onPrimaryContainer })] }),
      Frame({ name: 'Next', w: 44, h: 44, layout: 'H', justify: 'CENTER', align: 'CENTER',
              children: [Icon('chevron_right', 22, S.onSurfaceVariant)] }),
    ],
  });
}

function DayNamesHeader() {
  var names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  var cell = DEVICE.w / 7;
  return Frame({
    name: 'DayNames', w: DEVICE.w, h: 28, layout: 'H',
    children: names.map(function (n) {
      return Frame({ name: 'DN', w: cell, h: 28, layout: 'H', justify: 'CENTER', align: 'CENTER',
                     children: [Text(n, { style: 'labelSmall', weight: 700, color: S.onSurfaceVariant })] });
    }),
  });
}

// _MonthGrid — square-ish cells, a filled primary circle on today, a 2dp
// primary outline on the selection, and up to three category dots beneath.
function MonthGrid(opts) {
  var cell = DEVICE.w / 7;
  var rowH = cell;
  var daysInMonth = 30, startWeekday = 2, prevTail = 31;
  var today = 19, selected = 22;
  var eventDays = { 3: ['Work'], 7: ['Personal'], 12: ['Work', 'Urgent'], 15: ['Work'],
                    19: ['Work', 'Personal', 'Urgent'], 22: ['Personal'], 24: ['Work'], 28: ['Urgent'] };

  var cells = [];
  for (var i = startWeekday - 1; i >= 1; i--) {
    cells.push({ day: prevTail - i + 1, out: true });
  }
  for (var d = 1; d <= daysInMonth; d++) cells.push({ day: d, out: false });
  while (cells.length % 7 !== 0) cells.push({ day: cells.length % 7, out: true });

  var rows = [];
  for (var r = 0; r < cells.length / 7; r++) {
    rows.push(Frame({
      name: 'Week ' + (r + 1), w: DEVICE.w, h: rowH, layout: 'H',
      children: cells.slice(r * 7, r * 7 + 7).map(function (c) {
        var isToday = !c.out && c.day === today;
        var isSel = !c.out && c.day === selected;
        var dots = (!c.out && eventDays[c.day]) || [];
        var circle = Frame({
          name: 'DayCircle', w: 32, h: 32, radius: 16, layout: 'H', justify: 'CENTER', align: 'CENTER',
          fill: isToday ? S.primary : (isSel ? S.primaryContainer : undefined),
          effects: isToday ? [shadow(S.primary, 0.38, 6, 0, 1)] : [],
          children: [Text(String(c.day), {
            size: 14, weight: (isToday || isSel) ? 700 : 500, line: 18,
            color: isToday ? S.onPrimary : (c.out ? S.onSurfaceVariant : S.onSurface),
            opacity: c.out ? 0.5 : 1,
          })],
        });
        return Frame({
          name: 'Cell', w: cell, h: rowH, layout: 'V', gap: 2, justify: 'CENTER', align: 'CENTER',
          radius: 16,
          stroke: isSel ? S.primary : undefined, strokeWeight: 2,
          children: [
            circle,
            dots.length ? Frame({
              name: 'Dots', w: 40, h: 5, layout: 'H', gap: 3, justify: 'CENTER', align: 'CENTER',
              children: dots.slice(0, 3).map(function (k) {
                return Frame({ name: 'Dot', w: 5, h: 5, radius: 2.5, fill: catColor(k) });
              }),
            }) : Frame({ name: 'DotsEmpty', w: 40, h: 5 }),
          ],
        });
      }),
    }));
  }
  return Frame({ name: 'MonthGrid', w: DEVICE.w, layout: 'V', children: rows });
}

function AgendaEventCard(ev, width) {
  return Card({
    name: 'Event/' + ev.title, w: width, layout: 'H', gap: 12, padding: 14, align: 'CENTER',
    children: [
      Frame({ name: 'CatAvatar', w: 40, h: 40, radius: 20, layout: 'H', justify: 'CENTER', align: 'CENTER',
              fill: catColor(ev.cat), fillOpacity: 0.15,
              children: [Icon(catIcon(ev.cat), 20, catColor(ev.cat))] }),
      GROW(Frame({
        name: 'Labels', layout: 'V', gap: 3,
        children: [
          Text(ev.title, { style: 'bodyLarge', weight: 600, tracking: 0, color: S.onSurface }),
          Frame({
            name: 'Meta', layout: 'H', gap: 6, align: 'CENTER',
            children: [
              Icon('clock', 13, S.onSurfaceVariant),
              Text(ev.time + (ev.dur ? ' · ' + ev.dur : ''), { style: 'labelSmall', color: S.onSurfaceVariant }),
              Chip(ev.cat, { h: 20, px: 8, radius: 6, fill: catColor(ev.cat), fillOpacity: 0.15,
                             color: catColor(ev.cat), weight: 700 }),
            ],
          }),
        ],
      })),
      Icon('more_vert', 20, S.onSurfaceVariant),
    ],
  });
}

function buildCalendarMonth() {
  var w = DEVICE.w - 32;
  return Screen({
    name: 'Calendar / Month', navIndex: 2,
    appBar: AppBar('Calendar', { actions: ['search', 'tune'] }),
    children: [
      Frame({ name: 'TabsPad', w: DEVICE.w, px: 16, pt: 8, pb: 4, layout: 'V',
              children: [CalendarViewTabs('Month')] }),
      MonthHeader('September 2026'),
      DayNamesHeader(),
      MonthGrid(),
      Frame({ name: 'Divider', w: DEVICE.w, h: 1, fill: S.outlineVariant, fillOpacity: oa() }),
      Frame({
        name: 'SelectedDay', w: DEVICE.w, layout: 'V', gap: 10, px: 16, pt: 12, clip: true,
        children: [
          Frame({
            name: 'DayLabel', w: w, layout: 'H', align: 'CENTER',
            children: [
              Text('Tuesday, 22 September', { style: 'titleSmall', weight: 700, color: S.primary }),
              Spacer(),
              Text('1 event', { style: 'labelSmall', color: S.onSurfaceVariant }),
            ],
          }),
          AgendaEventCard(SAMPLE_EVENTS[1], w),
        ],
      }),
    ],
    fab: Fab('add', 'New Event'),
  });
}

function buildCalendarWeek() {
  var w = DEVICE.w - 32;
  var cell = DEVICE.w / 7;
  var names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  var nums = [16, 17, 18, 19, 20, 21, 22];

  return Screen({
    name: 'Calendar / Week', navIndex: 2,
    appBar: AppBar('Calendar', { actions: ['search', 'tune'] }),
    children: [
      Frame({ name: 'TabsPad', w: DEVICE.w, px: 16, pt: 8, pb: 4, layout: 'V',
              children: [CalendarViewTabs('Week')] }),
      MonthHeader('16 – 22 September'),
      Frame({
        name: 'WeekStrip', w: DEVICE.w, h: 76, layout: 'H', pb: 8,
        children: names.map(function (n, i) {
          var isToday = nums[i] === 19;
          return Frame({
            name: 'WD', w: cell, layout: 'V', gap: 4, justify: 'CENTER', align: 'CENTER',
            children: [
              Text(n, { style: 'labelSmall', weight: 700, color: S.onSurfaceVariant }),
              Frame({
                name: 'Num', w: 36, h: 36, radius: 18, layout: 'H', justify: 'CENTER', align: 'CENTER',
                fill: isToday ? S.primary : undefined,
                children: [Text(String(nums[i]), {
                  size: 15, weight: isToday ? 700 : 500, color: isToday ? S.onPrimary : S.onSurface })],
              }),
            ],
          });
        }),
      }),
      Frame({ name: 'Divider', w: DEVICE.w, h: 1, fill: S.outlineVariant, fillOpacity: oa() }),
      Frame({
        name: 'WeekEvents', w: DEVICE.w, layout: 'V', gap: 10, px: 16, pt: 12, clip: true,
        children: [
          Text('Friday, 19 September', { style: 'titleSmall', weight: 700, color: S.primary }),
        ].concat(SAMPLE_EVENTS.slice(0, 4).map(function (e) { return AgendaEventCard(e, w); })),
      }),
    ],
    fab: Fab('add', 'New Event'),
  });
}

// _DayViewContent — an hour rail with events blocked against it.
function buildCalendarDay() {
  var hours = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17];
  var rowH = 56;
  var railW = 56;
  var trackW = DEVICE.w - railW - 16;

  var rail = Frame({
    name: 'HourRail', w: DEVICE.w, layout: 'V', gap: 0,
    children: hours.map(function (h) {
      return Frame({
        name: 'Hour/' + h, w: DEVICE.w, h: rowH, layout: 'H', gap: 0,
        children: [
          Frame({ name: 'HourLabel', w: railW, h: rowH, layout: 'H', justify: 'CENTER', pt: 2,
                  children: [Text((h < 10 ? '0' : '') + h + ':00',
                                  { style: 'labelSmall', color: S.onSurfaceVariant })] }),
          Frame({ name: 'Track', w: trackW, h: rowH, strokeTop: S.outlineVariant, strokeOpacity: oa() }),
        ],
      });
    }),
  });

  // Events are absolutely placed over the rail, as the app draws them.
  var placed = [
    { ev: SAMPLE_EVENTS[0], top: 1.5 * rowH, h: 42 },
    { ev: SAMPLE_EVENTS[1], top: 3.25 * rowH, h: 30 },
    { ev: SAMPLE_EVENTS[2], top: 5 * rowH, h: 56 },
    { ev: SAMPLE_EVENTS[3], top: 8 * rowH, h: 42 },
  ];
  placed.forEach(function (p) {
    // A short event still has to hold its two lines of text, so the block has a
    // floor the way the app's own day view does.
    var blockH = Math.max(p.h, 42);
    var block = Frame({
      name: 'Block/' + p.ev.title, w: trackW - 12, h: blockH, radius: 12, layout: 'V', gap: 1,
      pl: 12, pr: 10, py: 6, fill: catColor(p.ev.cat), fillOpacity: 0.16,
      children: [
        Text(p.ev.title, { size: 12, weight: 700, line: 15, color: catColor(p.ev.cat),
                           w: trackW - 34, maxLines: 1 }),
        Text(p.ev.time + (p.ev.dur ? ' · ' + p.ev.dur : ''),
             { size: 10, weight: 500, line: 13, color: S.onSurfaceVariant,
               w: trackW - 34, maxLines: 1 }),
      ],
    });
    // A 3dp category spine down the leading edge, floated over the layout so it
    // does not take a slot in the block's vertical stack.
    var spine = Rect({ name: 'Spine', w: 3, h: blockH, radius: 2, fill: catColor(p.ev.cat) });
    block.appendChild(spine);
    spine.layoutPositioning = 'ABSOLUTE';
    spine.x = 0; spine.y = 0;
    rail.appendChild(block);
    block.layoutPositioning = 'ABSOLUTE';
    block.x = railW + 6;
    block.y = p.top;
  });

  return Screen({
    name: 'Calendar / Day', navIndex: 2,
    appBar: AppBar('Calendar', { actions: ['search', 'tune'] }),
    children: [
      Frame({ name: 'TabsPad', w: DEVICE.w, px: 16, pt: 8, pb: 4, layout: 'V',
              children: [CalendarViewTabs('Day')] }),
      MonthHeader('Friday, 19 September'),
      Frame({ name: 'Divider', w: DEVICE.w, h: 1, fill: S.outlineVariant, fillOpacity: oa() }),
      rail,
    ],
    fab: Fab('add', 'New Event'),
  });
}

// _AgendaTimelineList — a node-and-connector rail down the leading edge.
function buildCalendarAgenda() {
  var w = DEVICE.w - 32;
  var groups = [
    { label: 'Today · Friday, 19 September', events: SAMPLE_EVENTS.slice(0, 3) },
    { label: 'Tomorrow · Saturday, 20 September', events: SAMPLE_EVENTS.slice(3, 5) },
  ];

  var sections = [];
  groups.forEach(function (g) {
    sections.push(Text(g.label, { style: 'titleSmall', weight: 700, color: S.primary, w: w }));
    g.events.forEach(function (ev, i) {
      var isLast = i === g.events.length - 1;
      var node = Frame({
        name: 'TimelineNode', w: 28, layout: 'V', gap: 0, align: 'CENTER',
        children: [
          Frame({ name: 'Node', w: 14, h: 14, radius: 7, fill: catColor(ev.cat),
                  stroke: S.surface, strokeWeight: 3 }),
          isLast ? null : Frame({ name: 'Connector', w: 2, h: 62, fill: S.outlineVariant, fillOpacity: 0.6 }),
        ].filter(Boolean),
      });
      sections.push(Frame({
        name: 'TimelineRow', w: w, layout: 'H', gap: 8, align: 'MIN',
        children: [node, GROW(AgendaEventCard(ev, w - 36))],
      }));
    });
  });

  return Screen({
    name: 'Calendar / Agenda', navIndex: 2,
    appBar: AppBar('Calendar', { actions: ['search', 'tune'] }),
    children: [
      Frame({ name: 'TabsPad', w: DEVICE.w, px: 16, pt: 8, pb: 4, layout: 'V',
              children: [CalendarViewTabs('Agenda')] }),
      Frame({
        name: 'AgendaList', w: DEVICE.w, layout: 'V', gap: 10, px: 16, pt: 8, clip: true,
        children: sections,
      }),
    ],
    fab: Fab('add', 'New Event'),
  });
}

function buildCalendarAgendaEmpty() {
  return Screen({
    name: 'Calendar / Agenda empty', navIndex: 2,
    appBar: AppBar('Calendar', { actions: ['search', 'tune'] }),
    children: [
      Frame({ name: 'TabsPad', w: DEVICE.w, px: 16, pt: 8, pb: 4, layout: 'V',
              children: [CalendarViewTabs('Agenda')] }),
      GROW(Frame({
        name: 'EmptyWrap', w: DEVICE.w, layout: 'V', justify: 'CENTER', align: 'CENTER', px: 32,
        children: [
          Frame({
            name: 'EmptyState', layout: 'V', gap: 0, align: 'CENTER', w: DEVICE.w - 64,
            children: [
              Frame({ name: 'IconHalo', padding: 20, radius: 999, layout: 'H',
                      fill: S.primaryContainer, fillOpacity: 0.5,
                      children: [Icon('date_range', 48, S.primary)] }),
              Gap(16),
              Text('Nothing scheduled', { style: 'titleMedium', weight: 700, tracking: 0, color: S.onSurface }),
              Gap(6),
              Text('Your next two weeks are clear. Add an event and it will show up here.', {
                style: 'bodyMedium', tracking: 0, color: S.onSurfaceVariant, align: 'CENTER', w: DEVICE.w - 64,
              }),
              Gap(20),
              FilledButton('Add Event', { icon: 'add' }),
            ],
          }),
        ],
      })),
    ],
    fab: Fab('add', 'New Event'),
  });
}

function buildEventEditorSheet() {
  var w = DEVICE.w - 32;
  var cats = ['General', 'Work', 'Personal', 'Urgent'];
  var recur = ['None', 'Daily', 'Weekly', 'Monthly'];

  return SheetScreen({
    name: 'Calendar / Event editor sheet',
    children: [
      Frame({
        name: 'SheetHead', w: DEVICE.w, px: 20, pt: 4, pb: 14, layout: 'H', align: 'CENTER',
        children: [
          Text('New event', { style: 'titleLarge', weight: 700, tracking: -0.2, color: S.onSurface }),
          Spacer(),
          Icon('close', 22, S.onSurfaceVariant),
        ],
      }),
      Frame({
        name: 'SheetBody', w: DEVICE.w, layout: 'V', gap: 14, px: 16,
        children: [
          TextField({ w: w, label: 'Title', value: 'Design review', focused: true }),
          Frame({
            name: 'DateTimeRow', w: w, layout: 'H', gap: 12,
            children: [
              GROW(Frame({
                name: 'DatePick', layout: 'H', gap: 10, px: 16, py: 14, radius: RADIUS.input, align: 'CENTER',
                fill: S.surfaceContainerHighest, fillOpacity: 0.4,
                children: [
                  Icon('calendar', 20, S.primary),
                  Text('19 Sep 2026', { style: 'bodyLarge', tracking: 0, color: S.onSurface }),
                ],
              })),
              GROW(Frame({
                name: 'TimePick', layout: 'H', gap: 10, px: 16, py: 14, radius: RADIUS.input, align: 'CENTER',
                fill: S.surfaceContainerHighest, fillOpacity: 0.4,
                children: [
                  Icon('clock', 20, S.primary),
                  Text('09:30', { style: 'bodyLarge', tracking: 0, color: S.onSurface }),
                ],
              })),
            ],
          }),
          Frame({
            name: 'CategoryRow', layout: 'V', gap: 8, w: w,
            children: [
              Text('Category', { style: 'labelLarge', weight: 700, color: S.onSurfaceVariant }),
              Frame({
                name: 'Cats', layout: 'H', gap: 8, wrap: true, w: w,
                children: cats.map(function (c) {
                  var on = c === 'Work';
                  var col = catColor(c);
                  return Chip(c, {
                    icon: catIcon(c), h: 38, px: 12,
                    fill: on ? col : S.surfaceContainerHighest, fillOpacity: on ? 0.18 : 0.5,
                    color: on ? col : S.onSurfaceVariant, weight: on ? 700 : 500,
                    stroke: on ? col : undefined,
                  });
                }),
              }),
            ],
          }),
          Frame({
            name: 'RecurRow', layout: 'V', gap: 8, w: w,
            children: [
              Text('Repeats', { style: 'labelLarge', weight: 700, color: S.onSurfaceVariant }),
              Frame({
                name: 'Recur', layout: 'H', gap: 8, wrap: true, w: w,
                children: recur.map(function (r) {
                  return Chip(r, { selected: r === 'Weekly', h: 36, px: 14, weight: r === 'Weekly' ? 700 : 500 });
                }),
              }),
            ],
          }),
          TextField({ w: w, label: 'Notes', value: 'Bring the sync spec and the migration timeline.' }),
          Frame({
            name: 'Actions', w: w, layout: 'H', gap: 12, justify: 'MAX', align: 'CENTER', pt: 4,
            children: [TextButton('Cancel'), FilledButton('Save event', { px: 28 })],
          }),
        ],
      }),
    ],
  });
}

function buildDayDetailSheet() {
  var w = DEVICE.w - 32;
  return SheetScreen({
    name: 'Calendar / Day detail sheet',
    children: [
      Frame({
        name: 'SheetHead', w: DEVICE.w, px: 20, pt: 4, pb: 12, layout: 'V', gap: 2,
        children: [
          Text('Friday, 19 September', { style: 'titleLarge', weight: 700, tracking: -0.2, color: S.onSurface }),
          Text('4 events · 3 habits due', { style: 'bodySmall', color: S.onSurfaceVariant }),
        ],
      }),
      Frame({ name: 'Divider', w: DEVICE.w, h: 1, fill: S.outlineVariant, fillOpacity: oa() }),
      Frame({
        name: 'DayEvents', w: DEVICE.w, layout: 'V', gap: 10, px: 16, pt: 12,
        children: SAMPLE_EVENTS.slice(0, 4).map(function (e) { return AgendaEventCard(e, w); }),
      }),
      Frame({
        name: 'DayHabits', w: DEVICE.w, layout: 'V', gap: 8, px: 16, pt: 16,
        children: [
          Text('Habits', { style: 'titleSmall', weight: 700, color: S.onSurfaceVariant }),
        ].concat(SAMPLE_HABITS.slice(0, 3).map(function (h) {
          return Frame({
            name: 'DayHabit/' + h.name, w: w, layout: 'H', gap: 12, align: 'CENTER', py: 6,
            children: [
              Frame({ name: 'Tile', w: 32, h: 32, radius: 10, layout: 'H', justify: 'CENTER', align: 'CENTER',
                      fill: h.color, fillOpacity: 0.18, children: [Icon(h.icon, 18, h.color)] }),
              GROW(Text(h.name, { style: 'bodyMedium', weight: 600, tracking: 0, color: S.onSurface })),
              h.done
                ? Icon('check_circle', 22, h.color)
                : Frame({ name: 'Unchecked', w: 22, h: 22, radius: 11, stroke: S.outline, strokeWeight: 2 }),
            ],
          });
        })),
      }),
    ],
  });
}


// =============================================================================
// SOURCE: src/53-calculator.js
// =============================================================================

// =============================================================================
// Calculator — lib/features/calculator.dart
// =============================================================================

var BASIC_GRID = [
  ['C', 'CE', '⌫', '÷'],
  ['7', '8', '9', '×'],
  ['4', '5', '6', '-'],
  ['1', '2', '3', '+'],
  ['±', '0', '.', '='],
];

var SCI_GRID = [
  ['MC', 'MR', 'M+', 'M-', '⌫'],
  ['sin', 'cos', 'tan', 'log', 'ln'],
  ['(', ')', '^', 'x²', '%'],
  ['C', 'CE', '√', 'π', '÷'],
  ['7', '8', '9', 'e', '×'],
  ['4', '5', '6', '±', '-'],
  ['1', '2', '3', '0', '+'],
  ['.', '='],
];

var FN_KEYS = ['sin','cos','tan','log','ln','√','π','e','x²','%','(',')','±','MC','MR','M+','M-'];
var OP_KEYS = ['+','-','×','÷','=','^'];

// Mirrors the cascade in _ButtonGrid: digits, then equals, then operators,
// then the destructive keys, then functions, then backspace.
function keyStyle(label) {
  var isNumber = /^[0-9]$/.test(label) || label === '.';
  if (isNumber) {
    return { bg: S.surfaceContainerHighest, fg: S.onSurface, radius: RADIUS.chip,
             stroke: S.outlineVariant, strokeOpacity: oa(), strokeWeight: 0.8 };
  }
  if (label === '=') return { bg: S.primary, fg: S.onPrimary, radius: RADIUS.button, elevated: true };
  if (OP_KEYS.indexOf(label) !== -1) return { bg: S.primaryContainer, fg: S.onPrimaryContainer, radius: RADIUS.button };
  if (label === 'C' || label === 'CE') return { bg: S.errorContainer, fg: S.onErrorContainer, radius: RADIUS.button };
  if (FN_KEYS.indexOf(label) !== -1) return { bg: S.tertiaryContainer, fg: S.onTertiaryContainer, radius: RADIUS.button };
  return { bg: S.secondaryContainer, fg: S.onSecondaryContainer, radius: RADIUS.button };
}

function CalcKey(label, width, height, scientific) {
  var st = keyStyle(label);
  var size = label.length > 2 ? 15 : (scientific ? 18 : 22);
  return Frame({
    name: 'Key/' + label, w: width, h: height, radius: st.radius,
    layout: 'H', justify: 'CENTER', align: 'CENTER',
    fill: st.bg, stroke: st.stroke, strokeOpacity: st.strokeOpacity, strokeWeight: st.strokeWeight,
    effects: st.elevated ? [shadow(S.primary, 0.35, 6, 2)] : [],
    children: [Text(label, { size: size, weight: 600, line: size + 6, color: st.fg })],
  });
}

function CalcKeypad(scientific) {
  var grid = scientific ? SCI_GRID : BASIC_GRID;
  var cols = scientific ? 5 : 4;
  var gutter = scientific ? 4 : 6;      // EdgeInsets.all() around each key
  var rowH = scientific ? 48 : 64;
  var avail = DEVICE.w - 20;            // symmetric horizontal padding of 10
  var cellW = avail / cols;

  return Frame({
    name: 'Keypad', w: DEVICE.w, layout: 'V', gap: 0, px: 10, pb: scientific ? 4 : 8,
    children: grid.map(function (row, r) {
      return Frame({
        name: 'Row ' + (r + 1), w: avail, layout: 'H', gap: 0,
        children: row.map(function (label) {
          // The wide '=' takes the columns the short final row leaves free.
          var span = (label === '=' && row.length < cols) ? cols - (row.length - 1) : 1;
          return Frame({
            name: 'Cell', w: cellW * span, h: rowH + gutter * 2, layout: 'H',
            justify: 'CENTER', align: 'CENTER', padding: gutter,
            children: [CalcKey(label, cellW * span - gutter * 2, rowH, scientific)],
          });
        }),
      });
    }),
  });
}

function CalcDisplay(o) {
  var pv = o.scientific ? 6 : 10;
  var w = DEVICE.w - 24;

  var statusRow = Frame({
    name: 'StatusRow', w: w - 32, h: 22, layout: 'H', gap: 6, align: 'CENTER',
    children: [
      o.memory ? Frame({
        name: 'MemoryChip', layout: 'H', gap: 4, px: 8, py: 3, radius: 8, align: 'CENTER',
        fill: S.primaryContainer, effects: [shadow(S.primary, 0.15, 4, 1)],
        children: [
          Text('M', { size: 11, weight: 700, line: 14, color: S.onPrimaryContainer }),
          Text(o.memory, { size: 10, weight: 600, line: 13, color: S.onPrimaryContainer }),
        ],
      }) : null,
      Spacer(),
      o.scientific ? Frame({
        name: 'SciChip', layout: 'H', gap: 4, px: 8, py: 3, radius: 8, align: 'CENTER',
        fill: S.secondaryContainer, fillOpacity: 0.8,
        children: [
          Icon('science', 12, S.onSecondaryContainer),
          Text('SCI', { size: 10, weight: 700, line: 13, tracking: 0.5, color: S.onSecondaryContainer }),
        ],
      }) : null,
    ].filter(Boolean),
  });

  var resultStyle = o.scientific ? TYPE.headlineMedium : TYPE.displaySmall;

  return Frame({
    name: 'Display', w: w, layout: 'V', gap: 0, px: 16, pt: pv, pb: pv, radius: RADIUS.card,
    fill: S.surfaceContainerLowest, stroke: S.outlineVariant, strokeOpacity: oa(),
    align: 'MAX',
    children: [
      statusRow,
      Gap(o.scientific ? 6 : 10),
      Text(o.expression, {
        size: o.scientific ? 16 : 20, weight: 400, line: o.scientific ? 22 : 26, tracking: 0.5,
        color: S.onSurfaceVariant, align: 'RIGHT', w: w - 32,
      }),
      Gap(o.scientific ? 2 : 4),
      Frame({
        name: 'ResultRow', w: w - 32, layout: 'H', gap: 0, align: 'CENTER', justify: 'MAX',
        children: [
          Text(o.result, {
            size: resultStyle.size, weight: 700, line: resultStyle.line, tracking: -0.5,
            color: S.onSurface, align: 'RIGHT',
          }),
          Frame({ name: 'CopyBtn', w: 48, h: 48, layout: 'H', justify: 'CENTER', align: 'CENTER',
                  children: [Icon('copy', 20, S.onSurfaceVariant)] }),
        ],
      }),
      Gap(o.scientific ? 2 : 4),
    ],
  });
}

// _ScientificToggle — a two-segment pill; the active half lifts onto `surface`.
function CalcToggle(scientific, historyCount) {
  function half(active, icon, label, badge) {
    var children = [
      Icon(icon, 15, active ? S.primary : S.onSurfaceVariant),
      Text(label, { size: 11, weight: active ? 600 : 500, line: 14,
                    color: active ? S.primary : S.onSurfaceVariant }),
    ];
    if (badge) {
      children.push(Frame({
        name: 'Badge', w: 18, h: 18, radius: 9, layout: 'H', justify: 'CENTER', align: 'CENTER',
        fill: S.primary,
        children: [Text(String(badge), { size: 10, weight: 700, line: 12, color: S.onPrimary })],
      }));
    }
    return GROW(Frame({
      name: 'Half/' + label, h: 48, radius: 9, layout: 'H', gap: 4, px: 8,
      justify: 'CENTER', align: 'CENTER',
      fill: active ? S.surface : undefined,
      effects: active ? [shadow('#000000', 0.06, 4, 1)] : [],
      children: children,
    }));
  }
  return Frame({
    name: 'CalcToggle', w: DEVICE.w - 24, radius: 12, layout: 'H', gap: 4, padding: 3,
    fill: S.surfaceContainerHighest, fillOpacity: 0.4,
    children: [
      half(scientific, 'science', scientific ? 'Scientific ON' : 'Scientific OFF'),
      half(false, 'clock', 'History', historyCount),
    ],
  });
}

function buildCalculatorBasic() {
  return Screen({
    name: 'Calculator / Basic', navIndex: 3,
    appBar: AppBar('Calculator'),
    children: [
      Frame({ name: 'DisplayPad', w: DEVICE.w, px: 12, py: 4, layout: 'V',
              children: [CalcDisplay({ expression: '1,248 × 37', result: '46,176', memory: '1,024' })] }),
      Frame({ name: 'TogglePad', w: DEVICE.w, px: 12, py: 4, layout: 'V',
              children: [CalcToggle(false, 12)] }),
      Spacer(),
      CalcKeypad(false),
    ],
  });
}

function buildCalculatorScientific() {
  return Screen({
    name: 'Calculator / Scientific', navIndex: 3,
    appBar: AppBar('Calculator'),
    children: [
      Frame({ name: 'DisplayPad', w: DEVICE.w, px: 12, py: 4, layout: 'V',
              children: [CalcDisplay({ expression: 'sin(π÷6) + √2', result: '1.9142135624',
                                       memory: '1,024', scientific: true })] }),
      Frame({ name: 'TogglePad', w: DEVICE.w, px: 12, py: 2, layout: 'V',
              children: [CalcToggle(true, 12)] }),
      Spacer(),
      CalcKeypad(true),
    ],
  });
}

function buildCalcHistorySheet() {
  var w = DEVICE.w - 32;
  var history = [
    { e: '1,248 × 37', r: '46,176' },
    { e: 'sin(π÷6) + √2', r: '1.9142135624' },
    { e: '(450 + 275) ÷ 3', r: '241.6666666667' },
    { e: '18% × 2,400', r: '432' },
    { e: '2^10', r: '1,024' },
    { e: 'log(1000)', r: '3' },
  ];
  return SheetScreen({
    name: 'Calculator / History sheet',
    children: [
      Frame({
        name: 'SheetHead', w: DEVICE.w, px: 20, pt: 4, pb: 12, layout: 'H', align: 'CENTER',
        children: [
          Icon('clock', 22, S.onSurface),
          Gap(10, true),
          Text('History', { style: 'titleLarge', weight: 700, tracking: -0.2, color: S.onSurface }),
          Spacer(),
          Chip('Clear all', { icon: 'delete', fill: S.errorContainer, color: S.onErrorContainer, h: 36, px: 12 }),
        ],
      }),
      Frame({ name: 'Divider', w: DEVICE.w, h: 1, fill: S.outlineVariant, fillOpacity: oa() }),
      Frame({
        name: 'HistoryList', w: DEVICE.w, layout: 'V', gap: 8, px: 16, pt: 12,
        children: history.map(function (h) {
          return Card({
            name: 'Entry', w: w, layout: 'H', gap: 12, padding: 14, align: 'CENTER',
            children: [
              GROW(Frame({
                name: 'Expr', layout: 'V', gap: 2, align: 'MAX',
                children: [
                  Text(h.e, { style: 'bodyMedium', tracking: 0.3, color: S.onSurfaceVariant }),
                  Text(h.r, { style: 'titleMedium', weight: 700, tracking: -0.2, color: S.onSurface }),
                ],
              })),
              Icon('close', 18, S.onSurfaceVariant, { opacity: 0.6 }),
            ],
          });
        }),
      }),
    ],
  });
}


// =============================================================================
// SOURCE: src/54-life.js
// =============================================================================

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


// =============================================================================
// SOURCE: src/55-settings.js
// =============================================================================

// =============================================================================
// Settings — lib/features/settings.dart
// =============================================================================

// _ThemePreviewCard — a miniature phone showing the scheme in each mode.
function ThemePreviewCard(label, selected, previewScheme, width) {
  var ps = previewScheme;
  var phoneW = width - 24, phoneH = 92;

  var phone = Frame({
    name: 'Preview', w: phoneW, h: phoneH, radius: 12, layout: 'V', gap: 0, clip: true,
    fill: ps.surface, stroke: S.outlineVariant, strokeOpacity: oa(),
    children: [
      Frame({ name: 'MiniBar', w: phoneW, h: 18, layout: 'H', px: 8, align: 'CENTER', fill: ps.surface,
              children: [Rect({ name: 'T', w: 30, h: 5, radius: 2.5, fill: ps.onSurface })] }),
      Frame({
        name: 'MiniBody', w: phoneW, layout: 'V', gap: 5, px: 8, pt: 4,
        children: [
          Rect({ name: 'Card', w: phoneW - 16, h: 18, radius: 5, fill: ps.primaryContainer }),
          Rect({ name: 'Line', w: phoneW - 16, h: 10, radius: 3, fill: ps.surfaceContainerHighest }),
          Rect({ name: 'Line', w: (phoneW - 16) * 0.7, h: 10, radius: 3, fill: ps.surfaceContainerHighest }),
        ],
      }),
      Spacer(),
      Frame({
        name: 'MiniNav', w: phoneW, h: 20, layout: 'H', gap: 6, justify: 'CENTER', align: 'CENTER',
        fill: ps.surfaceContainer,
        children: [
          Rect({ name: 'D', w: 16, h: 6, radius: 3, fill: ps.primary }),
          Rect({ name: 'D', w: 10, h: 6, radius: 3, fill: ps.onSurfaceVariant }),
          Rect({ name: 'D', w: 10, h: 6, radius: 3, fill: ps.onSurfaceVariant }),
        ],
      }),
    ],
  });

  return Frame({
    name: 'ThemeCard/' + label, w: width, layout: 'V', gap: 8, padding: 12, radius: 16, align: 'CENTER',
    fill: selected ? S.primaryContainer : S.surfaceContainerHighest,
    fillOpacity: selected ? 1 : 0.4,
    stroke: selected ? S.primary : S.outlineVariant,
    strokeOpacity: selected ? 1 : oa(),
    strokeWeight: selected ? 2 : 1,
    children: [
      phone,
      Frame({
        name: 'Label', layout: 'H', gap: 4, align: 'CENTER',
        children: [
          selected ? Icon('check_circle', 14, S.onPrimaryContainer) : null,
          Text(label, {
            size: 12, weight: selected ? 700 : 500, line: 16,
            color: selected ? S.onPrimaryContainer : S.onSurfaceVariant,
          }),
        ].filter(Boolean),
      }),
    ],
  });
}

var SEED_PRESETS = ['#2196F3', '#3F51B5', '#009688', '#4CAF50', '#FF9800',
                    '#F44336', '#E91E63', '#9C27B0', '#607D8B'];

function AppearanceSection(schemes) {
  var w = DEVICE.w - 32 - 32;          // section card inner width
  var cardW = (w - 16) / 3;
  return SectionCard([
    SectionHeader('palette', 'Appearance'),
    Frame({
      name: 'ThemeCards', w: w, layout: 'H', gap: 8,
      children: [
        ThemePreviewCard('Light', !IS_DARK, schemes.light, cardW),
        ThemePreviewCard('Dark', IS_DARK, schemes.dark, cardW),
        ThemePreviewCard('System', false, IS_DARK ? schemes.dark : schemes.light, cardW),
      ],
    }),
    Gap(16),
    Text('SEED COLOUR', { style: 'labelMedium', weight: 700, tracking: 1.1, color: S.onSurfaceVariant }),
    Gap(10),
    Frame({
      name: 'Seeds', w: w, layout: 'H', gap: 10, wrap: true,
      children: SEED_PRESETS.map(function (c, i) {
        var sel = i === 0;
        return Frame({
          name: 'Seed', w: 36, h: 36, radius: 18, layout: 'H', justify: 'CENTER', align: 'CENTER',
          fill: c, stroke: sel ? S.onSurface : undefined, strokeWeight: 3,
          children: sel ? [Icon('check', 16, '#FFFFFF')] : [],
        });
      }).concat([
        Frame({
          name: 'CustomSeed', w: 36, h: 36, radius: 18, layout: 'H', justify: 'CENTER', align: 'CENTER',
          stroke: S.outline, strokeWeight: 2, children: [Icon('add', 16, S.onSurfaceVariant)],
        }),
      ]),
    }),
    Gap(8),
    SwitchTile({ icon: 'visibility', title: 'Use dynamic colour',
                 subtitle: 'Follow the system wallpaper palette', on: false, subtitleW: w - 100 }),
    ListTile({ icon: 'restore', title: 'Reset All Settings',
               subtitle: 'Restore all settings to default values', subtitleW: w - 100,
               trailing: Icon('chevron_right', 20, S.onSurfaceVariant) }),
  ]);
}

function NotificationsSection() {
  var w = DEVICE.w - 64;
  return SectionCard([
    SectionHeader('notifications', 'Notifications'),
    SwitchTile({ icon: 'notifications', title: 'Enable Notifications',
                 subtitle: 'Master switch for all reminders', on: true, subtitleW: w - 100 }),
    SwitchTile({ icon: 'check_circle', title: 'Habit Reminders',
                 subtitle: 'Daily nudges for your habits', on: true, subtitleW: w - 100 }),
    SwitchTile({ icon: 'calendar', title: 'Event Reminders',
                 subtitle: 'Get notified before calendar events', on: true, subtitleW: w - 100 }),
  ]);
}

function DataSection() {
  var w = DEVICE.w - 64;
  return SectionCard([
    SectionHeader('folder', 'Data'),
    ListTile({ icon: 'upload', title: 'Export Backup',
               subtitle: 'Save all your data to a JSON file', subtitleW: w - 100,
               trailing: Icon('chevron_right', 20, S.onSurfaceVariant) }),
    ListTile({ icon: 'download', title: 'Import Data',
               subtitle: 'Restore data from an existing backup file', subtitleW: w - 100,
               trailing: Icon('chevron_right', 20, S.onSurfaceVariant) }),
    Frame({
      name: 'DangerTile', w: w, radius: 14, px: 12, py: 4, layout: 'V',
      fill: S.errorContainer, fillOpacity: 0.4,
      children: [
        ListTile({ w: w - 24, icon: 'delete', iconColor: S.error, title: 'Clear All Data', titleColor: S.error,
                   subtitle: 'Permanently delete everything on this device',
                   trailing: Icon('chevron_right', 20, S.error) }),
      ],
    }),
  ]);
}

function LifeTrackerSection() {
  var w = DEVICE.w - 64;
  return SectionCard([
    SectionHeader('hourglass', 'Life Tracker'),
    ListTile({ icon: 'calendar', title: 'Date of Birth', subtitle: 'April 12, 1995', subtitleW: w - 100,
               trailing: Icon('chevron_right', 20, S.onSurfaceVariant) }),
    ListTile({ icon: 'tune', title: 'Life Expectancy', subtitle: '80 years', subtitleW: w - 100,
               trailing: Icon('chevron_right', 20, S.onSurfaceVariant) }),
    ListTile({ icon: 'restore', iconColor: S.error, title: 'Reset Life Tracker', titleColor: S.error,
               subtitle: 'Remove date of birth and reset metrics', subtitleW: w - 100,
               trailing: Icon('chevron_right', 20, S.error) }),
  ]);
}

function CalculatorSection() {
  var w = DEVICE.w - 64;
  return SectionCard([
    SectionHeader('calculate', 'Calculator'),
    SwitchTile({ icon: 'science', title: 'Scientific Mode',
                 subtitle: 'Show trigonometric and log functions', on: false, subtitleW: w - 100 }),
    SwitchTile({ icon: 'copy', title: 'Copy on Tap',
                 subtitle: 'Tap result to copy to clipboard', on: true, subtitleW: w - 100 }),
    ListTile({ icon: 'delete', title: 'Clear Calculator History',
               subtitle: 'Delete all calculator history entries', subtitleW: w - 100,
               trailing: Icon('chevron_right', 20, S.onSurfaceVariant) }),
  ]);
}

function AboutSection() {
  var w = DEVICE.w - 64;
  return SectionCard([
    SectionHeader('info', 'About'),
    ListTile({ icon: 'dashboard', title: 'Personal App', subtitle: 'Version 1.5.4 (build 10)', subtitleW: w - 100 }),
    ListTile({ icon: 'code', title: 'Source Code', subtitle: 'View open source code on GitHub', subtitleW: w - 100,
               trailing: Icon('chevron_right', 20, S.onSurfaceVariant) }),
    ListTile({ icon: 'article', title: 'Open Source Licences',
               subtitle: 'View third-party open source licenses', subtitleW: w - 100,
               trailing: Icon('chevron_right', 20, S.onSurfaceVariant) }),
    ListTile({ icon: 'replay', title: 'Replay Tutorial', subtitle: 'Restart the onboarding walkthrough',
               subtitleW: w - 100, trailing: Icon('chevron_right', 20, S.onSurfaceVariant) }),
  ]);
}

// Settings is three screenfuls long, so it is drawn as three phone-sized
// boards scrolled to the top, middle and bottom rather than one tall board.
function buildSettings(schemes, page) {
  page = page || 0;
  return Screen({
    name: 'Settings / All sections (' + (page + 1) + ' of 3)', navIndex: 5, scroll: true, scrollPage: page,
    appBar: AppBar('Settings'),
    px: 16, pt: 12, pb: 36, gap: 16,
    children: [
      AppearanceSection(schemes),
      NotificationsSection(),
      DataSection(),
      LifeTrackerSection(),
      CalculatorSection(),
      AboutSection(),
    ],
  });
}

function buildClearDataDialog() {
  return DialogScreen({
    name: 'Settings / Clear data dialog',
    title: 'Clear All Data?',
    icon: 'warning', iconSize: 40, iconColor: S.error,
    body: 'This will permanently delete all your notes, habits, events, calculator history, and settings. This action cannot be undone.',
    actions: [{ label: 'Cancel' }, { label: 'Delete All', danger: true }],
  });
}

function buildFinalConfirmDialog() {
  var body = Frame({
    name: 'ConfirmBody', layout: 'V', gap: 14, align: 'CENTER', w: 256,
    children: [
      Text('Type DELETE to confirm you want to erase everything on this device.', {
        style: 'bodyMedium', tracking: 0, color: S.onSurfaceVariant, align: 'CENTER', w: 256,
      }),
      TextField({ w: 256, value: 'DELETE', focused: true }),
    ],
  });
  return DialogScreen({
    name: 'Settings / Final confirmation',
    title: 'Final Confirmation',
    icon: 'shield', iconColor: S.error,
    bodyNode: body,
    actions: [{ label: 'Cancel' }, { label: 'Erase', danger: true }],
  });
}

function buildAboutDialog() {
  var body = Frame({
    name: 'AboutBody', layout: 'V', gap: 12, align: 'CENTER', w: 256,
    children: [
      Text('Personal App', { style: 'titleMedium', weight: 700, tracking: -0.1, color: S.onSurface }),
      Text('Version 1.5.4 (build 10)', { style: 'bodySmall', color: S.onSurfaceVariant }),
      Text('A handcrafted personal productivity suite: notes, habits, calendar, calculator and life analytics. All data stays on this device.', {
        style: 'bodyMedium', tracking: 0, color: S.onSurfaceVariant, align: 'CENTER', w: 256,
      }),
      Frame({
        name: 'Links', layout: 'H', gap: 8, justify: 'CENTER', w: 256,
        children: [
          Chip('GitHub', { icon: 'code', h: 34, px: 12 }),
          Chip('Licences', { icon: 'article', h: 34, px: 12 }),
        ],
      }),
    ],
  });
  return DialogScreen({
    name: 'Settings / About dialog',
    title: 'About',
    icon: 'info',
    bodyNode: body,
    actions: [{ label: 'Close' }],
  });
}


// =============================================================================
// SOURCE: src/56-onboarding.js
// =============================================================================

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


// =============================================================================
// SOURCE: src/80-fidelity.js
// =============================================================================

// =============================================================================
// Fidelity levels
// -----------------------------------------------------------------------------
// The screen builders draw High fidelity. Medium and Low are derived from a
// finished High board by a single pass over its node tree, not by a second set
// of builders. That guarantees all three levels share exactly the same layout,
// which is the whole point of showing them side by side, and it means High
// fidelity output is not touched at all.
//
//   Medium  Greyscale and flat: real text, real icons, real type scale and
//           spacing, but no colour, gradients or shadows. Each colour becomes
//           the grey with the same relative luminance, so every contrast ratio
//           on the board (which WCAG defines purely from luminance) survives.
//
//   Low     A five-step grey ramp, no effects, tight corners, icons reduced to
//           placeholder dots and body copy drawn as grey lines. Titles,
//           labels, numbers and button text stay readable, because a
//           wireframe whose navigation cannot be read cannot be reviewed.
// =============================================================================

var FIDELITY_LEVELS = ['low', 'medium', 'high'];
var FIDELITY_LABEL = { low: 'Low fidelity', medium: 'Medium fidelity', high: 'High fidelity' };
var FIDELITY_SUFFIX = { low: 'Low', medium: 'Medium', high: 'High' };

// Luminance thresholds (linear, 0..1) for Low fidelity's grey ramp.
var LOW_RAMP = [
  { min: 0.93, hex: '#FFFFFF' },
  { min: 0.75, hex: '#F0F0F0' },
  { min: 0.45, hex: '#DADADA' },
  { min: 0.15, hex: '#A8A8A8' },
  { min: 0,    hex: '#4A4A4A' },
];

// Body copy is greeked in Low fidelity; labels, titles and large text are not.
// Bold text is a heading or label by convention here, so it greeks only when it
// is long enough to be a sentence.
var GREEK_MIN_CHARS = 24;
var GREEK_MIN_CHARS_BOLD = 48;
var GREEK_MAX_SIZE = 16;
var LOW_MAX_RADIUS = 4;

function srgbToLinear(c) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c) {
  var v = c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  return Math.max(0, Math.min(1, v));
}

// WCAG relative luminance of an { r, g, b } colour in 0..1 sRGB.
function relativeLuminance(c) {
  return 0.2126 * srgbToLinear(c.r) + 0.7152 * srgbToLinear(c.g) + 0.0722 * srgbToLinear(c.b);
}

function greyForLuminance(y) {
  var v = linearToSrgb(y);
  return { r: v, g: v, b: v };
}

function lowRampColor(y) {
  for (var i = 0; i < LOW_RAMP.length; i++) {
    if (y >= LOW_RAMP[i].min) return hexToRgb(LOW_RAMP[i].hex);
  }
  return hexToRgb(LOW_RAMP[LOW_RAMP.length - 1].hex);
}

function convertColor(c, level) {
  var y = relativeLuminance(c);
  return level === 'low' ? lowRampColor(y) : greyForLuminance(y);
}

// Returns the converted paint, or null to drop it.
function convertPaint(paint, level) {
  if (!paint || paint.visible === false) return paint;
  if (paint.type === 'SOLID') {
    return {
      type: 'SOLID',
      color: convertColor(paint.color, level),
      opacity: paint.opacity === undefined ? 1 : paint.opacity,
    };
  }
  if (paint.type === 'GRADIENT_LINEAR' || paint.type === 'GRADIENT_RADIAL' ||
      paint.type === 'GRADIENT_ANGULAR' || paint.type === 'GRADIENT_DIAMOND') {
    // A gradient is a high-fidelity flourish: flatten it to one grey at the
    // average luminance and alpha of its stops.
    var stops = paint.gradientStops || [];
    if (!stops.length) return null;
    var y = 0, a = 0;
    stops.forEach(function (s) {
      y += relativeLuminance(s.color);
      a += s.color.a === undefined ? 1 : s.color.a;
    });
    y /= stops.length;
    a /= stops.length;
    var opacity = (paint.opacity === undefined ? 1 : paint.opacity) * a;
    return {
      type: 'SOLID',
      color: level === 'low' ? lowRampColor(y) : greyForLuminance(y),
      opacity: Math.max(0, Math.min(1, opacity)),
    };
  }
  // Image and video paints do not occur in this plugin; drop them rather than
  // leave colour behind.
  return null;
}

function convertPaints(paints, level) {
  var out = [];
  for (var i = 0; i < paints.length; i++) {
    var p = convertPaint(paints[i], level);
    if (p) out.push(p);
  }
  return out;
}

function isIconNode(node) {
  return node.type === 'FRAME' && typeof node.name === 'string' && node.name.indexOf('icon/') === 0;
}

function isAutoLayout(node) {
  return !!(node && node.layoutMode && node.layoutMode !== 'NONE');
}

// The first visible stroke or fill colour inside an icon, so its placeholder
// can stay light on a dark button and dark on a light surface.
function iconInkLuminance(node) {
  var found = null;
  (function walk(n) {
    if (found !== null) return;
    var paints = [];
    if (Array.isArray(n.strokes)) paints = paints.concat(n.strokes);
    if (Array.isArray(n.fills)) paints = paints.concat(n.fills);
    for (var i = 0; i < paints.length; i++) {
      if (paints[i] && paints[i].type === 'SOLID') { found = relativeLuminance(paints[i].color); return; }
    }
    (n.children || []).forEach(walk);
  })(node);
  return found === null ? 0 : found;
}

function lowIconPlaceholder(icon) {
  var light = iconInkLuminance(icon) > 0.5;
  var size = Math.min(icon.width, icon.height);
  while (icon.children.length) icon.children[0].remove();
  icon.fills = [];
  icon.strokes = [];
  var dot = Circle({
    name: 'Icon placeholder',
    size: Math.max(4, Math.round(size * 0.7)),
    fill: light ? '#FFFFFF' : '#BDBDBD',
    fillOpacity: light ? 0.7 : 1,
  });
  icon.appendChild(dot);
  dot.x = Math.round((icon.width - dot.width) / 2);
  dot.y = Math.round((icon.height - dot.height) / 2);
}

function clampRadiusForLow(node) {
  var w = node.width, h = node.height;
  var pill = Math.min(w, h) / 2 - 0.5;
  function clamp(r) {
    if (typeof r !== 'number' || r <= LOW_MAX_RADIUS) return r;
    return r >= pill ? r : LOW_MAX_RADIUS; // pills and circles keep their shape
  }
  // Only write when the value changes: re-assigning an untouched radius on a
  // vector or ellipse is needless work and some node types are strict about it.
  if (typeof node.cornerRadius === 'number') {
    var r = clamp(node.cornerRadius);
    if (r !== node.cornerRadius) node.cornerRadius = r;
  } else if ('topLeftRadius' in node) {
    // Mixed corners (bottom sheets round only the top).
    ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius'].forEach(function (k) {
      if (typeof node[k] === 'number') {
        var c = clamp(node[k]);
        if (c !== node[k]) node[k] = c;
      }
    });
  }
}

function shouldGreek(t) {
  var chars = String(t.characters || '').trim();
  var size = typeof t.fontSize === 'number' ? t.fontSize : 14;
  if (size > GREEK_MAX_SIZE) return false;
  var style = (t.fontName && t.fontName.style) || '';
  var bold = /Bold|Black|Semi/.test(style);
  return chars.length >= (bold ? GREEK_MIN_CHARS_BOLD : GREEK_MIN_CHARS);
}

// Replace a text node with grey lines of the same footprint, so the layout
// around it does not move by a single pixel.
function greekText(t) {
  var parent = t.parent;
  if (!parent) return;
  var w = t.width, h = t.height;
  var size = typeof t.fontSize === 'number' ? t.fontSize : 14;
  var lineH = (t.lineHeight && t.lineHeight.unit === 'PIXELS') ? t.lineHeight.value : size * 1.35;
  // Whole lines only: rounding up would draw a line the box cannot hold.
  var lines = Math.max(1, Math.floor(h / lineH + 0.001));
  var barH = Math.max(4, Math.round(size * 0.55));
  var spacing = Math.max(0, lineH - barH);

  var ink = { r: 0.29, g: 0.29, b: 0.29 };
  if (Array.isArray(t.fills) && t.fills[0] && t.fills[0].type === 'SOLID') ink = t.fills[0].color;
  var light = relativeLuminance(ink) > 0.5;

  // Single-line text that does not fill its box gets a bar of roughly its own
  // length, so short and long strings still read differently.
  var natural = Math.min(w, Math.max(barH * 3, String(t.characters).length * size * 0.5));

  var align = t.textAlignHorizontal === 'CENTER' ? 'CENTER'
    : (t.textAlignHorizontal === 'RIGHT' ? 'MAX' : 'MIN');
  var bars = [];
  for (var i = 0; i < lines; i++) {
    var last = i === lines - 1;
    var bw = lines === 1 ? natural : (last ? Math.max(barH * 3, Math.round(w * 0.6)) : w);
    bars.push(Rect({
      name: 'Line', w: Math.max(1, Math.round(bw)), h: barH, radius: barH / 2,
      fill: light ? '#FFFFFF' : '#C8C8C8', fillOpacity: light ? 0.55 : 1,
    }));
  }
  var block = Frame({
    name: 'Text placeholder', w: Math.max(1, w), h: Math.max(1, h), layout: 'V', gap: spacing,
    pt: Math.max(0, Math.floor((lineH - barH) / 2)), align: align, children: bars,
  });
  block.fills = [];

  var index = parent.children.indexOf(t);
  parent.insertChild(index, block);
  if (isAutoLayout(parent)) {
    if (t.layoutPositioning === 'ABSOLUTE') {
      block.layoutPositioning = 'ABSOLUTE';
      block.x = t.x;
      block.y = t.y;
    } else {
      if (t.layoutAlign && t.layoutAlign !== 'INHERIT') block.layoutAlign = t.layoutAlign;
      if (t.layoutGrow) block.layoutGrow = t.layoutGrow;
    }
  } else {
    block.x = t.x;
    block.y = t.y;
  }
  t.remove();
}

/**
 * Convert a finished High-fidelity board, in place, to `level`.
 * 'high' is a no-op.
 */
function applyFidelity(root, level) {
  if (level !== 'low' && level !== 'medium') return;
  var low = level === 'low';
  var toGreek = [];
  var icons = [];

  (function walk(node) {
    if (Array.isArray(node.fills) && node.fills.length) node.fills = convertPaints(node.fills, level);
    if (Array.isArray(node.strokes) && node.strokes.length) node.strokes = convertPaints(node.strokes, level);
    if (Array.isArray(node.effects) && node.effects.length) node.effects = [];

    if (low) {
      if (node !== root && node.type !== 'TEXT') clampRadiusForLow(node);
      if (isIconNode(node)) { icons.push(node); return; }
      if (node.type === 'TEXT' && shouldGreek(node)) toGreek.push(node);
    }
    var kids = node.children ? node.children.slice() : [];
    for (var i = 0; i < kids.length; i++) walk(kids[i]);
  })(root);

  // Structural edits happen after the walk so it never visits a removed node.
  icons.forEach(lowIconPlaceholder);
  toGreek.forEach(greekText);
}


// =============================================================================
// SOURCE: src/90-main.js
// =============================================================================

// =============================================================================
// Entry point
// =============================================================================

// One entry per board, in drawing order. The panel lists these so any single
// screen can be picked, and a whole-group selection builds them in exactly the
// order the plugin always has.
var SCREENS = [];

function registerScreen(id, group, label, build) {
  SCREENS.push({ id: id, group: group, label: label, build: build });
}

ONBOARDING_PAGES.forEach(function (page, i) {
  registerScreen('onboarding-' + (i + 1), 'Onboarding', (i + 1) + '. ' + page.title, function () { buildOnboardingPage(i); });
});
registerScreen('notes-list', 'Notes', 'List', buildNotesList);
registerScreen('notes-grid', 'Notes', 'Grid', buildNotesGrid);
registerScreen('notes-empty', 'Notes', 'Empty', buildNotesEmpty);
registerScreen('notes-editor', 'Notes', 'Editor', buildNoteEditor);
registerScreen('notes-options', 'Notes', 'Options sheet', buildNoteOptionsSheet);
registerScreen('notes-trash', 'Notes', 'Trash sheet', buildTrashSheet);
registerScreen('habits-today', 'Habits', 'Today', buildHabitsToday);
registerScreen('habits-analytics', 'Habits', 'Analytics', buildHabitsAnalytics);
registerScreen('habits-empty', 'Habits', 'Empty', buildHabitsEmpty);
registerScreen('habits-add', 'Habits', 'Add habit sheet', buildAddHabitSheet);
registerScreen('habits-colour', 'Habits', 'Colour picker', buildHabitColorDialog);
registerScreen('calendar-month', 'Calendar', 'Month', buildCalendarMonth);
registerScreen('calendar-week', 'Calendar', 'Week', buildCalendarWeek);
registerScreen('calendar-day', 'Calendar', 'Day', buildCalendarDay);
registerScreen('calendar-agenda', 'Calendar', 'Agenda', buildCalendarAgenda);
registerScreen('calendar-agenda-empty', 'Calendar', 'Agenda empty', buildCalendarAgendaEmpty);
registerScreen('calendar-editor', 'Calendar', 'Event editor sheet', buildEventEditorSheet);
registerScreen('calendar-day-detail', 'Calendar', 'Day detail sheet', buildDayDetailSheet);
registerScreen('calculator-basic', 'Calculator', 'Basic', buildCalculatorBasic);
registerScreen('calculator-scientific', 'Calculator', 'Scientific', buildCalculatorScientific);
registerScreen('calculator-history', 'Calculator', 'History sheet', buildCalcHistorySheet);
registerScreen('life-setup', 'Life', 'Setup', buildLifeEmpty);
registerScreen('life-journey', 'Life', 'Journey', buildLifeMain);
registerScreen('life-expectancy', 'Life', 'Expectancy dialog', buildLifeExpectancyDialog);
registerScreen('settings-all', 'Settings', 'All sections (1 of 3)', function (schemes) { buildSettings(schemes, 0); });
registerScreen('settings-all-2', 'Settings', 'All sections (2 of 3)', function (schemes) { buildSettings(schemes, 1); });
registerScreen('settings-all-3', 'Settings', 'All sections (3 of 3)', function (schemes) { buildSettings(schemes, 2); });
registerScreen('settings-clear', 'Settings', 'Clear data dialog', buildClearDataDialog);
registerScreen('settings-confirm', 'Settings', 'Final confirmation', buildFinalConfirmDialog);
registerScreen('settings-about', 'Settings', 'About dialog', buildAboutDialog);

// Builds every selected screen, in registry order, into BUILT.
function buildScreens(selected, schemes) {
  SCREENS.forEach(function (screen) {
    if (!selected[screen.id]) return;
    setGroup(screen.group);
    setScreen(screen.id);
    screen.build(schemes);
  });
  setScreen(null);
}

// `screens` (ids) wins; otherwise `groups`; otherwise everything.
function resolveSelection(msg) {
  var selected = {};
  var count = 0;
  if (msg.screens && msg.screens.length) {
    SCREENS.forEach(function (screen) {
      if (msg.screens.indexOf(screen.id) !== -1) { selected[screen.id] = true; count++; }
    });
  } else {
    var groups = (msg.groups && msg.groups.length) ? msg.groups : GROUP_ORDER.slice();
    SCREENS.forEach(function (screen) {
      if (groups.indexOf(screen.group) !== -1) { selected[screen.id] = true; count++; }
    });
  }
  return { selected: selected, count: count };
}

var GROUP_ORDER = ['Onboarding', 'Notes', 'Habits', 'Calendar', 'Calculator', 'Life', 'Settings'];

// --- canvas layout --------------------------------------------------------------
// Figma draws every top-level frame's name just above its top edge, at a fixed
// on-screen size, so the band directly above a board grows taller the further
// you zoom out. Nothing of ours may sit there: labels live in a left gutter
// (stacked) or below the boards (side by side), and boards are spaced so the
// name band stays clear down to 10% zoom.
var NAME_BAND = 160;          // Figma's frame-name band at 10% zoom, in canvas px
var FRAME_GAP = 64;           // between boards in a row
var ROW_GAP = NAME_BAND + 40; // between rows: keeps the next row's names clear
var BAND_GAP = 360;           // between features
var GUTTER = 900;             // left margin that holds the labels
var HEAD_GAP = 120;           // heading to first band

// Label sizes, in canvas px. Boards are usually viewed at 15-30% zoom, so
// these read at roughly 10-30 on-screen px, like Figma's own frame names.
var HEADING_SIZE = 120;
var GROUP_SIZE = 88;
var ROW_SIZE = 52;
var CAPTION_SIZE = 52;
var LEVEL_SIZE = 44;
var RUN_GAP = 400;            // between a new run and whatever is already on the page

function buildFidelityRow(label, short, level, seed, isDark, selected, schemes) {
  BUILT = [];
  IS_DARK = isDark;
  S = buildScheme(seed, isDark);
  buildScreens(selected, schemes);
  var entries = BUILT.slice();
  entries.forEach(function (entry) {
    applyFidelity(entry.frame, level);
    entry.frame.name = entry.frame.name + ' · ' + short;
  });
  return { label: label, short: short, entries: entries };
}

function canvasLabel(text, x, y, size, weight, ink, name) {
  var t = Text(text, { size: size, weight: weight, tracking: size >= 28 ? -0.5 : 0, color: ink });
  t.name = 'Label / ' + (name || text);
  t.x = x;
  t.y = y;
  return t;
}

// Stacked: one row per level inside each feature band. The level of a row is
// written in the left gutter, level with the row, so a screen's versions form
// a column and nothing is printed above a board.
function layoutStacked(rows, heading, ink) {
  canvasLabel(heading, -GUTTER, 0, HEADING_SIZE, 800, ink, 'Heading / ' + heading);
  var y = HEADING_SIZE * 1.3 + HEAD_GAP + NAME_BAND;

  GROUP_ORDER.forEach(function (group) {
    var present = rows.filter(function (row) {
      return row.entries.some(function (e) { return e.group === group; });
    });
    if (!present.length) return;

    canvasLabel(group, -GUTTER, y, GROUP_SIZE, 800, ink, group);
    present.forEach(function (row, i) {
      canvasLabel(row.label, -GUTTER, y + (i === 0 ? GROUP_SIZE * 1.4 : 0), ROW_SIZE, 600, ink, group + ' / ' + row.label);
      var x = 0;
      var tallest = 0;
      row.entries.forEach(function (entry) {
        if (entry.group !== group) return;
        entry.frame.x = x;
        entry.frame.y = y;
        x += entry.frame.width + FRAME_GAP;
        if (entry.frame.height > tallest) tallest = entry.frame.height;
      });
      y += tallest + ROW_GAP;
    });
    y += BAND_GAP - ROW_GAP;
  });
}

// Side by side: each screen's levels sit next to each other on a shared panel.
// The screen's name heads the panel, a full name band above the boards, and
// each level's name is written underneath its board.
var SET_PAD = 40;
var SET_GAP = 120;
var LEVEL_GAP = 48;
var SET_TITLE_H = 72;
var LEVEL_CAPTION_GAP = 24;
var LEVEL_CAPTION_H = 60;

function layoutSideBySide(rows, heading, ink) {
  canvasLabel(heading, 0, 0, HEADING_SIZE, 800, ink, 'Heading / ' + heading);
  var y = HEADING_SIZE * 1.3 + HEAD_GAP;

  GROUP_ORDER.forEach(function (group) {
    var screens = SCREENS.filter(function (screen) {
      return screen.group === group && rows.some(function (row) {
        return row.entries.some(function (e) { return e.screen === screen.id; });
      });
    });
    if (!screens.length) return;

    canvasLabel(group, 0, y, GROUP_SIZE, 800, ink, group);
    y += GROUP_SIZE * 1.5;

    var x = 0;
    var tallestSet = 0;
    screens.forEach(function (screen) {
      var setX = x;
      var innerX = setX + SET_PAD;
      var boardsY = y + SET_PAD + SET_TITLE_H + NAME_BAND;
      var tallest = 0;
      var placed = [];

      canvasLabel(group + ' / ' + screen.label, innerX, y + SET_PAD, CAPTION_SIZE, 700, ink, group + ' / ' + screen.label);

      rows.forEach(function (row) {
        var entry = null;
        for (var i = 0; i < row.entries.length; i++) {
          if (row.entries[i].screen === screen.id) { entry = row.entries[i]; break; }
        }
        if (!entry) return;
        entry.frame.x = innerX;
        entry.frame.y = boardsY;
        placed.push({ x: innerX, row: row });
        innerX += entry.frame.width + LEVEL_GAP;
        if (entry.frame.height > tallest) tallest = entry.frame.height;
      });
      placed.forEach(function (p) {
        canvasLabel(p.row.short, p.x, boardsY + tallest + LEVEL_CAPTION_GAP, LEVEL_SIZE, 700, ink,
          group + ' / ' + screen.label + ' / ' + p.row.short);
      });

      var setW = innerX - LEVEL_GAP + SET_PAD - setX;
      var setH = SET_PAD + SET_TITLE_H + NAME_BAND + tallest + LEVEL_CAPTION_GAP + LEVEL_CAPTION_H + SET_PAD;
      // A soft panel behind each set, kept underneath everything on the page.
      var panel = Rect({ name: 'Set / ' + group + ' / ' + screen.label, w: setW, h: setH, radius: 32, fill: ink, fillOpacity: 0.07 });
      figma.currentPage.insertChild(0, panel);
      panel.x = setX;
      panel.y = y;

      x = setX + setW + SET_GAP;
      if (setH > tallestSet) tallestSet = setH;
    });
    y += tallestSet + BAND_GAP;
  });
}

function generateFidelities(seed, selected, mode, levels, layout, schemes) {
  var rows = [];
  // Wireframes are drawn on the light scheme: a greyscale dark-mode wireframe
  // says nothing a light one does not. The theme choice applies to High.
  var both = mode === 'both';
  if (levels.indexOf('low') !== -1) rows.push(buildFidelityRow('Low fidelity', 'Low', 'low', seed, false, selected, schemes));
  if (levels.indexOf('medium') !== -1) rows.push(buildFidelityRow('Medium fidelity', 'Medium', 'medium', seed, false, selected, schemes));
  if (levels.indexOf('high') !== -1) {
    if (mode === 'light' || both) {
      rows.push(buildFidelityRow(both ? 'High fidelity · light' : 'High fidelity', both ? 'High · light' : 'High', 'high', seed, false, selected, schemes));
    }
    if (mode === 'dark' || both) {
      rows.push(buildFidelityRow(both ? 'High fidelity · dark' : 'High fidelity', both ? 'High · dark' : 'High', 'high', seed, true, selected, schemes));
    }
  }
  var heading = levels.map(function (l) { return FIDELITY_SUFFIX[l]; }).join(' · ') + ' fidelity';
  if (layout === 'side' && rows.length > 1) layoutSideBySide(rows, heading, schemes.ink);
  else layoutStacked(rows, heading, schemes.ink);
  var total = 0;
  rows.forEach(function (row) { total += row.entries.length; });
  return total;
}

function generate(msg) {
  var seed = msg.seed || '#2196F3';
  var mode = msg.mode || 'light';
  var layout = msg.layout === 'side' ? 'side' : 'stacked';
  var selection = resolveSelection(msg);
  if (!selection.count) return Promise.reject(new Error('Pick at least one screen.'));
  var selected = selection.selected;
  var levels = (msg.fidelities && msg.fidelities.length)
    ? msg.fidelities.filter(function (l) { return FIDELITY_LEVELS.indexOf(l) !== -1; })
    : ['high'];
  if (!levels.length) levels = ['high'];

  // The Settings theme previews need both schemes regardless of which mode is
  // being drawn, and the labels need a colour that reads on the canvas.
  var schemes = {
    light: buildScheme(seed, false),
    dark: buildScheme(seed, true),
    ink: '#6B7280',
  };

  return resolveFonts().then(function () {
    var page = figma.currentPage;
    page.name = 'Personal App — ' + seed;

    // Remember what was already on the page, so this run can be moved clear of
    // it afterwards instead of being drawn on top of an earlier run.
    var existing = {};
    var rightEdge = null;
    page.children.forEach(function (n) {
      existing[n.id] = true;
      var r = n.x + n.width;
      if (rightEdge === null || r > rightEdge) rightEdge = r;
    });

    var total = generateFidelities(seed, selected, mode, levels, layout, schemes);

    var added = page.children.filter(function (n) { return !existing[n.id]; });
    if (rightEdge !== null && added.length) {
      // Shift by the run's own left edge too: stacked runs keep their labels
      // in a gutter at negative x, which must also clear the earlier run.
      var leftEdge = Math.min.apply(null, added.map(function (n) { return n.x; }));
      var dx = rightEdge + RUN_GAP - leftEdge;
      added.forEach(function (n) { n.x += dx; });
    }
    var boards = added.filter(function (n) { return n.type === 'FRAME'; });
    if (boards.length) figma.viewport.scrollAndZoomIntoView(boards);
    return total;
  });
}

figma.showUI(__html__, { width: 340, height: 660, themeColors: true });

figma.ui.onmessage = function (msg) {
  if (msg.type === 'cancel') {
    figma.closePlugin();
    return;
  }
  if (msg.type === 'ready') {
    // The panel asks for the screen list once it has loaded, so the list it
    // shows always matches what this build can draw.
    figma.ui.postMessage({
      type: 'screens',
      groups: GROUP_ORDER,
      screens: SCREENS.map(function (s) { return { id: s.id, group: s.group, label: s.label }; }),
    });
    return;
  }
  if (msg.type !== 'generate') return;

  // If a run fails part-way, remove everything it added, so a failure never
  // leaves half-built boards on the canvas.
  var before = {};
  figma.currentPage.children.forEach(function (n) { before[n.id] = true; });

  generate(msg).then(function (count) {
    figma.ui.postMessage({ type: 'done', count: count });
    figma.notify('Drew ' + count + ' screens from Personal App.');
  }).catch(function (error) {
    figma.currentPage.children.slice().forEach(function (n) {
      if (!before[n.id]) {
        try { n.remove(); } catch (e) { /* already gone */ }
      }
    });
    var message = (error && error.message) ? error.message : String(error);
    figma.ui.postMessage({ type: 'error', message: message });
    figma.notify('Could not generate: ' + message, { error: true });
  });
};
