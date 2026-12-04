import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';
import '../database.dart';
import '../theme/app_theme.dart';
import '../utils/snackbar_utils.dart';

class LifeProvider extends ChangeNotifier {
  DateTime? _dob;
  bool _loading = true;
  int _lifeExpectancy = 80;

  DateTime? get dob => _dob;
  bool get loading => _loading;
  int get lifeExpectancy => _lifeExpectancy;

  LifeProvider() {
    Future.microtask(() => loadDOB());
  }

  Future<void> _loadLifeExpectancy() async {
    try {
      final db = await AppDatabase.instance.database;
      final maps = await db.query(
        'settings',
        where: 'key = ?',
        whereArgs: ['life_expectancy'],
      );
      if (maps.isNotEmpty) {
        _lifeExpectancy = int.parse(maps.first['value'] as String);
      }
    } catch (_) {}
  }

  Future<void> setLifeExpectancy(int years, [BuildContext? context]) async {
    if (years < 1 || years > 120) return;
    _lifeExpectancy = years;
    try {
      final db = await AppDatabase.instance.database;
      final maps = await db.query(
        'settings',
        where: 'key = ?',
        whereArgs: ['life_expectancy'],
      );
      if (maps.isEmpty) {
        await db.insert('settings', {
          'key': 'life_expectancy',
          'value': years.toString(),
        });
      } else {
        await db.update(
          'settings',
          {'value': years.toString()},
          where: 'key = ?',
          whereArgs: ['life_expectancy'],
        );
      }
      notifyListeners();
      if (context != null && context.mounted) {
        showSuccessSnackBar(context, 'Life expectancy updated to $years years');
      }
    } catch (e) {
      debugLog('Failed to save life expectancy: $e');
      if (context != null && context.mounted) {
        showErrorSnackBar(context, 'Failed to save life expectancy');
      }
    }
  }

  Future<void> loadDOB() async {
    _loading = true;
    notifyListeners();
    try {
      final db = await AppDatabase.instance.database;
      final maps = await db.query(
        'settings',
        where: 'key = ?',
        whereArgs: ['dob'],
      );
      if (maps.isNotEmpty) {
        _dob = DateTime.parse(maps.first['value'] as String);
      } else {
        _dob = null;
      }
      await _loadLifeExpectancy();
    } catch (e) {
      debugLog('Failed to load DOB and settings: $e');
    }
    _loading = false;
    notifyListeners();
  }

  Future<void> saveDOB(DateTime date, [BuildContext? context]) async {
    try {
      final db = await AppDatabase.instance.database;
      final val = DateFormat('yyyy-MM-dd').format(date);
      final maps = await db.query(
        'settings',
        where: 'key = ?',
        whereArgs: ['dob'],
      );
      if (maps.isEmpty) {
        await db.insert('settings', {'key': 'dob', 'value': val});
      } else {
        await db.update(
          'settings',
          {'value': val},
          where: 'key = ?',
          whereArgs: ['dob'],
        );
      }
      _dob = DateTime(date.year, date.month, date.day);
      notifyListeners();
      if (context != null && context.mounted) {
        showSuccessSnackBar(context, 'Date of birth saved');
      }
    } catch (e) {
      debugLog('Failed to save DOB: $e');
      if (context != null && context.mounted) {
        showErrorSnackBar(context, 'Failed to save date of birth');
      }
    }
  }

  Future<void> resetDOB([BuildContext? context]) async {
    try {
      final db = await AppDatabase.instance.database;
      await db.delete('settings', where: 'key = ?', whereArgs: ['dob']);
      _dob = null;
      notifyListeners();
      if (context != null && context.mounted) {
        showSuccessSnackBar(context, 'Date of birth reset');
      }
    } catch (e) {
      debugLog('Failed to reset DOB: $e');
      if (context != null && context.mounted) {
        showErrorSnackBar(context, 'Failed to reset date of birth');
      }
    }
  }
}

class LifeScreen extends StatelessWidget {
  const LifeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final provider = context.watch<LifeProvider>();

    if (provider.loading) {
      return Scaffold(
        body: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const CircularProgressIndicator(),
              const SizedBox(height: 16),
              Text(
                'Loading your life tracker...',
                style: theme.textTheme.bodyMedium?.copyWith(
                  color: theme.colorScheme.onSurfaceVariant,
                ),
              ),
            ],
          ),
        ),
      );
    }

    if (provider.dob == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Life Journey'), centerTitle: true),
        body: SafeArea(
          child: Container(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [
                  theme.colorScheme.surface,
                  theme.colorScheme.primary.withValues(alpha: 0.05),
                ],
              ),
            ),
            child: LayoutBuilder(
              builder:
                  (context, constraints) => SingleChildScrollView(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 24,
                      vertical: 24,
                    ),
                    child: ConstrainedBox(
                      constraints: BoxConstraints(
                        minHeight: constraints.maxHeight - 48,
                      ),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Icon(
                            Icons.hourglass_empty_rounded,
                            size: 96,
                            color: theme.colorScheme.primary,
                          ),
                          const SizedBox(height: 24),
                          Text(
                            'How many days have you been alive?',
                            style: theme.textTheme.headlineMedium?.copyWith(
                              fontWeight: FontWeight.bold,
                            ),
                            textAlign: TextAlign.center,
                          ),
                          const SizedBox(height: 12),
                          Text(
                            'Enter your date of birth to see your live life progress, time elapsed, and remaining years.',
                            style: theme.textTheme.bodyLarge?.copyWith(
                              color: theme.colorScheme.onSurfaceVariant,
                            ),
                            textAlign: TextAlign.center,
                          ),
                          const SizedBox(height: 40),
                          Semantics(
                            button: true,
                            label: 'Enter date of birth',
                            child: FilledButton.icon(
                              onPressed: () async {
                                HapticFeedback.selectionClick();
                                final picked = await showDatePicker(
                                  context: context,
                                  initialDate:
                                      provider.dob ?? DateTime(2000, 1, 1),
                                  firstDate: DateTime(1900),
                                  lastDate: DateTime.now(),
                                  // Birthdays are years back: open on the year grid, not a month.
                                  initialDatePickerMode: DatePickerMode.year,
                                  helpText: 'Select your date of birth',
                                );
                                if (picked != null && context.mounted) {
                                  await provider.saveDOB(picked, context);
                                }
                              },
                              style: FilledButton.styleFrom(
                                padding: const EdgeInsets.symmetric(
                                  vertical: 16,
                                ),
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(
                                    AppTheme.buttonRadius,
                                  ),
                                ),
                                minimumSize: const Size.fromHeight(56),
                              ),
                              icon: const Icon(Icons.calendar_today),
                              label: const Text(
                                'Enter Date of Birth',
                                style: TextStyle(
                                  fontSize: 16,
                                  fontWeight: FontWeight.bold,
                                ),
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
      );
    }

    final dob = provider.dob!;
    final expectedYears = provider.lifeExpectancy;

    return _LifeScreenContent(
      dob: dob,
      expectedYears: expectedYears,
      provider: provider,
    );
  }
}

class _LifeScreenContent extends StatefulWidget {
  final DateTime dob;
  final int expectedYears;
  final LifeProvider provider;

  const _LifeScreenContent({
    required this.dob,
    required this.expectedYears,
    required this.provider,
  });

  @override
  State<_LifeScreenContent> createState() => _LifeScreenContentState();
}

class _LifeScreenContentState extends State<_LifeScreenContent>
    with SingleTickerProviderStateMixin {
  late final AnimationController _pulseController;

  @override
  void initState() {
    super.initState();
    _pulseController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1500),
    )..repeat(reverse: true);
  }

  @override
  void dispose() {
    _pulseController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(
        centerTitle: true,
        title: const Text('Life Journey'),
        actions: [
          IconButton(
            icon: const Icon(Icons.speed_rounded),
            tooltip: 'Life expectancy',
            onPressed: () {
              HapticFeedback.selectionClick();
              _showLifeExpectancyDialog(context, widget.provider);
            },
          ),
          IconButton(
            icon: const Icon(Icons.edit_calendar_rounded),
            tooltip: 'Change date of birth',
            onPressed: () {
              HapticFeedback.selectionClick();
              _pickDate(context, widget.provider);
            },
          ),
          IconButton(
            icon: const Icon(Icons.settings_backup_restore_rounded),
            tooltip: 'Reset date of birth',
            onPressed: () {
              HapticFeedback.selectionClick();
              _confirmReset(context, widget.provider);
            },
          ),
        ],
      ),
      body: SafeArea(
        top: false,
        child: _SecondTicker(
          builder: (context, now) {
            final difference = now.difference(widget.dob);
            int years = now.year - widget.dob.year;
            int months = now.month - widget.dob.month;
            int days = now.day - widget.dob.day;
            if (days < 0) {
              months--;
              final prevMonth = DateTime(now.year, now.month, 0);
              days += prevMonth.day;
            }
            if (months < 0) {
              years--;
              months += 12;
            }

            final totalDays = difference.inDays;
            final totalHours = difference.inHours;
            final totalMinutes = difference.inMinutes;
            final totalSeconds = difference.inSeconds;
            final totalExpectedDays = widget.expectedYears * 365.25;
            final lifePercentage = (totalDays / totalExpectedDays) * 100;
            final formattedPercentage = lifePercentage.toStringAsFixed(2);

            final expectedDeathDate = DateTime(
              widget.dob.year + widget.expectedYears,
              widget.dob.month,
              widget.dob.day,
            );
            final remainingDuration = expectedDeathDate.difference(now);
            int remainingYears = expectedDeathDate.year - now.year;
            int remainingMonths = expectedDeathDate.month - now.month;
            int remainingDays = expectedDeathDate.day - now.day;
            if (remainingDays < 0) {
              remainingMonths--;
              final prevMonth = DateTime(
                expectedDeathDate.year,
                expectedDeathDate.month,
                0,
              );
              remainingDays += prevMonth.day;
            }
            if (remainingMonths < 0) {
              remainingYears--;
              remainingMonths += 12;
            }
            if (remainingDuration.isNegative) {
              remainingYears = 0;
              remainingMonths = 0;
              remainingDays = 0;
            }

            final midBandColor =
                theme.brightness == Brightness.light
                    ? const Color(0xFFB26A00)
                    : Colors.amber.shade300;
            final progressColor =
                lifePercentage < 50
                    ? theme.colorScheme.primary
                    : lifePercentage < 80
                    ? midBandColor
                    : theme.colorScheme.secondary;

            return SingleChildScrollView(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Card(
                    elevation: 0,
                    color: theme.colorScheme.primaryContainer.withValues(
                      alpha: 0.3,
                    ),
                    child: Padding(
                      padding: const EdgeInsets.all(20),
                      child: Column(
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Flexible(
                                child: Text(
                                  'TIME ELAPSED SINCE BIRTH',
                                  // Two lines rather than "TIME ELAPSED
                                  // SINCE…" on narrow phones / large text.
                                  maxLines: 2,
                                  textAlign: TextAlign.center,
                                  overflow: TextOverflow.ellipsis,
                                  style: theme.textTheme.labelLarge?.copyWith(
                                    letterSpacing: 1.2,
                                    fontWeight: FontWeight.bold,
                                    color: theme.colorScheme.primary,
                                  ),
                                ),
                              ),
                              const SizedBox(width: 8),
                              _LiveBadge(
                                controller: _pulseController,
                                color: theme.colorScheme.primary,
                              ),
                            ],
                          ),
                          const SizedBox(height: 16),
                          Semantics(
                            label:
                                '$years years, $months months, $days days elapsed since birth',
                            child: FittedBox(
                              fit: BoxFit.scaleDown,
                              child: Row(
                                mainAxisAlignment: MainAxisAlignment.center,
                                crossAxisAlignment: CrossAxisAlignment.baseline,
                                textBaseline: TextBaseline.alphabetic,
                                children: [
                                  Text(
                                    '$years',
                                    style: const TextStyle(
                                      fontSize: 48,
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                  Text(
                                    ' yrs  ',
                                    style: theme.textTheme.bodyMedium?.copyWith(
                                      color: theme.colorScheme.onSurfaceVariant,
                                    ),
                                  ),
                                  Text(
                                    '$months',
                                    style: const TextStyle(
                                      fontSize: 48,
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                  Text(
                                    ' mos  ',
                                    style: theme.textTheme.bodyMedium?.copyWith(
                                      color: theme.colorScheme.onSurfaceVariant,
                                    ),
                                  ),
                                  Text(
                                    '$days',
                                    style: const TextStyle(
                                      fontSize: 48,
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                  Text(
                                    ' days',
                                    style: theme.textTheme.bodyMedium?.copyWith(
                                      color: theme.colorScheme.onSurfaceVariant,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                          const SizedBox(height: 8),
                          Text(
                            'Born on ${DateFormat('MMMM d, yyyy').format(widget.dob)}',
                            style: theme.textTheme.bodyMedium?.copyWith(
                              color: theme.colorScheme.onSurfaceVariant,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Card(
                    elevation: 0,
                    child: Padding(
                      padding: const EdgeInsets.all(20),
                      child: Column(
                        children: [
                          Row(
                            children: [
                              const Expanded(
                                child: Text(
                                  'Life Progress Meter',
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(
                                    fontSize: 14,
                                    fontWeight: FontWeight.bold,
                                  ),
                                ),
                              ),
                              const SizedBox(width: 12),
                              Text(
                                '$formattedPercentage%',
                                style: TextStyle(
                                  fontSize: 14,
                                  fontWeight: FontWeight.bold,
                                  color: progressColor,
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 12),
                          Semantics(
                            label: 'Life progress',
                            value: '$formattedPercentage% complete',
                            child: ClipRRect(
                              borderRadius: BorderRadius.circular(8),
                              child: LinearProgressIndicator(
                                value: (lifePercentage / 100).clamp(0.0, 1.0),
                                minHeight: 14,
                                backgroundColor:
                                    theme.colorScheme.surfaceContainerHighest,
                                valueColor: AlwaysStoppedAnimation<Color>(
                                  progressColor,
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(height: 8),
                          // Scale ends instead of a fixed "Early years ·
                          // Past halfway · Final stretch" line that never
                          // changed with the bar.
                          Row(
                            children: [
                              Text(
                                'Birth',
                                style: theme.textTheme.bodySmall?.copyWith(
                                  color: theme.colorScheme.onSurfaceVariant,
                                ),
                              ),
                              Expanded(
                                child: Text(
                                  lifePercentage < 50
                                      ? 'Early years'
                                      : lifePercentage < 80
                                      ? 'Past halfway'
                                      : 'Final stretch',
                                  textAlign: TextAlign.center,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: theme.textTheme.bodySmall?.copyWith(
                                    fontWeight: FontWeight.w700,
                                    color: progressColor,
                                  ),
                                ),
                              ),
                              Text(
                                'Age ${widget.expectedYears}',
                                style: theme.textTheme.bodySmall?.copyWith(
                                  color: theme.colorScheme.onSurfaceVariant,
                                ),
                              ),
                            ],
                          ),
                          TextButton.icon(
                            onPressed: () {
                              HapticFeedback.selectionClick();
                              _showLifeExpectancyDialog(
                                context,
                                widget.provider,
                              );
                            },
                            style: TextButton.styleFrom(
                              foregroundColor:
                                  theme.colorScheme.onSurfaceVariant,
                              padding: const EdgeInsets.symmetric(
                                horizontal: 8,
                                vertical: 8,
                              ),
                              minimumSize: const Size(0, 48),
                            ),
                            icon: const Icon(Icons.tune_rounded, size: 16),
                            label: Text(
                              'Based on a life expectancy of ${widget.expectedYears} years — tap to adjust',
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              textAlign: TextAlign.center,
                              style: theme.textTheme.bodySmall,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            'You have lived $formattedPercentage% of your expected life.',
                            style: theme.textTheme.bodyMedium?.copyWith(
                              fontWeight: FontWeight.bold,
                              color: progressColor,
                            ),
                            textAlign: TextAlign.center,
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Card(
                    elevation: 0,
                    color: theme.colorScheme.tertiaryContainer.withValues(
                      alpha: 0.3,
                    ),
                    child: Padding(
                      padding: const EdgeInsets.all(20),
                      child: Column(
                        children: [
                          Row(
                            children: [
                              Icon(
                                Icons.hourglass_bottom_rounded,
                                color: theme.colorScheme.tertiary,
                                size: 20,
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: FittedBox(
                                  fit: BoxFit.scaleDown,
                                  alignment: Alignment.centerLeft,
                                  child: Text(
                                    'EXPECTED REMAINING TIME',
                                    maxLines: 1,
                                    style: theme.textTheme.labelLarge?.copyWith(
                                      letterSpacing: 1,
                                      color: theme.colorScheme.tertiary,
                                    ),
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 12),
                          Semantics(
                            label:
                                '$remainingYears years, $remainingMonths months, $remainingDays days remaining',
                            child: FittedBox(
                              fit: BoxFit.scaleDown,
                              child: Row(
                                crossAxisAlignment: CrossAxisAlignment.baseline,
                                textBaseline: TextBaseline.alphabetic,
                                children: [
                                  Text(
                                    '$remainingYears',
                                    style: const TextStyle(
                                      fontSize: 36,
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                  Text(
                                    ' yrs  ',
                                    style: theme.textTheme.bodyMedium?.copyWith(
                                      color: theme.colorScheme.onSurfaceVariant,
                                    ),
                                  ),
                                  Text(
                                    '$remainingMonths',
                                    style: const TextStyle(
                                      fontSize: 36,
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                  Text(
                                    ' mos  ',
                                    style: theme.textTheme.bodyMedium?.copyWith(
                                      color: theme.colorScheme.onSurfaceVariant,
                                    ),
                                  ),
                                  Text(
                                    '$remainingDays',
                                    style: const TextStyle(
                                      fontSize: 36,
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                  Text(
                                    ' days',
                                    style: theme.textTheme.bodyMedium?.copyWith(
                                      color: theme.colorScheme.onSurfaceVariant,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                          const SizedBox(height: 8),
                          _LiveRemainingDurationTicker(
                            expectedDeathDate: expectedDeathDate,
                            color: theme.colorScheme.tertiary,
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    'REAL-TIME LIFE METRICS',
                    style: theme.textTheme.labelLarge?.copyWith(
                      letterSpacing: 1,
                      color: theme.colorScheme.onSurfaceVariant,
                    ),
                  ),
                  const SizedBox(height: 8),
                  RepaintBoundary(
                    child: LayoutBuilder(
                      builder: (context, constraints) {
                        final crossAxisCount =
                            constraints.maxWidth < 400
                                ? 2
                                : constraints.maxWidth < 700
                                ? 3
                                : 6;
                        // Size the tiles to their content instead of a fixed
                        // 1.25 ratio, which left most of each card empty.
                        final textFactor = (MediaQuery.textScalerOf(
                                  context,
                                ).scale(14.0) /
                                14.0)
                            .clamp(1.0, 1.8);
                        final tileWidth =
                            (constraints.maxWidth - (crossAxisCount - 1) * 12) /
                            crossAxisCount;
                        final tileHeight = 74.0 * textFactor;
                        return GridView.count(
                          crossAxisCount: crossAxisCount,
                          shrinkWrap: true,
                          physics: const NeverScrollableScrollPhysics(),
                          childAspectRatio: tileWidth / tileHeight,
                          crossAxisSpacing: 12,
                          mainAxisSpacing: 12,
                          children: [
                            _MetricCard(
                              title: 'Total Days',
                              value: NumberFormat('#,###').format(totalDays),
                              icon: Icons.today_rounded,
                              color: theme.colorScheme.tertiary,
                            ),
                            _MetricCard(
                              title: 'Total Weeks',
                              value: NumberFormat(
                                '#,###',
                              ).format((totalDays / 7).round()),
                              icon: Icons.date_range_rounded,
                              color: theme.colorScheme.primary,
                            ),
                            // Sixth tile, so the grid has no orphan cell in
                            // either the 2- or 3-column layout.
                            _MetricCard(
                              title: 'Total Months',
                              value: NumberFormat(
                                '#,###',
                              ).format(years * 12 + months),
                              icon: Icons.calendar_month_rounded,
                              color: theme.colorScheme.secondary,
                            ),
                            _MetricCard(
                              title: 'Total Hours',
                              value: NumberFormat('#,###').format(totalHours),
                              icon: Icons.watch_later_rounded,
                              color: theme.colorScheme.secondary,
                            ),
                            _MetricCard(
                              title: 'Total Minutes',
                              // Full figures (scaled to fit) so the
                              // "real-time" tiles visibly count up; "14M"
                              // never changed.
                              value: NumberFormat('#,###').format(totalMinutes),
                              icon: Icons.timer_rounded,
                              color: theme.colorScheme.tertiary,
                            ),
                            _MetricCard(
                              title: 'Total Seconds',
                              value: NumberFormat('#,###').format(totalSeconds),
                              icon: Icons.hourglass_full_rounded,
                              color: theme.colorScheme.tertiary,
                            ),
                          ],
                        );
                      },
                    ),
                  ),
                  const SizedBox(height: 16),
                  RepaintBoundary(
                    child: _LifeMilestonesCard(dob: widget.dob, theme: theme),
                  ),
                  const SizedBox(height: 16),
                ],
              ),
            );
          },
        ),
      ),
    );
  }

  Future<void> _pickDate(BuildContext context, LifeProvider provider) async {
    HapticFeedback.selectionClick();
    final picked = await showDatePicker(
      context: context,
      initialDate: provider.dob ?? DateTime(2000, 1, 1),
      firstDate: DateTime(1900),
      lastDate: DateTime.now(),
      // Birthdays are years back: open on the year grid, not a month.
      initialDatePickerMode: DatePickerMode.year,
      helpText: 'Select your date of birth',
    );
    if (picked != null && context.mounted) {
      await provider.saveDOB(picked, context);
    }
  }

  Future<void> _showLifeExpectancyDialog(
    BuildContext context,
    LifeProvider provider,
  ) async {
    final controller = TextEditingController(
      text: provider.lifeExpectancy.toString(),
    );
    await showDialog(
      context: context,
      builder: (ctx) {
        return LifeExpectancyDialog(
          controller: controller,
          initialValue: provider.lifeExpectancy,
          onSave: (years) {
            provider.setLifeExpectancy(years, context);
          },
        );
      },
    );
    controller.dispose();
  }

  Future<void> _confirmReset(
    BuildContext context,
    LifeProvider provider,
  ) async {
    HapticFeedback.selectionClick();
    final theme = Theme.of(context);
    final confirmed = await showDialog<bool>(
      context: context,
      builder:
          (ctx) => AlertDialog(
            title: const Text('Reset Date of Birth'),
            content: const Text(
              'This will permanently delete your date of birth and reset the Life Tracker. Your other data will not be affected.',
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
                child: const Text('Reset'),
              ),
            ],
          ),
    );
    if (confirmed == true && context.mounted) {
      await provider.resetDOB(context);
    }
  }
}

class LifeExpectancyDialog extends StatefulWidget {
  final TextEditingController controller;
  final int initialValue;
  final ValueChanged<int> onSave;

  const LifeExpectancyDialog({
    super.key,
    required this.controller,
    required this.initialValue,
    required this.onSave,
  });

  @override
  State<LifeExpectancyDialog> createState() => _LifeExpectancyDialogState();
}

class _LifeExpectancyDialogState extends State<LifeExpectancyDialog> {
  String? _errorText;

  @override
  void initState() {
    super.initState();
    widget.controller.addListener(_validateInput);
  }

  @override
  void dispose() {
    widget.controller.removeListener(_validateInput);
    super.dispose();
  }

  void _validateInput() {
    final text = widget.controller.text.trim();
    setState(() {
      if (text.isEmpty) {
        _errorText = 'Please enter a value';
      } else {
        final value = int.tryParse(text);
        if (value == null) {
          _errorText = 'Please enter a valid number';
        } else if (value < 1) {
          _errorText = 'Must be at least 1';
        } else if (value > 120) {
          _errorText = 'Must be 120 or less';
        } else {
          _errorText = null;
        }
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Text('Set Life Expectancy'),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          TextField(
            controller: widget.controller,
            keyboardType: TextInputType.number,
            autofocus: true,
            inputFormatters: [
              FilteringTextInputFormatter.digitsOnly,
              LengthLimitingTextInputFormatter(3),
            ],
            decoration: InputDecoration(
              labelText: 'Expected years',
              helperText: 'Average life expectancy used for progress meter',
              errorText: _errorText,
            ),
          ),
          if (_errorText != null) ...[const SizedBox(height: 8)],
        ],
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(context),
          child: const Text('Cancel'),
        ),
        FilledButton(
          onPressed:
              _errorText == null && widget.controller.text.trim().isNotEmpty
                  ? () {
                    final years = int.parse(widget.controller.text.trim());
                    HapticFeedback.selectionClick();
                    widget.onSave(years);
                    Navigator.pop(context);
                  }
                  : null,
          child: const Text('Save'),
        ),
      ],
    );
  }
}

/// Rebuilds its child once a second, but only while this subtree is ticking.
///
/// The screens live in an IndexedStack, so the Life tab stays alive when it is
/// not selected; a bare `Stream.periodic` there rebuilds every second in the
/// background forever. TickerMode is false for the unselected tabs, so this
/// stops instead.
class _SecondTicker extends StatefulWidget {
  final Widget Function(BuildContext context, DateTime now) builder;
  const _SecondTicker({required this.builder});

  @override
  State<_SecondTicker> createState() => _SecondTickerState();
}

class _SecondTickerState extends State<_SecondTicker> {
  Timer? _timer;
  DateTime _now = DateTime.now();

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    // TickerMode.valuesOf replaces this on Flutter 3.35+, but that is newer
    // than the SDK floor this package declares, so stay on the compatible API.
    // ignore: deprecated_member_use
    if (TickerMode.of(context)) {
      _now = DateTime.now();
      _timer ??= Timer.periodic(const Duration(seconds: 1), (_) {
        if (mounted) setState(() => _now = DateTime.now());
      });
    } else {
      _timer?.cancel();
      _timer = null;
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => widget.builder(context, _now);
}

class _LiveBadge extends StatelessWidget {
  final AnimationController controller;
  final Color color;

  const _LiveBadge({required this.controller, required this.color});

  @override
  Widget build(BuildContext context) {
    final scaleAnimation = Tween<double>(
      begin: 0.75,
      end: 1.35,
    ).animate(CurvedAnimation(parent: controller, curve: Curves.easeInOut));
    final borderAlpha = Tween<double>(
      begin: 0.15,
      end: 0.4,
    ).animate(controller);
    return ExcludeSemantics(
      child: AnimatedBuilder(
        animation: controller,
        builder: (context, child) {
          return Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
            decoration: BoxDecoration(
              color: color.withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(AppTheme.chipRadius),
              border: Border.all(
                color: color.withValues(alpha: borderAlpha.value),
              ),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                ScaleTransition(
                  scale: scaleAnimation,
                  child: Container(
                    width: 6,
                    height: 6,
                    decoration: BoxDecoration(
                      color: color,
                      shape: BoxShape.circle,
                    ),
                  ),
                ),
                const SizedBox(width: 4),
                Text(
                  'LIVE',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.bold,
                    color: color,
                    letterSpacing: 0.5,
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}

class _MetricCard extends StatelessWidget {
  final String title;
  final String value;
  final IconData icon;
  final Color color;
  const _MetricCard({
    required this.title,
    required this.value,
    required this.icon,
    required this.color,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Semantics(
      label: '$title: $value',
      child: Card(
        elevation: 0,
        color: color.withValues(alpha: 0.12),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppTheme.cardRadius),
          side: BorderSide(
            color: theme.colorScheme.outlineVariant.withValues(alpha: 0.4),
          ),
        ),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Text(
                      title,
                      style: theme.textTheme.bodySmall?.copyWith(
                        color: theme.colorScheme.onSurfaceVariant,
                        fontSize: 11,
                      ),
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                  const SizedBox(width: 4),
                  Icon(icon, color: color, size: 14),
                ],
              ),
              const SizedBox(height: 4),
              FittedBox(
                fit: BoxFit.scaleDown,
                alignment: Alignment.centerLeft,
                child: Text(
                  value,
                  style: theme.textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.bold,
                    color: color,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _LiveRemainingDurationTicker extends StatefulWidget {
  final DateTime expectedDeathDate;
  final Color color;

  const _LiveRemainingDurationTicker({
    required this.expectedDeathDate,
    required this.color,
  });

  @override
  State<_LiveRemainingDurationTicker> createState() =>
      _LiveRemainingDurationTickerState();
}

class _LiveRemainingDurationTickerState
    extends State<_LiveRemainingDurationTicker> {
  Timer? _timer;
  late Duration _remaining;

  @override
  void initState() {
    super.initState();
    _remaining = widget.expectedDeathDate.difference(DateTime.now());
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    // TickerMode is false while the Life tab is off-screen in the IndexedStack,
    // so the per-second rebuild stops instead of running in the background.
    // TickerMode.valuesOf replaces this on Flutter 3.35+, but that is newer
    // than the SDK floor this package declares, so stay on the compatible API.
    // ignore: deprecated_member_use
    if (TickerMode.of(context)) {
      _timer ??= Timer.periodic(const Duration(seconds: 1), (_) {
        if (mounted) {
          setState(() {
            _remaining = widget.expectedDeathDate.difference(DateTime.now());
          });
        }
      });
      _remaining = widget.expectedDeathDate.difference(DateTime.now());
    } else {
      _timer?.cancel();
      _timer = null;
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final hours = _remaining.isNegative ? 0 : _remaining.inHours % 24;
    final mins = _remaining.isNegative ? 0 : _remaining.inMinutes % 60;
    final secs = _remaining.isNegative ? 0 : _remaining.inSeconds % 60;

    return Semantics(
      label: 'Time remaining today: $hours hours $mins minutes',
      container: true,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        decoration: BoxDecoration(
          color: widget.color.withValues(alpha: 0.1),
          borderRadius: BorderRadius.circular(AppTheme.chipRadius),
        ),
        child: FittedBox(
          fit: BoxFit.scaleDown,
          child: ExcludeSemantics(
            child: Text(
              'Time left today: ${hours}h ${mins}m ${secs}s',
              style: theme.textTheme.bodySmall?.copyWith(
                fontWeight: FontWeight.bold,
                color: widget.color,
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _LifeMilestonesCard extends StatelessWidget {
  final DateTime dob;
  final ThemeData theme;

  const _LifeMilestonesCard({required this.dob, required this.theme});

  @override
  Widget build(BuildContext context) {
    final now = DateTime.now();
    // Compare calendar dates, not instants: against "now" the birthday itself
    // (midnight) counted as past and jumped a year ahead, and the day before
    // rounded down to 0 days and already said "Happy Birthday".
    final today = DateTime(now.year, now.month, now.day);
    DateTime nextBirthday = DateTime(now.year, dob.month, dob.day);
    if (nextBirthday.isBefore(today)) {
      nextBirthday = DateTime(now.year + 1, dob.month, dob.day);
    }
    final daysToNextBirthday =
        DateTime.utc(
          nextBirthday.year,
          nextBirthday.month,
          nextBirthday.day,
        ).difference(DateTime.utc(today.year, today.month, today.day)).inDays;
    final turningAge = nextBirthday.year - dob.year;

    final daysLived =
        DateTime.utc(
          today.year,
          today.month,
          today.day,
        ).difference(DateTime.utc(dob.year, dob.month, dob.day)).inDays;
    final nextMilestoneDay = ((daysLived ~/ 1000) + 1) * 1000;
    final daysToMilestone = nextMilestoneDay - daysLived;
    final nextMilestoneDate = DateTime(
      dob.year,
      dob.month,
      dob.day + nextMilestoneDay,
    );

    return Card(
      elevation: 0,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(
                  Icons.flag_rounded,
                  color: theme.colorScheme.primary,
                  size: 20,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    'Upcoming Milestones',
                    style: theme.textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.bold,
                    ),
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: theme.colorScheme.surfaceContainerHighest.withValues(
                  alpha: 0.4,
                ),
                borderRadius: BorderRadius.circular(AppTheme.chipRadius),
              ),
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: Colors.amber.withValues(alpha: 0.2),
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(
                      Icons.cake_rounded,
                      color: Colors.amber,
                      size: 20,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Turning $turningAge',
                          style: const TextStyle(
                            fontWeight: FontWeight.bold,
                            fontSize: 14,
                          ),
                        ),
                        Text(
                          daysToNextBirthday == 0
                              ? 'Happy Birthday! 🎉'
                              : '$daysToNextBirthday day${daysToNextBirthday > 1 ? 's' : ''} away (${DateFormat('MMM d').format(nextBirthday)})',
                          style: theme.textTheme.bodySmall?.copyWith(
                            color: theme.colorScheme.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                  ),
                  if (daysToNextBirthday > 0)
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 4,
                      ),
                      decoration: BoxDecoration(
                        color: theme.colorScheme.primaryContainer,
                        borderRadius: BorderRadius.circular(
                          AppTheme.chipRadius,
                        ),
                      ),
                      child: Text(
                        '$daysToNextBirthday d',
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.bold,
                          color: theme.colorScheme.onPrimaryContainer,
                        ),
                      ),
                    ),
                ],
              ),
            ),
            const SizedBox(height: 8),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: theme.colorScheme.surfaceContainerHighest.withValues(
                  alpha: 0.4,
                ),
                borderRadius: BorderRadius.circular(AppTheme.chipRadius),
              ),
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: theme.colorScheme.tertiary.withValues(alpha: 0.2),
                      shape: BoxShape.circle,
                    ),
                    child: Icon(
                      Icons.stars_rounded,
                      color: theme.colorScheme.tertiary,
                      size: 20,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Day ${NumberFormat('#,###').format(nextMilestoneDay)} of Life',
                          style: const TextStyle(
                            fontWeight: FontWeight.bold,
                            fontSize: 14,
                          ),
                        ),
                        Text(
                          'In $daysToMilestone day${daysToMilestone == 1 ? '' : 's'} on ${DateFormat('MMM d, yyyy').format(nextMilestoneDate)}',
                          style: theme.textTheme.bodySmall?.copyWith(
                            color: theme.colorScheme.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 4,
                    ),
                    decoration: BoxDecoration(
                      color: theme.colorScheme.tertiaryContainer,
                      borderRadius: BorderRadius.circular(AppTheme.chipRadius),
                    ),
                    child: Text(
                      '$daysToMilestone d',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.bold,
                        color: theme.colorScheme.onTertiaryContainer,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
