import 'dart:math';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../database.dart';
import '../theme/app_theme.dart';
import '../utils/snackbar_utils.dart';
import 'settings_provider.dart';

class CalculatorProvider extends ChangeNotifier {
  String _expression = '';
  String _result = '';

  /// The expression as it was typed, kept after '=' so the display can keep
  /// showing "7×8" above the answer instead of repeating "56" on both lines.
  /// (`_expression` itself becomes the result so the next key chains off it.)
  String _lastExpression = '';
  List<Map<String, String>> _history = [];
  String? _error;
  double _memory = 0.0;
  bool _loading = false;

  String get expression => _expression;
  String get result => _result;

  /// What the expression line should show: the equation that produced the
  /// current result, or the expression being typed.
  String get displayExpression =>
      _lastExpression.isNotEmpty ? _lastExpression : _expression;
  List<Map<String, String>> get history => _history;
  String? get error => _error;
  double get memory => _memory;
  bool get loading => _loading;

  String get formattedMemory {
    if (_memory == 0.0) return '0';
    return formatDisplayNumber(
      _memory == _memory.toInt()
          ? _memory.toInt().toString()
          : _memory.toString(),
    );
  }

  static String formatDisplayNumber(String input) {
    if (input.isEmpty ||
        input == 'Error' ||
        input == 'Incomplete expression' ||
        input == 'Cannot divide by zero') {
      return input;
    }
    return input.replaceAllMapped(RegExp(r'(\d+)(\.\d+)?'), (match) {
      final intPart = match.group(1)!;
      final decPart = match.group(2) ?? '';
      final formattedInt = intPart.replaceAllMapped(
        RegExp(r'(\d{1,3})(?=(\d{3})+(?!\d))'),
        (m) => '${m[1]},',
      );
      return '$formattedInt$decPart';
    });
  }

  CalculatorProvider() {
    Future.microtask(() => loadHistory());
  }

  Future<void> loadHistory() async {
    _loading = true;
    notifyListeners();
    try {
      final db = await AppDatabase.instance.database;
      final maps = await db.query(
        'calculator_history',
        orderBy: 'created_at DESC',
        limit: 50,
      );
      _history =
          maps
              .map(
                (m) => {
                  'id': m['id']?.toString() ?? '',
                  'expression': m['expression'] as String,
                  'result': m['result'] as String,
                },
              )
              .toList();
    } catch (e) {
      _error = 'Failed to load history';
    }
    _loading = false;
    notifyListeners();
  }

  void loadExpression(String expr) {
    _expression = expr;
    _lastExpression = '';
    _result = '';
    notifyListeners();
  }

  void memoryAdd() {
    HapticFeedback.lightImpact();
    final cleanResult = _result.replaceAll(',', '');
    final parsed = double.tryParse(cleanResult);
    if (parsed != null) _memory += parsed;
    notifyListeners();
  }

  void memorySubtract() {
    HapticFeedback.lightImpact();
    final cleanResult = _result.replaceAll(',', '');
    final parsed = double.tryParse(cleanResult);
    if (parsed != null) _memory -= parsed;
    notifyListeners();
  }

  void memoryRecall() {
    HapticFeedback.selectionClick();
    final memStr =
        _memory == _memory.toInt()
            ? _memory.toInt().toString()
            : _memory.toString();
    if (_expression.isEmpty ||
        _expression == '0' ||
        RegExp(r'[+\-×÷^(\s]$').hasMatch(_expression)) {
      if (_memory < 0) {
        _expression += '($memStr)';
      } else {
        _expression += memStr;
      }
    } else {
      if (_memory < 0) {
        _expression += '×($memStr)';
      } else {
        _expression += '×$memStr';
      }
    }
    _result = '';
    _lastExpression = '';
    notifyListeners();
  }

  void memoryClear() {
    HapticFeedback.mediumImpact();
    _memory = 0.0;
    notifyListeners();
  }

  Future<void> clearHistory() async {
    try {
      final db = await AppDatabase.instance.database;
      await db.delete('calculator_history');
    } catch (e) {
      debugLog('Failed to clear history: $e');
    }
    await loadHistory();
  }

  Future<void> deleteHistoryAt(int index) async {
    if (index < 0 || index >= _history.length) return;
    final item = _history[index];
    _history.removeAt(index);
    notifyListeners();
    try {
      final db = await AppDatabase.instance.database;
      await db.delete(
        'calculator_history',
        where: 'id = ?',
        whereArgs: [item['id']],
      );
    } catch (e) {
      debugLog('Failed to delete history item: $e');
    }
  }

  void input(String value) {
    if (value == '=') {
      HapticFeedback.mediumImpact();
    } else if (value == 'C' || value == 'CE' || value == '⌫') {
      HapticFeedback.mediumImpact();
    } else if (RegExp(r'^[0-9]$').hasMatch(value)) {
      HapticFeedback.selectionClick();
    } else {
      HapticFeedback.lightImpact();
    }

    if (value != '=') _lastExpression = '';

    if (_result == 'Error' ||
        _result == 'Incomplete expression' ||
        _result == 'Cannot divide by zero') {
      _expression = '';
      _result = '';
    }
    if (value == 'C') {
      _expression = '';
      _result = '';
    } else if (value == 'CE') {
      // Clear entry: drop only the number being typed, keeping the rest of
      // the expression (it used to do exactly what C does). With a result
      // showing there is no entry in progress, so start fresh.
      if (_result.isNotEmpty) {
        _expression = '';
        _result = '';
      } else {
        _expression = _expression.replaceFirst(RegExp(r'[0-9.]+$'), '');
      }
    } else if (value == '⌫') {
      if (_expression.isNotEmpty) {
        _expression = _expression.substring(0, _expression.length - 1);
      }
    } else if (value == '=') {
      _evaluate();
      return;
    } else if (value == '±') {
      if (_expression.isEmpty || _expression == '0') {
        _expression = '-';
      } else if (_expression.startsWith('-')) {
        _expression = _expression.substring(1);
      } else {
        _expression = '-$_expression';
      }
    } else if (value == '.') {
      final segments = _expression.split(RegExp(r'[+\-×÷^()]'));
      if (segments.isNotEmpty && segments.last.contains('.')) {
        return;
      }
      if (_expression.isEmpty || RegExp(r'[+\-×÷^()]$').hasMatch(_expression)) {
        _expression += '0.';
      } else {
        _expression += '.';
      }
    } else {
      const operators = ['+', '-', '×', '÷', '^'];
      if (operators.contains(value) && _expression.isNotEmpty) {
        final lastChar = _expression[_expression.length - 1];
        if (operators.contains(lastChar)) {
          _expression =
              _expression.substring(0, _expression.length - 1) + value;
          notifyListeners();
          return;
        }
      }
      if (_expression.length >= 50) {
        HapticFeedback.heavyImpact();
        // Surface feedback via error state so display shows limit reached
        _error = 'Maximum 50 characters reached';
        notifyListeners();
        Future.delayed(const Duration(seconds: 1), () {
          _error = null;
          notifyListeners();
        });
        return;
      }
      _expression += value;
    }
    notifyListeners();
  }

  void _evaluate() {
    try {
      final parsed = _parse(_expression);
      if (parsed is double && parsed.isInfinite) {
        _result = 'Cannot divide by zero';
        notifyListeners();
        return;
      }
      _result = _formatResult(parsed);
      _saveToHistory(_expression, _result);
      _lastExpression = _expression;
      _expression = _result;
    } catch (e) {
      _result = e is FormatException ? 'Incomplete expression' : 'Error';
    }
    notifyListeners();
  }

  String _formatResult(num value) {
    if (value is double && (value.isNaN || value.isInfinite)) return 'Error';
    if (value == value.toInt()) return value.toInt().toString();
    final s = value
        .toStringAsFixed(10)
        .replaceAll(RegExp(r'0+$'), '')
        .replaceAll(RegExp(r'\.$'), '');
    return s.length > 15 ? value.toStringAsExponential(6) : s;
  }

  Future<void> _saveToHistory(String expr, String res) async {
    try {
      final db = await AppDatabase.instance.database;
      await db.insert('calculator_history', {
        'expression': expr,
        'result': res,
        'created_at': DateTime.now().toIso8601String(),
      });
    } catch (e) {
      debugLog('Failed to save history: $e');
    }
    await loadHistory();
  }

  void square() {
    HapticFeedback.lightImpact();
    _lastExpression = '';
    if (_result == 'Error' ||
        _result == 'Incomplete expression' ||
        _result == 'Cannot divide by zero') {
      _expression = '';
      _result = '';
      notifyListeners();
      return;
    }
    if (_expression.isNotEmpty) {
      _expression = '($_expression)^2';
      notifyListeners();
    }
  }

  void reciprocal() {
    HapticFeedback.lightImpact();
    _lastExpression = '';
    if (_result == 'Error' ||
        _result == 'Incomplete expression' ||
        _result == 'Cannot divide by zero') {
      _expression = '';
      _result = '';
      notifyListeners();
      return;
    }
    if (_expression.isNotEmpty) {
      _expression = '1÷($_expression)';
      _result = '';
      notifyListeners();
    }
  }

  int _pos = 0;
  String _input = '';

  String _preprocess(String input) {
    var s = input.replaceAll(' ', '').replaceAll(',', '');
    final percentRegex = RegExp(r'(-?\d+\.?\d*)%');
    while (percentRegex.hasMatch(s)) {
      s = s.replaceAllMapped(percentRegex, (m) {
        final numStr = m.group(1)!;
        final numVal = double.parse(numStr);
        return (numVal / 100).toString();
      });
    }
    return s;
  }

  num _parse(String input) {
    _pos = 0;
    _input = _preprocess(input);
    final result = _expr();
    if (_pos < _input.length) {
      throw FormatException('Unexpected: ${_input[_pos]}');
    }
    return result;
  }

  num _expr() {
    num result = _term();
    while (_pos < _input.length &&
        (_input[_pos] == '+' || _input[_pos] == '-')) {
      final op = _input[_pos++];
      final right = _term();
      result = op == '+' ? result + right : result - right;
    }
    return result;
  }

  num _term() {
    num result = _factor();
    while (_pos < _input.length) {
      final ch = _input[_pos];
      if (ch == '×' || ch == '÷') {
        _pos++;
        final right = _factor();
        if (ch == '÷' && right == 0) {
          return double.infinity;
        }
        result = ch == '×' ? result * right : result / right;
      } else if (_startsImplicitFactor()) {
        // "2π", "3(4+1)", "2sin(30)": a value followed directly by a bracket,
        // constant or function multiplies, as it does on paper.
        result = result * _factor();
      } else {
        break;
      }
    }
    return result;
  }

  bool _startsImplicitFactor() {
    final rest = _input.substring(_pos);
    return rest.startsWith('(') ||
        rest.startsWith('π') ||
        rest.startsWith('√') ||
        rest.startsWith('sin') ||
        rest.startsWith('cos') ||
        rest.startsWith('tan') ||
        rest.startsWith('log') ||
        rest.startsWith('ln') ||
        rest.startsWith('sqrt');
  }

  num _factor() {
    num result = _unary();
    if (_pos < _input.length && _input[_pos] == '^') {
      _pos++;
      result = pow(result, _factor()).toDouble();
    }
    return result;
  }

  num _unary() {
    if (_pos >= _input.length) throw const FormatException('Unexpected end');
    if (_input[_pos] == '-') {
      _pos++;
      return -_unary();
    }
    if (_input[_pos] == '+') {
      _pos++;
      return _unary();
    }
    return _primary();
  }

  num _primary() {
    if (_pos >= _input.length) throw const FormatException('Unexpected end');

    if (_input[_pos] == '(') {
      _pos++;
      final result = _expr();
      if (_pos >= _input.length || _input[_pos] != ')') {
        throw const FormatException('Missing )');
      }
      _pos++;
      return result;
    }

    if (_input.substring(_pos).startsWith('sin')) {
      _pos += 3;
      return sin(_primary().toDouble());
    }
    if (_input.substring(_pos).startsWith('cos')) {
      _pos += 3;
      return cos(_primary().toDouble());
    }
    if (_input.substring(_pos).startsWith('tan')) {
      _pos += 3;
      return tan(_primary().toDouble());
    }
    if (_input.substring(_pos).startsWith('log')) {
      _pos += 3;
      return log(_primary().toDouble()) / ln10;
    }
    if (_input.substring(_pos).startsWith('ln')) {
      _pos += 2;
      return log(_primary().toDouble());
    }
    if (_input.substring(_pos).startsWith('sqrt')) {
      _pos += 4;
      return sqrt(_primary().toDouble());
    }
    if (_input.substring(_pos).startsWith('√')) {
      _pos += 1;
      return sqrt(_primary().toDouble());
    }

    if (_input.substring(_pos).startsWith('π')) {
      _pos++;
      return pi;
    }
    if (_input.substring(_pos).startsWith('e') &&
        (_pos + 1 >= _input.length ||
            !RegExp(r'[a-zA-Z0-9]').hasMatch(_input[_pos + 1]))) {
      _pos++;
      return e;
    }

    final start = _pos;
    while (_pos < _input.length && (RegExp(r'[0-9.]').hasMatch(_input[_pos]))) {
      _pos++;
    }
    if (_pos == start) throw FormatException('Unexpected: ${_input[_pos]}');
    // Large results are shown as "1.234568e+15"; chaining off one must read
    // the exponent instead of failing on the 'e'.
    final exponent = RegExp(r'^e[+\-]?\d+').firstMatch(_input.substring(_pos));
    if (exponent != null) _pos += exponent.group(0)!.length;
    final parsed = double.tryParse(_input.substring(start, _pos));
    if (parsed == null) {
      throw FormatException('Bad number: ${_input.substring(start, _pos)}');
    }
    return parsed;
  }
}

class CalculatorScreen extends StatelessWidget {
  const CalculatorScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isLandscape =
        MediaQuery.of(context).size.width > MediaQuery.of(context).size.height;
    return Scaffold(
      appBar: AppBar(
        title: const Text(
          'Calculator',
          style: TextStyle(fontWeight: FontWeight.w600, letterSpacing: -0.2),
        ),
        centerTitle: true,
        scrolledUnderElevation: 0,
      ),
      body: SafeArea(
        bottom: true,
        child: Consumer2<CalculatorProvider, SettingsProvider>(
          builder: (context, calc, settings, _) {
            if (isLandscape) {
              return Row(
                children: [
                  Expanded(
                    flex: 4,
                    child: _DisplayArea(
                      calc: calc,
                      settings: settings,
                      theme: theme,
                    ),
                  ),
                  Expanded(
                    flex: 6,
                    child: LayoutBuilder(
                      builder: (context, constraints) {
                        final isSci = settings.scientificMode;
                        final numRows = isSci ? 8 : 5;
                        final rowHeight = ((constraints.maxHeight - 64) /
                                numRows)
                            .clamp(44.0, 52.0);
                        return SingleChildScrollView(
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              _ScientificToggle(calc: calc, settings: settings),
                              _ButtonGrid(
                                calc: calc,
                                scientific: settings.scientificMode,
                                theme: theme,
                                rowHeight: rowHeight,
                              ),
                              const SizedBox(height: 4),
                            ],
                          ),
                        );
                      },
                    ),
                  ),
                ],
              );
            }
            return LayoutBuilder(
              builder: (context, constraints) {
                final totalHeight = constraints.maxHeight;
                final isSci = settings.scientificMode;
                final numRows = isSci ? 8 : 5;
                // 48dp toggle plus its padding (tighter in scientific mode).
                final toggleHeight = isSci ? 58.0 : 62.0;
                final bottomGap = isSci ? 4.0 : 8.0;
                // Vertical padding baked into every keypad row by _ButtonGrid.
                final rowPadding = isSci ? 8.0 : 12.0;

                // The display must never be squeezed to nothing: reserve a
                // floor for it that grows with the user's font scale, give the
                // keypad what is left, and let the keypad scroll if the screen
                // is too short for both.
                final textFactor =
                    (MediaQuery.textScalerOf(context).scale(14.0) / 14.0).clamp(
                      1.0,
                      2.0,
                    );
                // Scientific mode trims the display floor so all eight key rows
                // fit on a typical phone without scrolling to reach "=".
                final displayMinHeight = (isSci ? 100.0 : 140.0) * textFactor;

                // Shrink the keys toward the 48dp touch-target floor before
                // falling back to a scrolling keypad.
                final maxGrid =
                    totalHeight - toggleHeight - bottomGap - displayMinHeight;
                final rowHeight = ((maxGrid / numRows) - rowPadding).clamp(
                  48.0,
                  isSci ? 52.0 : 72.0,
                );
                final naturalGridHeight = numRows * (rowHeight + rowPadding);
                final displayHeight = (totalHeight -
                        toggleHeight -
                        bottomGap -
                        naturalGridHeight)
                    .clamp(
                      displayMinHeight,
                      displayMinHeight + (isSci ? 160.0 : 100.0),
                    );

                return Column(
                  children: [
                    SizedBox(
                      height: displayHeight,
                      child: _DisplayArea(
                        calc: calc,
                        settings: settings,
                        theme: theme,
                      ),
                    ),
                    _ScientificToggle(calc: calc, settings: settings),
                    Expanded(
                      child: SingleChildScrollView(
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            _ButtonGrid(
                              calc: calc,
                              scientific: settings.scientificMode,
                              theme: theme,
                              rowHeight: rowHeight,
                            ),
                            SizedBox(height: bottomGap),
                          ],
                        ),
                      ),
                    ),
                  ],
                );
              },
            );
          },
        ),
      ),
    );
  }
}

void _copyResult(BuildContext context, String value) {
  HapticFeedback.mediumImpact();
  Clipboard.setData(ClipboardData(text: value));
  showSuccessSnackBar(context, 'Result copied to clipboard');
}

TextStyle? _expressionStyle(ThemeData theme, bool isSci, int length) {
  final base = isSci ? theme.textTheme.titleMedium : theme.textTheme.titleLarge;
  if (length <= 18) return base;
  final scale = length > 30 ? 0.6 : 0.78;
  return base?.copyWith(fontSize: (base.fontSize ?? 20) * scale);
}

class _DisplayArea extends StatelessWidget {
  final CalculatorProvider calc;
  final SettingsProvider settings;
  final ThemeData theme;
  const _DisplayArea({
    required this.calc,
    required this.settings,
    required this.theme,
  });

  @override
  Widget build(BuildContext context) {
    final isSci = settings.scientificMode;
    final hasError =
        calc.result == 'Error' ||
        calc.result == 'Incomplete expression' ||
        calc.result == 'Cannot divide by zero';
    final isLandscape =
        MediaQuery.of(context).size.width > MediaQuery.of(context).size.height;
    final displayExpr = calc.displayExpression;
    // With nothing typed, the expression line stays blank (a space keeps its
    // height) rather than repeating the big "0" below it.
    final formattedExpr = CalculatorProvider.formatDisplayNumber(
      displayExpr.isEmpty ? ' ' : displayExpr,
    );
    final canCopy = calc.result.isNotEmpty && !hasError;
    final formattedRes = CalculatorProvider.formatDisplayNumber(calc.result);

    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
      padding: EdgeInsets.fromLTRB(
        isLandscape ? 12 : 16,
        isSci ? 6 : 10,
        isLandscape ? 12 : 16,
        isSci ? 6 : 10,
      ),
      decoration: BoxDecoration(
        color: theme.colorScheme.surfaceContainerLowest,
        borderRadius: BorderRadius.circular(AppTheme.cardRadius),
        border: Border.all(
          color: theme.colorScheme.outlineVariant.withValues(alpha: 0.4),
          width: 1,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              if (calc.memory != 0.0)
                Tooltip(
                  message: 'Memory: ${calc.formattedMemory}',
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 3,
                    ),
                    decoration: BoxDecoration(
                      color: theme.colorScheme.primaryContainer,
                      borderRadius: BorderRadius.circular(8),
                      boxShadow: [
                        BoxShadow(
                          color: theme.colorScheme.primary.withValues(
                            alpha: 0.15,
                          ),
                          blurRadius: 4,
                          offset: const Offset(0, 1),
                        ),
                      ],
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          'M',
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.bold,
                            color: theme.colorScheme.onPrimaryContainer,
                          ),
                        ),
                        const SizedBox(width: 4),
                        Flexible(
                          child: Text(
                            calc.formattedMemory,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 10,
                              fontWeight: FontWeight.w600,
                              color: theme.colorScheme.onPrimaryContainer,
                              fontFeatures: const [
                                FontFeature.tabularFigures(),
                              ],
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              const Spacer(),
              if (isSci)
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 3,
                  ),
                  decoration: BoxDecoration(
                    color: theme.colorScheme.secondaryContainer.withValues(
                      alpha: 0.8,
                    ),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        Icons.science_rounded,
                        size: 12,
                        color: theme.colorScheme.onSecondaryContainer,
                      ),
                      const SizedBox(width: 4),
                      Text(
                        'SCI',
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.bold,
                          letterSpacing: 0.5,
                          color: theme.colorScheme.onSecondaryContainer,
                        ),
                      ),
                    ],
                  ),
                ),
            ],
          ),
          if (calc.error != null)
            Container(
              margin: const EdgeInsets.only(top: 6),
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
              decoration: BoxDecoration(
                color: theme.colorScheme.errorContainer,
                borderRadius: BorderRadius.circular(8),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    Icons.info_outline_rounded,
                    size: 14,
                    color: theme.colorScheme.onErrorContainer,
                  ),
                  const SizedBox(width: 6),
                  Flexible(
                    child: Text(
                      calc.error!,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: theme.colorScheme.onErrorContainer,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          Expanded(
            child: SingleChildScrollView(
              // Reversed so the content is pinned to the bottom of the display and
              // the result stays visible even when the pane is shorter than its
              // content (small screens, large system font).
              reverse: true,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  SizedBox(height: isSci ? 6 : 10),
                  ExcludeSemantics(
                    child: SingleChildScrollView(
                      scrollDirection: Axis.horizontal,
                      reverse: true,
                      child: Text(
                        formattedExpr,
                        style: _expressionStyle(
                          theme,
                          isSci,
                          formattedExpr.length,
                        )?.copyWith(
                          color:
                              displayExpr.isEmpty
                                  ? theme.colorScheme.onSurfaceVariant
                                      .withValues(alpha: 0.6)
                                  : theme.colorScheme.onSurfaceVariant,
                          fontStyle:
                              displayExpr.isEmpty ? FontStyle.italic : null,
                          letterSpacing: 0.5,
                          fontFeatures: const [FontFeature.tabularFigures()],
                        ),
                        maxLines: 1,
                      ),
                    ),
                  ),
                  SizedBox(height: isSci ? 2 : 4),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.end,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      if (hasError)
                        Padding(
                          padding: const EdgeInsets.only(right: 6),
                          child: Icon(
                            Icons.error_outline_rounded,
                            size: 20,
                            color: theme.colorScheme.error,
                          ),
                        ),
                      Flexible(
                        child: LayoutBuilder(
                          builder: (context, constraints) {
                            return GestureDetector(
                              // Honour the "Copy result on tap" setting, and
                              // never copy an empty result or an error text.
                              onTap:
                                  canCopy && settings.copyOnTap
                                      ? () => _copyResult(context, formattedRes)
                                      : null,
                              onLongPress:
                                  canCopy
                                      ? () => _copyResult(context, formattedRes)
                                      : null,
                              child: ConstrainedBox(
                                constraints: BoxConstraints(
                                  maxWidth: constraints.maxWidth,
                                ),
                                child: FittedBox(
                                  fit: BoxFit.scaleDown,
                                  alignment: Alignment.centerRight,
                                  child: Semantics(
                                    liveRegion: true,
                                    label:
                                        hasError
                                            ? 'Error'
                                            : (formattedRes.isEmpty
                                                ? 'Result 0'
                                                : 'Result $formattedRes'),
                                    child: Text(
                                      formattedRes.isEmpty ? '0' : formattedRes,
                                      style: (hasError
                                              ? theme.textTheme.titleLarge
                                              : (isSci
                                                  ? theme
                                                      .textTheme
                                                      .headlineMedium
                                                  : theme
                                                      .textTheme
                                                      .displaySmall))
                                          ?.copyWith(
                                            fontWeight: FontWeight.w700,
                                            letterSpacing: -0.5,
                                            fontFeatures: const [
                                              FontFeature.tabularFigures(),
                                            ],
                                            color:
                                                hasError
                                                    ? theme.colorScheme.error
                                                    : (formattedRes.isEmpty
                                                        ? theme
                                                            .colorScheme
                                                            .onSurfaceVariant
                                                        : theme
                                                            .colorScheme
                                                            .onSurface),
                                          ),
                                      maxLines: 1,
                                    ),
                                  ),
                                ),
                              ),
                            );
                          },
                        ),
                      ),
                      // Only offered when there is something to copy; the
                      // space is kept so the number does not jump sideways.
                      Visibility(
                        visible: canCopy,
                        maintainSize: true,
                        maintainAnimation: true,
                        maintainState: true,
                        child: SizedBox(
                          width: 48,
                          height: 48,
                          child: IconButton(
                            icon: const Icon(Icons.copy_rounded, size: 20),
                            tooltip: 'Copy result',
                            padding: EdgeInsets.zero,
                            onPressed:
                                canCopy
                                    ? () => _copyResult(context, formattedRes)
                                    : null,
                          ),
                        ),
                      ),
                    ],
                  ),
                  SizedBox(height: isSci ? 2 : 4),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _ScientificToggle extends StatelessWidget {
  final CalculatorProvider calc;
  final SettingsProvider settings;
  const _ScientificToggle({required this.calc, required this.settings});

  @override
  Widget build(BuildContext context) {
    final isSci = settings.scientificMode;
    final theme = Theme.of(context);
    final historyCount = calc.history.length;

    return Padding(
      padding: EdgeInsets.symmetric(horizontal: 12, vertical: isSci ? 2 : 4),
      child: Container(
        padding: const EdgeInsets.all(3),
        decoration: BoxDecoration(
          color: theme.colorScheme.surfaceContainerHighest.withValues(
            alpha: 0.4,
          ),
          borderRadius: BorderRadius.circular(12),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Expanded(
              child: Semantics(
                button: true,
                toggled: isSci,
                child: Material(
                  color: Colors.transparent,
                  child: InkWell(
                    borderRadius: BorderRadius.circular(9),
                    onTap: () {
                      HapticFeedback.selectionClick();
                      settings.setScientificMode(!settings.scientificMode);
                    },
                    child: SizedBox(
                      height: 48,
                      child: Container(
                        alignment: Alignment.center,
                        padding: const EdgeInsets.symmetric(horizontal: 8),
                        decoration: BoxDecoration(
                          color:
                              isSci
                                  ? theme.colorScheme.surface
                                  : Colors.transparent,
                          borderRadius: BorderRadius.circular(9),
                          boxShadow:
                              isSci
                                  ? [
                                    BoxShadow(
                                      color: Colors.black.withValues(
                                        alpha: 0.06,
                                      ),
                                      blurRadius: 4,
                                      offset: const Offset(0, 1),
                                    ),
                                  ]
                                  : null,
                        ),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(
                              isSci
                                  ? Icons.check_circle_rounded
                                  : Icons.science_outlined,
                              size: 16,
                              color:
                                  isSci
                                      ? theme.colorScheme.primary
                                      : theme.colorScheme.onSurfaceVariant,
                            ),
                            const SizedBox(width: 4),
                            Flexible(
                              child: Text(
                                'Scientific',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  fontSize: 13,
                                  fontWeight:
                                      isSci ? FontWeight.w700 : FontWeight.w500,
                                  color:
                                      isSci
                                          ? theme.colorScheme.primary
                                          : theme.colorScheme.onSurfaceVariant,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
            const SizedBox(width: 4),
            Expanded(
              child: Material(
                color: Colors.transparent,
                child: InkWell(
                  borderRadius: BorderRadius.circular(9),
                  onTap: () {
                    HapticFeedback.lightImpact();
                    _showHistoryBottomSheet(context, calc);
                  },
                  child: SizedBox(
                    height: 48,
                    child: Container(
                      alignment: Alignment.center,
                      padding: const EdgeInsets.symmetric(horizontal: 8),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            Icons.history_rounded,
                            size: 16,
                            color: theme.colorScheme.onSurfaceVariant,
                          ),
                          const SizedBox(width: 4),
                          Flexible(
                            child: Text(
                              'History',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 13,
                                fontWeight: FontWeight.w500,
                                color: theme.colorScheme.onSurfaceVariant,
                              ),
                            ),
                          ),
                          if (historyCount > 0) ...[
                            const SizedBox(width: 4),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 5,
                                vertical: 1,
                              ),
                              decoration: BoxDecoration(
                                color: theme.colorScheme.primaryContainer,
                                borderRadius: BorderRadius.circular(10),
                              ),
                              child: Text(
                                '$historyCount',
                                style: TextStyle(
                                  fontSize: 9,
                                  fontWeight: FontWeight.bold,
                                  color: theme.colorScheme.onPrimaryContainer,
                                ),
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

void _showHistoryBottomSheet(BuildContext context, CalculatorProvider calc) {
  final theme = Theme.of(context);
  showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    builder: (context) {
      return Consumer<CalculatorProvider>(
        builder: (context, provider, _) {
          return Container(
            constraints: BoxConstraints(
              maxHeight: MediaQuery.of(context).size.height * 0.75,
            ),
            padding: EdgeInsets.fromLTRB(
              16,
              8,
              16,
              16 + MediaQuery.viewPaddingOf(context).bottom,
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // (The theme's sheet drag handle is shown above; a second,
                // hand-drawn one used to sit right under it.)
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Expanded(
                      child: Row(
                        children: [
                          Icon(
                            Icons.history_rounded,
                            size: 20,
                            color: theme.colorScheme.primary,
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              'Calculation History',
                              style: theme.textTheme.titleMedium?.copyWith(
                                fontWeight: FontWeight.bold,
                              ),
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                        ],
                      ),
                    ),
                    if (provider.history.isNotEmpty)
                      TextButton.icon(
                        icon: const Icon(Icons.delete_sweep_outlined, size: 16),
                        label: const Text(
                          'Clear All',
                          style: TextStyle(fontSize: 12),
                        ),
                        onPressed:
                            () => _confirmClearHistory(context, provider),
                        style: TextButton.styleFrom(
                          foregroundColor: theme.colorScheme.error,
                        ),
                      ),
                  ],
                ),
                const SizedBox(height: 12),
                if (provider.history.isEmpty)
                  // Flexible, not a fixed 200px block: the sheet is capped at
                  // 75% of a screen that may be short, or the font large.
                  Flexible(
                    child: SingleChildScrollView(
                      child: ConstrainedBox(
                        constraints: const BoxConstraints(minHeight: 140),
                        child: Center(
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Container(
                                padding: const EdgeInsets.all(16),
                                decoration: BoxDecoration(
                                  color: theme
                                      .colorScheme
                                      .surfaceContainerHighest
                                      .withValues(alpha: 0.5),
                                  shape: BoxShape.circle,
                                ),
                                child: Icon(
                                  Icons.calculate_outlined,
                                  size: 40,
                                  color: theme.colorScheme.outline,
                                ),
                              ),
                              const SizedBox(height: 12),
                              Text(
                                'No calculations yet',
                                style: TextStyle(
                                  fontSize: 15,
                                  fontWeight: FontWeight.w600,
                                  color: theme.colorScheme.onSurface,
                                ),
                              ),
                              const SizedBox(height: 4),
                              Text(
                                'Your completed equations will appear here',
                                style: TextStyle(
                                  fontSize: 12,
                                  color: theme.colorScheme.outline,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  )
                else
                  Flexible(
                    child: ListView.separated(
                      shrinkWrap: true,
                      itemCount: provider.history.length,
                      separatorBuilder:
                          (context, index) => const SizedBox(height: 8),
                      itemBuilder: (context, index) {
                        final h = provider.history[index];
                        final rawExpr = h['expression'] ?? '';
                        final rawRes = h['result'] ?? '';
                        final formattedExpr =
                            CalculatorProvider.formatDisplayNumber(rawExpr);
                        final formattedRes =
                            CalculatorProvider.formatDisplayNumber(rawRes);

                        return Dismissible(
                          key: ValueKey('hist_${index}_$rawExpr'),
                          direction: DismissDirection.endToStart,
                          confirmDismiss:
                              (direction) =>
                                  _confirmDeleteHistoryItem(context, theme),
                          onDismissed: (_) {
                            HapticFeedback.mediumImpact();
                            provider.deleteHistoryAt(index);
                          },
                          background: Container(
                            alignment: Alignment.centerRight,
                            padding: const EdgeInsets.only(right: 16),
                            decoration: BoxDecoration(
                              color: theme.colorScheme.errorContainer,
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: Icon(
                              Icons.delete_outline_rounded,
                              color: theme.colorScheme.onErrorContainer,
                            ),
                          ),
                          // Material, so the row's tap ripple is visible.
                          child: Material(
                            color: theme.colorScheme.surfaceContainerLow,
                            borderRadius: BorderRadius.circular(12),
                            clipBehavior: Clip.antiAlias,
                            child: Container(
                              decoration: BoxDecoration(
                                borderRadius: BorderRadius.circular(12),
                                border: Border.all(
                                  color: theme.colorScheme.outlineVariant
                                      .withValues(alpha: 0.3),
                                ),
                              ),
                              child: ListTile(
                                contentPadding: const EdgeInsets.symmetric(
                                  horizontal: 12,
                                  vertical: 2,
                                ),
                                leading: Container(
                                  width: 36,
                                  height: 36,
                                  decoration: BoxDecoration(
                                    color: theme.colorScheme.primaryContainer,
                                    borderRadius: BorderRadius.circular(10),
                                  ),
                                  child: Icon(
                                    Icons.functions_rounded,
                                    size: 18,
                                    color: theme.colorScheme.onPrimaryContainer,
                                  ),
                                ),
                                title: Text(
                                  formattedExpr,
                                  style: const TextStyle(
                                    fontSize: 13,
                                    fontFeatures: [
                                      FontFeature.tabularFigures(),
                                    ],
                                  ),
                                  overflow: TextOverflow.ellipsis,
                                ),
                                subtitle: Text(
                                  '= $formattedRes',
                                  style: TextStyle(
                                    fontSize: 14,
                                    fontWeight: FontWeight.bold,
                                    color: theme.colorScheme.primary,
                                    fontFeatures: const [
                                      FontFeature.tabularFigures(),
                                    ],
                                  ),
                                  overflow: TextOverflow.ellipsis,
                                ),
                                trailing: Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    IconButton(
                                      icon: Icon(
                                        Icons.delete_outline_rounded,
                                        size: 18,
                                        color: theme.colorScheme.error
                                            .withValues(alpha: 0.8),
                                      ),
                                      tooltip: 'Delete history item',
                                      onPressed: () async {
                                        HapticFeedback.lightImpact();
                                        if (await _confirmDeleteHistoryItem(
                                          context,
                                          theme,
                                        )) {
                                          provider.deleteHistoryAt(index);
                                        }
                                      },
                                    ),
                                    Icon(
                                      Icons.chevron_right_rounded,
                                      color: theme.colorScheme.outline,
                                    ),
                                  ],
                                ),
                                onTap: () {
                                  HapticFeedback.lightImpact();
                                  provider.loadExpression(rawExpr);
                                  Navigator.pop(context);
                                },
                                onLongPress: () {
                                  HapticFeedback.mediumImpact();
                                  Clipboard.setData(
                                    ClipboardData(text: rawRes),
                                  );
                                  showSuccessSnackBar(
                                    context,
                                    'Result copied to clipboard',
                                  );
                                },
                              ),
                            ),
                          ),
                        );
                      },
                    ),
                  ),
              ],
            ),
          );
        },
      );
    },
  );
}

Future<bool> _confirmDeleteHistoryItem(
  BuildContext context,
  ThemeData theme,
) async {
  final confirmed = await showDialog<bool>(
    context: context,
    builder:
        (ctx) => AlertDialog(
          title: const Text('Delete entry?'),
          content: const Text(
            'This calculation will be permanently removed from your history.',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: const Text('Cancel'),
            ),
            FilledButton(
              onPressed: () => Navigator.pop(ctx, true),
              style: FilledButton.styleFrom(
                backgroundColor: theme.colorScheme.error,
                foregroundColor: theme.colorScheme.onError,
              ),
              child: const Text('Delete'),
            ),
          ],
        ),
  );
  return confirmed ?? false;
}

void _confirmClearHistory(BuildContext context, CalculatorProvider provider) {
  showDialog(
    context: context,
    builder:
        (ctx) => AlertDialog(
          icon: Icon(
            Icons.delete_sweep_rounded,
            color: Theme.of(ctx).colorScheme.error,
          ),
          title: const Text('Clear History'),
          content: const Text(
            'Are you sure you want to clear all calculation history? This cannot be undone.',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('Cancel'),
            ),
            FilledButton(
              onPressed: () {
                Navigator.pop(ctx);
                provider.clearHistory();
                Navigator.pop(context);
              },
              style: FilledButton.styleFrom(
                backgroundColor: Theme.of(ctx).colorScheme.error,
                foregroundColor: Theme.of(ctx).colorScheme.onError,
              ),
              child: const Text('Clear All'),
            ),
          ],
        ),
  );
}

class _ButtonGrid extends StatelessWidget {
  final CalculatorProvider calc;
  final bool scientific;
  final ThemeData theme;
  final double rowHeight;
  const _ButtonGrid({
    required this.calc,
    required this.scientific,
    required this.theme,
    this.rowHeight = 48.0,
  });

  @override
  Widget build(BuildContext context) {
    final isLandscape =
        MediaQuery.of(context).size.width > MediaQuery.of(context).size.height;

    // Structured 5-column x 8-row compact matrix in Scientific mode
    // Digits form the usual 7-8-9 / 4-5-6 / 1-2-3 / 0 block (0 used to sit
    // beside the 3), operators stay in the right-hand column.
    final sciGrid = [
      ['MC', 'MR', 'M+', 'M-', '⌫'],
      ['sin', 'cos', 'tan', 'log', 'ln'],
      ['(', ')', '^', 'x²', '√'],
      ['C', 'CE', 'π', 'e', '÷'],
      ['7', '8', '9', '%', '×'],
      ['4', '5', '6', '1/x', '-'],
      ['1', '2', '3', '±', '+'],
      ['0', '.', '='],
    ];

    // Standard 4-column x 5-row clean matrix in Basic mode
    const basicGrid = [
      ['C', 'CE', '⌫', '÷'],
      ['7', '8', '9', '×'],
      ['4', '5', '6', '-'],
      ['1', '2', '3', '+'],
      ['±', '0', '.', '='],
    ];

    final activeRows = scientific ? sciGrid : basicGrid;

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 10),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children:
            activeRows
                .map(
                  (row) => Padding(
                    padding: const EdgeInsets.symmetric(vertical: 0),
                    child: Row(
                      children:
                          row.map((label) {
                            // '.' is part of entering a number, so it shares
                            // the digit styling rather than falling through to
                            // the default button colour.
                            final isNumber =
                                RegExp(r'^[0-9]$').hasMatch(label) ||
                                label == '.';
                            final isOp = [
                              '+',
                              '-',
                              '×',
                              '÷',
                              '=',
                              '^',
                            ].contains(label);
                            final isClear =
                                label == 'C' || label == 'CE' || label == '⌫';
                            final isEquals = label == '=';
                            final isFn = [
                              'sin',
                              'cos',
                              'tan',
                              'log',
                              'ln',
                              '√',
                              'π',
                              'e',
                              'x²',
                              '1/x',
                              '%',
                              '(',
                              ')',
                              '±',
                              'MC',
                              'MR',
                              'M+',
                              'M-',
                            ].contains(label);

                            Color? bg;
                            Color? fg;
                            if (isNumber) {
                              bg = theme.colorScheme.surfaceContainerHighest;
                              fg = theme.colorScheme.onSurface;
                            } else if (isEquals) {
                              bg = theme.colorScheme.primary;
                              fg = theme.colorScheme.onPrimary;
                            } else if (isOp) {
                              bg = theme.colorScheme.primaryContainer;
                              fg = theme.colorScheme.onPrimaryContainer;
                            } else if (label == 'C' || label == 'CE') {
                              bg = theme.colorScheme.errorContainer;
                              fg = theme.colorScheme.onErrorContainer;
                            } else if (isFn) {
                              // Distinct from the operators' primary ramp, so
                              // functions and arithmetic do not read alike.
                              bg = theme.colorScheme.tertiaryContainer;
                              fg = theme.colorScheme.onTertiaryContainer;
                            } else if (isClear) {
                              bg = theme.colorScheme.secondaryContainer;
                              fg = theme.colorScheme.onSecondaryContainer;
                            }

                            // The wide '=' key fills the columns the shorter
                            // final row leaves empty, so every row still lines
                            // up with the grid above it.
                            final columns = scientific ? 5 : 4;
                            // In a short last row, 0 and = widen to fill it.
                            final spare = columns - row.length;
                            final buttonFlex =
                                spare <= 0
                                    ? 1
                                    : label == '0'
                                    ? 1 + spare ~/ 2
                                    : label == '='
                                    ? 1 + spare - spare ~/ 2
                                    : 1;

                            return Expanded(
                              flex: buttonFlex,
                              child: Padding(
                                padding: EdgeInsets.all(
                                  isLandscape
                                      ? 3.0
                                      : scientific
                                      ? 4.0
                                      : 6.0,
                                ),
                                child: SizedBox(
                                  height: rowHeight,
                                  child: ElevatedButton(
                                    style: ElevatedButton.styleFrom(
                                      backgroundColor: bg,
                                      foregroundColor: fg,
                                      padding: EdgeInsets.zero,
                                      elevation: isEquals ? 2 : 0,
                                      shadowColor:
                                          isEquals
                                              ? theme.colorScheme.primary
                                                  .withValues(alpha: 0.35)
                                              : null,
                                      shape:
                                          isNumber
                                              ? RoundedRectangleBorder(
                                                borderRadius:
                                                    BorderRadius.circular(
                                                      AppTheme.chipRadius,
                                                    ),
                                                side: BorderSide(
                                                  color: theme
                                                      .colorScheme
                                                      .outlineVariant
                                                      .withValues(alpha: 0.4),
                                                  width: 0.8,
                                                ),
                                              )
                                              : RoundedRectangleBorder(
                                                borderRadius:
                                                    BorderRadius.circular(
                                                      AppTheme.chipRadius,
                                                    ),
                                              ),
                                      minimumSize: const Size(48, 48),
                                    ),
                                    onPressed: () => _handlePress(calc, label),
                                    child: Semantics(
                                      label: _semanticLabel(label),
                                      button: true,
                                      child: Padding(
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 4,
                                        ),
                                        // U+232B is missing from some fonts
                                        // and rendered as a tofu box; draw the
                                        // backspace key as an icon instead.
                                        child:
                                            label == '⌫'
                                                ? Icon(
                                                  Icons.backspace_outlined,
                                                  size: isLandscape ? 18 : 20,
                                                )
                                                : Text(
                                                  label,
                                                  maxLines: 1,
                                                  style: TextStyle(
                                                    fontSize:
                                                        isLandscape
                                                            ? (isFn ? 14 : 13)
                                                            : scientific
                                                            ? (isNumber
                                                                ? 18
                                                                : (isFn
                                                                    ? 15
                                                                    : (isOp
                                                                        ? 20
                                                                        : 15)))
                                                            : (isNumber
                                                                ? 24
                                                                : (isFn
                                                                    ? 17
                                                                    : (isOp
                                                                        ? 26
                                                                        : 18))),
                                                    letterSpacing: 0.3,
                                                    fontWeight:
                                                        isOp || isEquals
                                                            ? FontWeight.bold
                                                            : FontWeight.w600,
                                                    fontFeatures: const [
                                                      FontFeature.tabularFigures(),
                                                    ],
                                                  ),
                                                ),
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                            );
                          }).toList(),
                    ),
                  ),
                )
                .toList(),
      ),
    );
  }

  String _semanticLabel(String label) {
    return switch (label) {
      '×' => 'Multiply',
      '÷' => 'Divide',
      '√' => 'Square root',
      'x²' => 'Square',
      '±' => 'Plus minus',
      '1/x' => 'Reciprocal',
      '⌫' => 'Backspace',
      'C' => 'Clear all',
      'CE' => 'Clear entry',
      'sin' => 'Sine',
      'cos' => 'Cosine',
      'tan' => 'Tangent',
      'log' => 'Logarithm',
      'ln' => 'Natural logarithm',
      'π' => 'Pi',
      'e' => 'Euler constant',
      '^' => 'Power',
      '%' => 'Percent',
      '(' => 'Open parenthesis',
      ')' => 'Close parenthesis',
      '=' => 'Equals',
      'MC' => 'Memory Clear',
      'MR' => 'Memory Recall',
      'M+' => 'Memory Add',
      'M-' => 'Memory Subtract',
      _ => label,
    };
  }

  void _handlePress(CalculatorProvider calc, String label) {
    if (label == 'x²') {
      calc.square();
    } else if (label == '1/x') {
      calc.reciprocal();
    } else if (label == 'MC') {
      calc.memoryClear();
    } else if (label == 'MR') {
      calc.memoryRecall();
    } else if (label == 'M+') {
      calc.memoryAdd();
    } else if (label == 'M-') {
      calc.memorySubtract();
    } else {
      calc.input(label);
    }
  }
}
