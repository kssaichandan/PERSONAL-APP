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
