// =============================================================================
// Calculator  (website/js/views/calculator.js)
// =============================================================================

var CALC_CARD_W = 520;
var CALC_HIST_W = 400;
var BASIC_KEYS = [['C', 'CE', '⌫', '÷'], ['7', '8', '9', '×'], ['4', '5', '6', '-'], ['1', '2', '3', '+'], ['±', '0', '.', '=']];
var SCI_KEYS = [['MC', 'MR', 'M+', 'M-', '⌫'], ['sin', 'cos', 'tan', 'log', 'ln'], ['(', ')', '^', 'x²', '%'], ['C', 'CE', '√', 'π', '÷'],
  ['7', '8', '9', 'e', '×'], ['4', '5', '6', '±', '-'], ['1', '2', '3', '0', '+'], ['.', '=']];

function keyStyle(k) {
  if (/^[0-9]$/.test(k) || k === '.') return 'num';
  if (k === '=') return 'eq';
  if (k === 'C' || k === 'CE') return 'clr';
  if (/^M/.test(k)) return 'mem';
  if (['÷', '×', '-', '+'].indexOf(k) !== -1) return 'op';
  return 'fn';
}

function Key(k, w, sci) {
  var st = keyStyle(k);
  var bg = S.surfaceContainerHighest, fg = S.onSurface, size = sci ? 18 : 22, stroke;
  if (st === 'num') { bg = S.surfaceContainerLowest; stroke = S.outlineVariant; }
  if (st === 'op') { bg = S.secondaryContainer; fg = S.onSecondaryContainer; size = sci ? 18 : 26; }
  if (st === 'fn' || st === 'mem') { bg = S.surfaceContainerHigh; fg = S.onSurfaceVariant; size = sci ? 15 : 16; }
  if (st === 'clr') { bg = S.tertiaryContainer; fg = S.onTertiaryContainer; }
  if (st === 'eq') { bg = S.primary; fg = S.onPrimary; size = sci ? 18 : 28; }
  var label = k === '⌫' ? Icon('backspace', 26, fg) : T(k, size, 550, fg, { line: size + 6 });
  return Frame({ name: 'Key / ' + k, w: w, h: sci ? 52 : 64, radius: sci ? 18 : 22, layout: 'H', align: 'CENTER', justify: 'CENTER',
    fill: bg, stroke: stroke, children: [label] });
}

function CalcCard(sci, expr, result) {
  var inner = CALC_CARD_W - 32;
  var cols = sci ? 5 : 4, gap = sci ? 8 : 10;
  var kw = (inner - gap * (cols - 1)) / cols;
  var rows = (sci ? SCI_KEYS : BASIC_KEYS).map(function (row) {
    return Frame({ name: 'Key row', layout: 'H', gap: gap, children: row.map(function (k) {
      return Key(k, sci && k === '=' ? kw * 4 + gap * 3 : kw, sci);
    }) });
  });
  var display = Frame({ name: 'Display', layout: 'V', w: inner, h: 154, pt: 12, pr: 18, pb: 16, pl: 18, radius: 22, justify: 'MAX', align: 'MAX',
    fill: S.surfaceContainerLowest, children: [
      T(expr || '', 22, 400, S.onSurfaceVariant, { line: 32 }),
      T(result, 52, 500, S.onSurface, { line: 60, tracking: -1 }),
    ] });
  var copy = IconBtn('content_copy', { disabled: !expr });
  display.appendChild(copy); copy.layoutPositioning = 'ABSOLUTE'; copy.x = inner - 8 - 42; copy.y = 8;
  return Card({ name: 'Calculator', w: CALC_CARD_W, padding: 16, gap: 14, children: [
    display,
    Frame({ name: 'Keypad', layout: 'V', gap: gap, children: rows }),
    T('Keyboard: numbers, + − * / ^ ( ) %, Enter =, Backspace, Esc clears. Scientific: s c t l n r p e q', 12.5, 400, S.onSurfaceVariant, { w: inner, align: 'CENTER', line: 18 }),
  ] });
}

function HistoryCard(items) {
  var inner = CALC_HIST_W - 36;
  var rows = items.map(function (it) {
    return Frame({ name: 'History item', layout: 'H', gap: 4, w: inner, pt: 10, pb: 10, pl: 12, pr: 6, radius: 14, align: 'CENTER', children: [
      Spacer(),
      Frame({ name: 'Entry', layout: 'V', align: 'MAX', children: [T(it[0] + ' =', 13.5, 400, S.onSurfaceVariant, { line: 19 }), T(it[1], 20, 600, S.onSurface, { line: 28 }), T(it[2], 11, 400, S.onSurfaceVariant, { line: 15 })] }),
      Gap(80, true),
    ] });
  });
  return Card({ name: 'History', w: CALC_HIST_W, gap: 8, children: [
    Frame({ name: 'History head', layout: 'H', w: inner, align: 'CENTER', children: [T('History', 18, 600, S.onSurface, { line: 26 }), Spacer(), Btn('text', 'Clear', { icon: 'delete_sweep', danger: true })] }),
    Frame({ name: 'History list', layout: 'V', gap: 4, children: rows }),
  ] });
}

function calcPage(name, sci, expr, result) {
  var head = ViewHead('Calculator', { actions: [Frame({ name: 'Scientific toggle', layout: 'H', gap: 8, h: 40, px: 16, radius: 20, align: 'CENTER',
    fill: sci ? S.secondaryContainer : undefined, stroke: sci ? undefined : S.outline, children: [
      Icon('science', 20, sci ? S.onSecondaryContainer : S.onSurfaceVariant, { fill: sci }),
      T('Scientific ' + (sci ? 'ON' : 'OFF'), 13.5, 650, sci ? S.onSecondaryContainer : S.onSurfaceVariant, { line: 18 })] })] });
  var layout = Frame({ name: 'Calculator layout', layout: 'H', gap: 20, w: CONTENT_W, justify: 'CENTER', align: 'MIN', children: [
    CalcCard(sci, expr, result),
    HistoryCard([['12×(3+4)', '84', 'Today 9:41 AM'], ['2^10', '1,024', 'Today 9:12 AM'], ['1,250,000÷3', '416,666.6666666667', 'Oct 15, 6:20 PM']]),
  ] });
  Page({ name: name, nav: 'calculator', head: head, children: [layout] });
}

function buildCalculatorBasic() { calcPage('Calculator / Basic', false, '12×(3+4)', '84'); }
function buildCalculatorScientific() { calcPage('Calculator / Scientific', true, 'sin(π÷2)+√16', '5'); }
