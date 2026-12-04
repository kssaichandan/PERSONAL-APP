import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:timezone/timezone.dart' as tz;
import '../database.dart';
import '../services/notification_service.dart';
import '../utils/snackbar_utils.dart';
import '../widgets/app_color_picker.dart';

// =============================================================================
// Constants — Icon Map (55 icons), Categories, Color Presets
// =============================================================================

const int _defaultHabitColor = 0xFF1E88E5;

/// Formats a stored "HH:mm" reminder in the device's 12/24-hour style.
String _formatHabitTime(BuildContext context, String hhmm) {
  final parts = hhmm.split(':');
  final hour = parts.isNotEmpty ? int.tryParse(parts[0]) : null;
  final minute = parts.length > 1 ? int.tryParse(parts[1]) : null;
  if (hour == null || minute == null) return hhmm;
  return TimeOfDay(hour: hour, minute: minute).format(context);
}

IconData _getIconData(String name) {
  switch (name) {
    case 'bathtub':
      return Icons.bathtub_rounded;
    case 'sports_esports':
      return Icons.sports_esports_rounded;
    case 'fitness_center':
      return Icons.fitness_center_rounded;
    case 'book':
      return Icons.book_rounded;
    case 'water_drop':
      return Icons.water_drop_rounded;
    case 'bed':
      return Icons.bedtime_rounded;
    case 'school':
      return Icons.school_rounded;
    case 'star':
      return Icons.star_rounded;
    case 'directions_run':
      return Icons.directions_run_rounded;
    case 'self_improvement':
      return Icons.self_improvement_rounded;
    case 'spa':
      return Icons.spa_rounded;
    case 'pool':
      return Icons.pool_rounded;
    case 'hiking':
      return Icons.hiking_rounded;
    case 'pets':
      return Icons.pets_rounded;
    case 'restaurant':
      return Icons.restaurant_rounded;
    case 'local_drink':
      return Icons.local_drink_rounded;
    case 'psychology':
      return Icons.psychology_rounded;
    case 'lightbulb':
      return Icons.lightbulb_rounded;
    case 'edit_note':
      return Icons.edit_note_rounded;
    case 'auto_stories':
      return Icons.auto_stories_rounded;
    case 'headphones':
      return Icons.headphones_rounded;
    case 'code':
      return Icons.code_rounded;
    case 'weekend':
      return Icons.weekend_rounded;
    case 'local_florist':
      return Icons.local_florist_rounded;
    case 'music_note':
      return Icons.music_note_rounded;
    case 'coffee':
      return Icons.coffee_rounded;
    case 'favorite':
      return Icons.favorite_rounded;
    case 'payments':
      return Icons.payments_rounded;
    case 'shopping_cart':
      return Icons.shopping_cart_rounded;
    case 'savings':
      return Icons.savings_rounded;
    case 'account_balance':
      return Icons.account_balance_rounded;
    case 'receipt_long':
      return Icons.receipt_long_rounded;
    case 'groups':
      return Icons.groups_rounded;
    case 'celebration':
      return Icons.celebration_rounded;
    case 'diversity_3':
      return Icons.diversity_3_rounded;
    case 'volunteer_activism':
      return Icons.volunteer_activism_rounded;
    case 'emoji_emotions':
      return Icons.emoji_emotions_rounded;
    case 'cleaning_services':
      return Icons.cleaning_services_rounded;
    case 'yard':
      return Icons.yard_rounded;
    case 'kitchen':
      return Icons.kitchen_rounded;
    case 'checkroom':
      return Icons.checkroom_rounded;
    case 'build':
      return Icons.build_rounded;
    case 'eco':
      return Icons.eco_rounded;
    case 'bolt':
      return Icons.bolt_rounded;
    case 'rocket_launch':
      return Icons.rocket_launch_rounded;
    case 'palette':
      return Icons.palette_rounded;
    case 'explore':
      return Icons.explore_rounded;
    case 'emoji_events':
      return Icons.emoji_events_rounded;
    case 'schedule':
      return Icons.schedule_rounded;
    case 'wb_sunny':
      return Icons.wb_sunny_rounded;
    case 'nightlight':
      return Icons.nightlight_rounded;
    case 'brush':
      return Icons.brush_rounded;
    case 'health_and_safety':
      return Icons.health_and_safety_rounded;
    case 'meditation':
      return Icons.self_improvement_rounded;
    default:
      return Icons.star_rounded;
  }
}

const List<String> _allIconKeys = [
  'bathtub',
  'sports_esports',
  'fitness_center',
  'book',
  'water_drop',
  'bed',
  'school',
  'star',
  'directions_run',
  'self_improvement',
  'spa',
  'pool',
  'hiking',
  'pets',
  'restaurant',
  'local_drink',
  'psychology',
  'lightbulb',
  'edit_note',
  'auto_stories',
  'headphones',
  'code',
  'weekend',
  'local_florist',
  'music_note',
  'coffee',
  'favorite',
  'payments',
  'shopping_cart',
  'savings',
  'account_balance',
  'receipt_long',
  'groups',
  'celebration',
  'diversity_3',
  'volunteer_activism',
  'emoji_emotions',
  'cleaning_services',
  'yard',
  'kitchen',
  'checkroom',
  'build',
  'eco',
  'bolt',
  'rocket_launch',
  'palette',
  'explore',
  'emoji_events',
  'schedule',
  'wb_sunny',
  'nightlight',
  'brush',
  'health_and_safety',
  'meditation',
];

const Map<String, List<String>> _iconCategories = {
  'All': _allIconKeys,
  'Health': [
    'fitness_center',
    'directions_run',
    'self_improvement',
    'spa',
    'pool',
    'hiking',
    'pets',
    'restaurant',
    'local_drink',
    'health_and_safety',
    'meditation',
  ],
  'Mind': [
    'book',
    'school',
    'psychology',
    'lightbulb',
    'edit_note',
    'auto_stories',
    'headphones',
    'code',
  ],
  'Self-Care': [
    'bathtub',
    'water_drop',
    'bed',
    'weekend',
    'local_florist',
    'music_note',
    'coffee',
    'favorite',
    'spa',
    'nightlight',
  ],
  'Play': [
    'sports_esports',
    'star',
    'celebration',
    'emoji_emotions',
    'pets',
    'palette',
    'explore',
  ],
  'Finance': [
    'payments',
    'shopping_cart',
    'savings',
    'account_balance',
    'receipt_long',
  ],
  'Social': [
    'groups',
    'celebration',
    'diversity_3',
    'volunteer_activism',
    'emoji_emotions',
  ],
  'Home': [
    'cleaning_services',
    'yard',
    'kitchen',
    'checkroom',
    'build',
    'eco',
    'local_florist',
  ],
  'Goals': [
    'bolt',
    'rocket_launch',
    'emoji_events',
    'schedule',
    'wb_sunny',
    'brush',
    'lightbulb',
  ],
};

const List<int> _colorPresets = [
  0xFF1E88E5,
  0xFF1565C0,
  0xFF0097A7,
  0xFF00897B,
  0xFF43A047,
  0xFF7CB342,
  0xFFF9A825,
  0xFFFFB300,
  0xFFFF8F00,
  0xFFE53935,
  0xFFD81B60,
  0xFF8E24AA,
];

// =============================================================================
// Model
// =============================================================================

class Habit {
  final int? id;
  final String name;
  final String icon;
  final String? reminderTime;
  final DateTime createdAt;
  final int displayOrder;
  final int color;
  final String habitType;
  final int targetCount;

  Habit({
    this.id,
    required this.name,
    required this.icon,
    this.reminderTime,
    required this.createdAt,
    this.displayOrder = 0,
    this.color = _defaultHabitColor,
    this.habitType = 'yes_no',
    this.targetCount = 0,
  });

  bool get isYesNo => habitType == 'yes_no';
  bool get isCountWithTarget => habitType == 'count_target';
  bool get isFreeCount => habitType == 'free_count';
  bool get isCount => habitType != 'yes_no';

  Map<String, dynamic> toMap() => {
    'id': id,
    'name': name,
    'icon': icon,
    'reminder_time': reminderTime,
    'created_at': createdAt.toIso8601String(),
    'display_order': displayOrder,
    'color': color,
    'habit_type': habitType,
    'target_count': targetCount,
  };

  factory Habit.fromMap(Map<String, dynamic> m) => Habit(
    id: m['id'],
    name: m['name'],
    icon: m['icon'] ?? 'star',
    reminderTime: m['reminder_time'],
    createdAt: DateTime.parse(m['created_at']),
    displayOrder: m['display_order'] ?? 0,
    color: m['color'] as int? ?? _defaultHabitColor,
    habitType: m['habit_type'] ?? 'yes_no',
    targetCount: m['target_count'] ?? 0,
  );
}

// =============================================================================
// Provider
// =============================================================================

class HabitsProvider extends ChangeNotifier {
  List<Habit> _habits = [];
  final Map<int, Set<String>> _habitLogsByHabitId = {};
  final Map<String, int> _habitCounts = {};
  bool _loading = true;
  String? _error;
  final NotificationService _notificationService;
  final Set<int> _selectedHabits = {};
  String _searchQuery = '';

  List<Habit> get habits => _habits;
  List<Habit> get filteredHabits {
    if (_searchQuery.isEmpty) return _habits;
    final query = _searchQuery.toLowerCase();
    return _habits.where((h) => h.name.toLowerCase().contains(query)).toList();
  }

  bool get loading => _loading;
  String? get error => _error;
  Set<int> get selectedHabits => _selectedHabits;
  bool get isSelectionMode => _selectedHabits.isNotEmpty;
  String get searchQuery => _searchQuery;

  int get todayCompletedCount {
    final today = DateTime.now();
    return _habits.where((h) => isCompleted(h.id!, today)).length;
  }

  int get todayTotalCount => _habits.length;

  double get todayProgress =>
      _habits.isEmpty ? 0.0 : todayCompletedCount / todayTotalCount;

  HabitsProvider(this._notificationService) {
    Future.microtask(() => load());
  }

  void setSearchQuery(String query) {
    _searchQuery = query;
    notifyListeners();
  }

  String _dateKey(DateTime date) => DateFormat('yyyy-MM-dd').format(date);

  int getCount(int habitId, DateTime date) {
    return _habitCounts['${habitId}_${_dateKey(date)}'] ?? 0;
  }

  Future<void> load() async {
    _loading = true;
    _error = null;
    notifyListeners();
    try {
      final db = await AppDatabase.instance.database;
      final habitMaps = await db.query(
        'habits',
        orderBy: 'display_order ASC, created_at ASC',
      );
      _habits = habitMaps.map((m) => Habit.fromMap(m)).toList();
      final logMaps = await db.query('habit_logs');
      _habitLogsByHabitId.clear();
      _habitCounts.clear();
      for (final log in logMaps) {
        final hId = log['habit_id'] as int;
        final dateStr = log['date'] as String;
        final count = (log['count'] as int?) ?? 1;
        _habitLogsByHabitId.putIfAbsent(hId, () => {}).add(dateStr);
        final key = '${hId}_$dateStr';
        _habitCounts[key] = (_habitCounts[key] ?? 0) + count;
      }
    } catch (e) {
      _error = 'Failed to load habits';
    }
    _loading = false;
    notifyListeners();
  }

  bool isCompleted(int habitId, DateTime date) {
    final habit = _habits.where((h) => h.id == habitId).firstOrNull;
    if (habit == null) return false;
    final count = getCount(habitId, date);
    if (habit.isYesNo) return count > 0;
    if (habit.isCountWithTarget) return count >= habit.targetCount;
    return count > 0;
  }

  Future<void> incrementLog(int habitId, DateTime date) async {
    final dateStr = _dateKey(date);
    try {
      final db = await AppDatabase.instance.database;
      final existing = _habitLogsByHabitId[habitId]?.contains(dateStr) ?? false;
      if (existing) {
        final key = '${habitId}_$dateStr';
        final current = _habitCounts[key] ?? 0;
        _habitCounts[key] = current + 1;
        await db.rawUpdate(
          'UPDATE habit_logs SET count = ? WHERE habit_id = ? AND date = ?',
          [current + 1, habitId, dateStr],
        );
      } else {
        await db.insert('habit_logs', {
          'habit_id': habitId,
          'date': dateStr,
          'count': 1,
          'created_at': DateTime.now().toIso8601String(),
        });
        _habitLogsByHabitId.putIfAbsent(habitId, () => {}).add(dateStr);
        _habitCounts['${habitId}_$dateStr'] = 1;
      }
      notifyListeners();
    } catch (e) {
      debugLog('Failed to increment habit log: $e');
    }
  }

  Future<void> decrementLog(int habitId, DateTime date) async {
    final dateStr = _dateKey(date);
    try {
      final db = await AppDatabase.instance.database;
      final key = '${habitId}_$dateStr';
      final current = _habitCounts[key] ?? 0;
      if (current <= 1) {
        _habitCounts[key] = 0;
        _habitLogsByHabitId[habitId]?.remove(dateStr);
        await db.delete(
          'habit_logs',
          where: 'habit_id = ? AND date = ?',
          whereArgs: [habitId, dateStr],
        );
      } else {
        _habitCounts[key] = current - 1;
        await db.rawUpdate(
          'UPDATE habit_logs SET count = ? WHERE habit_id = ? AND date = ?',
          [current - 1, habitId, dateStr],
        );
      }
      notifyListeners();
    } catch (e) {
      debugLog('Failed to decrement habit log: $e');
    }
  }

  Future<void> toggleLog(
    int habitId,
    DateTime date, [
    BuildContext? context,
  ]) async {
    final habit = _habits.where((h) => h.id == habitId).firstOrNull;
    if (habit == null) return;
    if (habit.isYesNo) {
      final dateStr = _dateKey(date);
      final logs = _habitLogsByHabitId[habitId] ?? {};
      if (logs.contains(dateStr)) {
        await decrementLog(habitId, date);
      } else {
        await incrementLog(habitId, date);
      }
    } else {
      await incrementLog(habitId, date);
    }
  }

  Future<void> saveHabit(
    String name,
    String icon,
    int color,
    String? reminderTime, [
    BuildContext? context,
    String habitType = 'yes_no',
    int targetCount = 0,
  ]) async {
    try {
      final db = await AppDatabase.instance.database;
      final maxOrderResult = await db.rawQuery(
        'SELECT MAX(display_order) as max_order FROM habits',
      );
      final maxOrder =
          maxOrderResult.isNotEmpty
              ? (maxOrderResult.first['max_order'] as int? ?? 0)
              : 0;

      final habit = Habit(
        name: name,
        icon: icon,
        color: color,
        reminderTime: reminderTime,
        createdAt: DateTime.now(),
        displayOrder: maxOrder + 1,
        habitType: habitType,
        targetCount: targetCount,
      );
      final id = await db.insert('habits', habit.toMap()..remove('id'));
      final savedHabit = Habit(
        id: id,
        name: name,
        icon: icon,
        color: color,
        reminderTime: reminderTime,
        createdAt: habit.createdAt,
        displayOrder: maxOrder + 1,
        habitType: habitType,
        targetCount: targetCount,
      );
      if (reminderTime != null) await _scheduleHabitNotification(savedHabit);
      if (context != null && context.mounted) {
        showSuccessSnackBar(context, 'Habit created');
      }
    } catch (e) {
      debugLog('Failed to save habit: $e');
      if (context != null && context.mounted) {
        showErrorSnackBar(context, 'Failed to create habit');
      }
    }
    await load();
  }

  Future<void> deleteHabit(int id, [BuildContext? context]) async {
    try {
      final db = await AppDatabase.instance.database;
      await db.delete('habit_logs', where: 'habit_id = ?', whereArgs: [id]);
      await db.delete('habits', where: 'id = ?', whereArgs: [id]);
      await _notificationService.cancel(1000 + id);
      if (context != null && context.mounted) {
        showSuccessSnackBar(context, 'Habit deleted');
      }
    } catch (e) {
      debugLog('Failed to delete habit: $e');
      if (context != null && context.mounted) {
        showErrorSnackBar(context, 'Failed to delete habit');
      }
    }
    await load();
  }

  Future<void> updateReminder(
    int habitId,
    String? reminderTime, [
    BuildContext? context,
  ]) async {
    try {
      final db = await AppDatabase.instance.database;
      final current = _habits.where((h) => h.id == habitId).firstOrNull;
      if (current == null) return;
      final updated = Habit(
        id: current.id,
        name: current.name,
        icon: current.icon,
        color: current.color,
        reminderTime: reminderTime,
        createdAt: current.createdAt,
        displayOrder: current.displayOrder,
        habitType: current.habitType,
        targetCount: current.targetCount,
      );
      await db.update(
        'habits',
        updated.toMap(),
        where: 'id = ?',
        whereArgs: [habitId],
      );
      await _notificationService.cancel(1000 + habitId);
      if (reminderTime != null) await _scheduleHabitNotification(updated);
      if (context != null && context.mounted) {
        showSuccessSnackBar(context, 'Reminder updated');
      }
    } catch (e) {
      debugLog('Failed to update reminder: $e');
      if (context != null && context.mounted) {
        showErrorSnackBar(context, 'Failed to update reminder');
      }
    }
    await load();
  }

  Future<void> updateHabit(
    int habitId,
    String name,
    String icon,
    int color,
    String? reminderTime, [
    BuildContext? context,
    String habitType = 'yes_no',
    int targetCount = 0,
  ]) async {
    try {
      final db = await AppDatabase.instance.database;
      final current = _habits.where((h) => h.id == habitId).firstOrNull;
      if (current == null) return;
      final updated = Habit(
        id: current.id,
        name: name,
        icon: icon,
        color: color,
        reminderTime: reminderTime,
        createdAt: current.createdAt,
        displayOrder: current.displayOrder,
        habitType: habitType,
        targetCount: targetCount,
      );
      await db.update(
        'habits',
        updated.toMap(),
        where: 'id = ?',
        whereArgs: [habitId],
      );
      await _notificationService.cancel(1000 + habitId);
      if (reminderTime != null) await _scheduleHabitNotification(updated);
      if (context != null && context.mounted) {
        showSuccessSnackBar(context, 'Habit updated');
      }
    } catch (e) {
      debugLog('Failed to update habit: $e');
      if (context != null && context.mounted) {
        showErrorSnackBar(context, 'Failed to update habit');
      }
    }
    await load();
  }

  Future<void> reorderHabits(int oldIndex, int newIndex) async {
    if (oldIndex < newIndex) newIndex--;
    final habit = _habits.removeAt(oldIndex);
    _habits.insert(newIndex, habit);

    try {
      final db = await AppDatabase.instance.database;
      for (int i = 0; i < _habits.length; i++) {
        final h = _habits[i];
        if (h.displayOrder != i) {
          await db.update(
            'habits',
            {'display_order': i},
            where: 'id = ?',
            whereArgs: [h.id],
          );
        }
      }
    } catch (e) {
      debugLog('Failed to update habit order: $e');
    }

    notifyListeners();
  }

  void toggleHabitSelection(int habitId) {
    if (_selectedHabits.contains(habitId)) {
      _selectedHabits.remove(habitId);
    } else {
      _selectedHabits.add(habitId);
    }
    notifyListeners();
  }

  void clearSelection() {
    _selectedHabits.clear();
    notifyListeners();
  }

  void selectAll() {
    _selectedHabits.addAll(_habits.map((h) => h.id!).toSet());
    notifyListeners();
  }

  Future<void> markAllDone() async {
    final today = DateTime.now();
    for (final habit in _habits) {
      // A count habit with a target is only "done" once the target is met,
      // so a single increment left it unfinished.
      var guard = 0;
      while (!isCompleted(habit.id!, today) && guard++ < 1000) {
        await incrementLog(habit.id!, today);
      }
    }
  }

  Future<void> deleteMultiple(Set<int> ids, [BuildContext? context]) async {
    try {
      final db = await AppDatabase.instance.database;
      for (final id in ids) {
        await db.delete('habit_logs', where: 'habit_id = ?', whereArgs: [id]);
        await db.delete('habits', where: 'id = ?', whereArgs: [id]);
        await _notificationService.cancel(1000 + id);
      }
      _selectedHabits.clear();
      if (context != null && context.mounted) {
        showSuccessSnackBar(context, '${ids.length} habits deleted');
      }
    } catch (e) {
      debugLog('Failed to delete habits: $e');
      if (context != null && context.mounted) {
        showErrorSnackBar(context, 'Failed to delete habits');
      }
      return;
    }
    await load();
  }

  Future<void> _scheduleHabitNotification(Habit habit) async {
    if (habit.id == null || habit.reminderTime == null) return;
    final prefs = await SharedPreferences.getInstance();
    if (!(prefs.getBool('notifications_enabled') ?? true) ||
        !(prefs.getBool('habit_reminders_enabled') ?? true)) {
      return;
    }
    final parts = habit.reminderTime!.split(':');
    if (parts.length != 2) return;
    final hour = int.tryParse(parts[0]);
    final minute = int.tryParse(parts[1]);
    if (hour == null || minute == null || hour > 23 || minute > 59) return;
    try {
      await _notificationService.zonedSchedule(
        1000 + habit.id!,
        'Habit Reminder: ${habit.name}',
        'Time to complete your habit! Tap to log it.',
        _nextInstanceOfTime(hour, minute),
        NotificationService.habitDetails,
        androidScheduleMode: AndroidScheduleMode.exactAllowWhileIdle,
        matchDateTimeComponents: DateTimeComponents.time,
        uiLocalNotificationDateInterpretation:
            UILocalNotificationDateInterpretation.absoluteTime,
      );
    } catch (e) {
      debugLog('Failed to schedule habit reminder: $e');
    }
  }

  tz.TZDateTime _nextInstanceOfTime(int hour, int minute) {
    final now = tz.TZDateTime.now(tz.local);
    var scheduledDate = tz.TZDateTime(
      tz.local,
      now.year,
      now.month,
      now.day,
      hour,
      minute,
    );
    if (scheduledDate.isBefore(now)) {
      scheduledDate = scheduledDate.add(const Duration(days: 1));
    }
    return scheduledDate;
  }

  Map<String, int> getStreaks(int habitId) {
    final habit = _habits.where((h) => h.id == habitId).firstOrNull;
    if (habit == null) return {'current': 0, 'max': 0};
    final dates = _habitLogsByHabitId[habitId] ?? {};
    if (dates.isEmpty) return {'current': 0, 'max': 0};
    // UTC midnights: local midnights are 23 or 25 hours apart across a
    // daylight-saving change, which broke "consecutive day" checks.
    final sorted =
        dates.map((d) => DateTime.parse('${d}T00:00:00Z')).toList()..sort();
    final now = DateTime.now();
    final today = DateTime.utc(now.year, now.month, now.day);
    final yesterday = today.subtract(const Duration(days: 1));

    bool dayCounted(DateTime date) {
      final count = getCount(
        habitId,
        DateTime(date.year, date.month, date.day),
      );
      if (habit.isYesNo) return count > 0;
      if (habit.isCountWithTarget) return count >= habit.targetCount;
      return count > 0;
    }

    // Build list of only days that actually count toward streak (target met)
    final countedDates = sorted.where((d) => dayCounted(d)).toList();
    if (countedDates.isEmpty) return {'current': 0, 'max': 0};

    int maxStreak = 1;
    int temp = 1;
    for (int i = 1; i < countedDates.length; i++) {
      if (countedDates[i].difference(countedDates[i - 1]).inDays == 1) {
        temp++;
      } else {
        if (temp > maxStreak) maxStreak = temp;
        temp = 1;
      }
    }
    if (temp > maxStreak) maxStreak = temp;

    final last = countedDates.last;
    int currentStreak = 0;
    if (last == today || last == yesterday) {
      currentStreak = 1;
      for (int i = countedDates.length - 2; i >= 0; i--) {
        if (countedDates[i + 1].difference(countedDates[i]).inDays == 1) {
          currentStreak++;
        } else {
          break;
        }
      }
    }
    return {'current': currentStreak, 'max': maxStreak};
  }

  int completionsInMonth(int habitId, DateTime month) {
    final habit = _habits.where((h) => h.id == habitId).firstOrNull;
    if (habit == null) return 0;
    final totalDays = DateTime(month.year, month.month + 1, 0).day;
    int count = 0;
    for (int d = 1; d <= totalDays; d++) {
      final date = DateTime(month.year, month.month, d);
      if (isCompleted(habitId, date)) count++;
    }
    return count;
  }

  int completionsInWeek(int habitId, DateTime weekStart) {
    int count = 0;
    final weekEnd = weekStart.add(const Duration(days: 7));
    for (int i = 0; i < 7; i++) {
      final date = weekStart.add(Duration(days: i));
      if (date.isBefore(weekEnd) && isCompleted(habitId, date)) count++;
    }
    return count;
  }
}

// =============================================================================
// Main Screen
// =============================================================================

class HabitsScreen extends StatefulWidget {
  const HabitsScreen({super.key});

  @override
  State<HabitsScreen> createState() => _HabitsScreenState();
}

class _HabitsScreenState extends State<HabitsScreen> {
  Habit? _selectedHabit;
  DateTime _currentLogMonth = DateTime(
    DateTime.now().year,
    DateTime.now().month,
  );
  DateTime _currentWeekStart = _getWeekStart(DateTime.now());
  bool _showSearch = false;
  bool _isDetailView = false;
  final _searchController = TextEditingController();

  static DateTime _getWeekStart(DateTime date) {
    final monday = date.subtract(Duration(days: date.weekday - 1));
    return DateTime(monday.year, monday.month, monday.day);
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final hasHabits = context.select<HabitsProvider, bool>(
      (p) => p.habits.isNotEmpty,
    );
    return Scaffold(
      appBar: AppBar(
        centerTitle: true,
        title:
            _showSearch
                ? TextField(
                  controller: _searchController,
                  autofocus: true,
                  decoration: const InputDecoration(
                    hintText: 'Search habits...',
                    border: InputBorder.none,
                    enabledBorder: InputBorder.none,
                    focusedBorder: InputBorder.none,
                    filled: false,
                  ),
                  onChanged:
                      (v) => context.read<HabitsProvider>().setSearchQuery(v),
                )
                : const Text('Habit Tracker'),
        actions: [
          // Mark-all and search do nothing until there is a habit to act on.
          if (!_showSearch && hasHabits)
            IconButton(
              icon: const Icon(Icons.done_all_rounded),
              tooltip: 'Mark all done',
              onPressed: () async {
                final provider = context.read<HabitsProvider>();
                final remaining =
                    provider.todayTotalCount - provider.todayCompletedCount;
                if (remaining == 0) {
                  showSuccessSnackBar(
                    context,
                    'All habits already completed today!',
                  );
                  return;
                }
                final confirmed = await showDialog<bool>(
                  context: context,
                  builder:
                      (ctx) => AlertDialog(
                        title: const Text('Mark All Done'),
                        content: Text(
                          remaining == 1
                              ? 'Mark the remaining habit as completed for today?'
                              : 'Mark all $remaining remaining habits as completed for today?',
                        ),
                        actions: [
                          TextButton(
                            onPressed: () => Navigator.pop(ctx, false),
                            child: const Text('Cancel'),
                          ),
                          TextButton(
                            onPressed: () => Navigator.pop(ctx, true),
                            child: const Text('Mark Done'),
                          ),
                        ],
                      ),
                );
                if (confirmed == true) {
                  HapticFeedback.mediumImpact();
                  await provider.markAllDone();
                }
              },
            ),
          if (_showSearch || hasHabits)
            IconButton(
              icon: Icon(
                _showSearch ? Icons.close_rounded : Icons.search_rounded,
              ),
              tooltip: _showSearch ? 'Close search' : 'Search habits',
              onPressed: () {
                setState(() {
                  _showSearch = !_showSearch;
                  if (!_showSearch) {
                    _searchController.clear();
                    context.read<HabitsProvider>().setSearchQuery('');
                  }
                });
              },
            ),
          if (!_showSearch)
            IconButton(
              icon: const Icon(Icons.add_circle_outline_rounded),
              tooltip: 'Add habit',
              onPressed: () => _showAddHabitDialog(context),
            ),
        ],
      ),
      body: Consumer<HabitsProvider>(
        builder: (context, provider, _) {
          if (provider.loading) {
            return const Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  CircularProgressIndicator(),
                  SizedBox(height: 16),
                  Text('Loading habits...'),
                ],
              ),
            );
          }
          if (provider.error != null) {
            return Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    Icons.error_outline,
                    size: 48,
                    color: theme.colorScheme.error,
                  ),
                  const SizedBox(height: 12),
                  Text(
                    provider.error!,
                    style: TextStyle(color: theme.colorScheme.error),
                  ),
                  const SizedBox(height: 16),
                  FilledButton.tonalIcon(
                    onPressed: () => context.read<HabitsProvider>().load(),
                    icon: const Icon(Icons.refresh, size: 18),
                    label: const Text('Retry'),
                  ),
                ],
              ),
            );
          }
          if (provider.habits.isEmpty) {
            return _buildEmptyState(context, theme, provider);
          }

          final displayHabits = provider.filteredHabits;

          if (displayHabits.isEmpty) {
            return Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(
                    Icons.search_off_rounded,
                    size: 64,
                    color: theme.colorScheme.onSurfaceVariant,
                  ),
                  const SizedBox(height: 16),
                  Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 32),
                        child: Text(
                          'No habits match "${provider.searchQuery}"',
                          textAlign: TextAlign.center,
                          maxLines: 3,
                          overflow: TextOverflow.ellipsis,
                          style: theme.textTheme.bodyLarge?.copyWith(
                            color: theme.colorScheme.onSurfaceVariant,
                          ),
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'Try a different search term',
                        style: theme.textTheme.bodySmall?.copyWith(
                          color: theme.colorScheme.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            );
          }

          // Derive selected habit without mutating state during build
          final effectiveSelectedHabit = () {
            if (_selectedHabit != null &&
                displayHabits.any((h) => h.id == _selectedHabit!.id)) {
              return _selectedHabit!;
            }
            if (displayHabits.isNotEmpty) return displayHabits.first;
            return null;
          }();
          // Schedule state sync after frame if selection drifted
          if (effectiveSelectedHabit != null &&
              effectiveSelectedHabit.id != _selectedHabit?.id) {
            WidgetsBinding.instance.addPostFrameCallback((_) {
              if (mounted) {
                setState(() => _selectedHabit = effectiveSelectedHabit);
              }
            });
          }
          final resolvedSelected = effectiveSelectedHabit;

          return SingleChildScrollView(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Selection mode bar
                if (provider.isSelectionMode)
                  Container(
                    color: theme.colorScheme.primaryContainer,
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 4,
                    ),
                    child: Row(
                      children: [
                        Text(
                          '${provider.selectedHabits.length} selected',
                          style: theme.textTheme.titleSmall,
                        ),
                        const Spacer(),
                        TextButton(
                          style: TextButton.styleFrom(
                            padding: const EdgeInsets.symmetric(horizontal: 6),
                          ),
                          onPressed: provider.selectAll,
                          child: const Text(
                            'All',
                            style: TextStyle(fontSize: 12),
                          ),
                        ),
                        TextButton(
                          style: TextButton.styleFrom(
                            padding: const EdgeInsets.symmetric(horizontal: 6),
                          ),
                          onPressed: provider.clearSelection,
                          child: const Text(
                            'Clear',
                            style: TextStyle(fontSize: 12),
                          ),
                        ),
                        TextButton(
                          style: TextButton.styleFrom(
                            padding: const EdgeInsets.symmetric(horizontal: 6),
                            foregroundColor: theme.colorScheme.error,
                          ),
                          onPressed: () async {
                            final count = provider.selectedHabits.length;
                            final confirmed = await showDialog<bool>(
                              context: context,
                              builder:
                                  (ctx) => AlertDialog(
                                    title: const Text('Delete Habits'),
                                    content: Text(
                                      'Permanently delete $count selected habit${count > 1 ? 's' : ''}? This action cannot be undone.',
                                    ),
                                    actions: [
                                      TextButton(
                                        onPressed:
                                            () => Navigator.pop(ctx, false),
                                        child: const Text('Cancel'),
                                      ),
                                      TextButton(
                                        onPressed:
                                            () => Navigator.pop(ctx, true),
                                        child: Text(
                                          'Delete',
                                          style: TextStyle(
                                            color:
                                                Theme.of(ctx).colorScheme.error,
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                            );
                            if (confirmed == true) {
                              provider.deleteMultiple(provider.selectedHabits);
                            }
                          },
                          child: const Text(
                            'Delete',
                            style: TextStyle(fontSize: 12),
                          ),
                        ),
                      ],
                    ),
                  ),

                // Today's progress card
                _TodayProgressCard(provider: provider, theme: theme),

                // View Mode Switcher
                Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 8,
                  ),
                  // Wrap, not Row + FittedBox: scaling the toggle down to
                  // fit shrank its tap target below the 48dp minimum. It now
                  // keeps full size and drops to its own line when tight.
                  // Full width, or spaceBetween has no room to push the
                  // toggle to the right edge.
                  child: SizedBox(
                    width: double.infinity,
                    child: Wrap(
                      alignment: WrapAlignment.spaceBetween,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        Text(
                          _isDetailView
                              ? 'Habit Analytics'
                              : "Today's Checklist",
                          style: theme.textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        Container(
                          height: 48,
                          decoration: BoxDecoration(
                            color: theme.colorScheme.surfaceContainerHighest
                                .withValues(alpha: 0.5),
                            borderRadius: BorderRadius.circular(18),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            // Stretch so each segment fills the 48dp bar;
                            // centred, their tap targets were only 41dp tall.
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: [
                              Semantics(
                                button: true,
                                selected: !_isDetailView,
                                child: GestureDetector(
                                  behavior: HitTestBehavior.opaque,
                                  onTap: () {
                                    HapticFeedback.selectionClick();
                                    setState(() => _isDetailView = false);
                                  },
                                  child: AnimatedContainer(
                                    duration: const Duration(milliseconds: 200),
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 14,
                                      vertical: 12,
                                    ),
                                    decoration: BoxDecoration(
                                      color:
                                          !_isDetailView
                                              ? theme.colorScheme.primary
                                              : Colors.transparent,
                                      borderRadius: BorderRadius.circular(18),
                                    ),
                                    child: Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Icon(
                                          Icons.checklist_rounded,
                                          size: 16,
                                          color:
                                              !_isDetailView
                                                  ? theme.colorScheme.onPrimary
                                                  : theme
                                                      .colorScheme
                                                      .onSurfaceVariant,
                                        ),
                                        const SizedBox(width: 4),
                                        Text(
                                          'Today',
                                          style: TextStyle(
                                            fontSize: 12,
                                            fontWeight: FontWeight.bold,
                                            color:
                                                !_isDetailView
                                                    ? theme
                                                        .colorScheme
                                                        .onPrimary
                                                    : theme
                                                        .colorScheme
                                                        .onSurfaceVariant,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                ),
                              ),
                              Semantics(
                                button: true,
                                selected: _isDetailView,
                                child: GestureDetector(
                                  behavior: HitTestBehavior.opaque,
                                  onTap: () {
                                    HapticFeedback.selectionClick();
                                    setState(() => _isDetailView = true);
                                  },
                                  child: AnimatedContainer(
                                    duration: const Duration(milliseconds: 200),
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 14,
                                      vertical: 12,
                                    ),
                                    decoration: BoxDecoration(
                                      color:
                                          _isDetailView
                                              ? theme.colorScheme.primary
                                              : Colors.transparent,
                                      borderRadius: BorderRadius.circular(18),
                                    ),
                                    child: Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Icon(
                                          Icons.insights_rounded,
                                          size: 16,
                                          color:
                                              _isDetailView
                                                  ? theme.colorScheme.onPrimary
                                                  : theme
                                                      .colorScheme
                                                      .onSurfaceVariant,
                                        ),
                                        const SizedBox(width: 4),
                                        Text(
                                          'Details',
                                          style: TextStyle(
                                            fontSize: 12,
                                            fontWeight: FontWeight.bold,
                                            color:
                                                _isDetailView
                                                    ? theme
                                                        .colorScheme
                                                        .onPrimary
                                                    : theme
                                                        .colorScheme
                                                        .onSurfaceVariant,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),

                if (!_isDetailView)
                  _buildTodayChecklist(context, provider, theme, displayHabits)
                else ...[
                  // Habit cards horizontal scroll
                  SizedBox(
                    height: 96,
                    child: ReorderableListView.builder(
                      scrollDirection: Axis.horizontal,
                      buildDefaultDragHandles: false,
                      padding: const EdgeInsets.symmetric(
                        horizontal: 16,
                        vertical: 8,
                      ),
                      itemCount: displayHabits.length,
                      onReorderItem: (Object oldItem, int newIndex) {
                        final int oldIndex = displayHabits.indexOf(
                          oldItem as Habit,
                        );
                        provider.reorderHabits(oldIndex, newIndex);
                      },
                      itemBuilder: (context, index) {
                        final h = displayHabits[index];
                        final isSel = h.id == resolvedSelected?.id;
                        final streaks = provider.getStreaks(h.id!);
                        final currentStreak = streaks['current'] ?? 0;
                        final completedToday = provider.isCompleted(
                          h.id!,
                          DateTime.now(),
                        );

                        return GestureDetector(
                          key: ValueKey(h.id),
                          onTap:
                              provider.isSelectionMode
                                  ? () {
                                    HapticFeedback.selectionClick();
                                    provider.toggleHabitSelection(h.id!);
                                  }
                                  : () {
                                    HapticFeedback.selectionClick();
                                    setState(() => _selectedHabit = h);
                                  },
                          onLongPress: () {
                            HapticFeedback.mediumImpact();
                            provider.toggleHabitSelection(h.id!);
                          },
                          child: Padding(
                            padding: EdgeInsets.only(
                              top: provider.isSelectionMode ? 14 : 0,
                            ),
                            child: Container(
                              width: 90,
                              margin: const EdgeInsets.only(right: 8),
                              decoration: BoxDecoration(
                                color:
                                    isSel ||
                                            provider.selectedHabits.contains(
                                              h.id,
                                            )
                                        ? theme.colorScheme.primaryContainer
                                        : theme
                                            .colorScheme
                                            .surfaceContainerHighest
                                            .withValues(alpha: 0.5),
                                borderRadius: BorderRadius.circular(16),
                                border: Border.all(
                                  color:
                                      isSel ||
                                              provider.selectedHabits.contains(
                                                h.id,
                                              )
                                          ? h.color == _defaultHabitColor
                                              ? theme.colorScheme.primary
                                              : Color(h.color)
                                          : Colors.transparent,
                                  width: 2,
                                ),
                              ),
                              child: Stack(
                                alignment: Alignment.center,
                                children: [
                                  Center(
                                    child: Column(
                                      mainAxisAlignment:
                                          MainAxisAlignment.center,
                                      children: [
                                        const SizedBox(height: 4),
                                        Stack(
                                          clipBehavior: Clip.none,
                                          children: [
                                            Icon(
                                              _getIconData(h.icon),
                                              size: 24,
                                              color:
                                                  isSel ||
                                                          provider
                                                              .selectedHabits
                                                              .contains(h.id)
                                                      ? (h.color ==
                                                              _defaultHabitColor
                                                          ? theme
                                                              .colorScheme
                                                              .primary
                                                          : Color(h.color))
                                                      : theme
                                                          .colorScheme
                                                          .onSurfaceVariant,
                                            ),
                                            if (completedToday)
                                              Positioned(
                                                right: -8,
                                                top: -6,
                                                child: Container(
                                                  padding: const EdgeInsets.all(
                                                    2,
                                                  ),
                                                  decoration: BoxDecoration(
                                                    color:
                                                        theme
                                                            .colorScheme
                                                            .primary,
                                                    shape: BoxShape.circle,
                                                  ),
                                                  child: const Icon(
                                                    Icons.check_rounded,
                                                    size: 10,
                                                    color: Colors.white,
                                                  ),
                                                ),
                                              ),
                                          ],
                                        ),
                                        const SizedBox(height: 6),
                                        Padding(
                                          padding: const EdgeInsets.symmetric(
                                            horizontal: 4,
                                          ),
                                          child: Text(
                                            h.name,
                                            style: theme.textTheme.labelSmall
                                                ?.copyWith(
                                                  fontWeight:
                                                      isSel ||
                                                              provider
                                                                  .selectedHabits
                                                                  .contains(
                                                                    h.id,
                                                                  )
                                                          ? FontWeight.bold
                                                          : FontWeight.normal,
                                                  color:
                                                      isSel ||
                                                              provider
                                                                  .selectedHabits
                                                                  .contains(
                                                                    h.id,
                                                                  )
                                                          ? theme
                                                              .colorScheme
                                                              .onPrimaryContainer
                                                          : theme
                                                              .colorScheme
                                                              .onSurfaceVariant,
                                                ),
                                            overflow: TextOverflow.ellipsis,
                                            textAlign: TextAlign.center,
                                            maxLines: 2,
                                          ),
                                        ),
                                        if (currentStreak > 0) ...[
                                          const SizedBox(height: 2),
                                          Row(
                                            mainAxisAlignment:
                                                MainAxisAlignment.center,
                                            children: [
                                              Icon(
                                                Icons.local_fire_department,
                                                color:
                                                    theme.brightness ==
                                                            Brightness.dark
                                                        ? Colors
                                                            .deepOrange
                                                            .shade300
                                                        : Colors
                                                            .deepOrange
                                                            .shade700,
                                                size: 12,
                                              ),
                                              Text(
                                                '$currentStreak',
                                                style: TextStyle(
                                                  fontSize: 11,
                                                  fontWeight: FontWeight.bold,
                                                  color:
                                                      theme.brightness ==
                                                              Brightness.dark
                                                          ? Colors
                                                              .deepOrange
                                                              .shade300
                                                          : Colors
                                                              .deepOrange
                                                              .shade700,
                                                ),
                                              ),
                                            ],
                                          ),
                                        ],
                                        const SizedBox(height: 4),
                                      ],
                                    ),
                                  ),
                                  if (provider.isSelectionMode)
                                    Positioned(
                                      top: 0,
                                      right: 0,
                                      child: Semantics(
                                        label:
                                            provider.selectedHabits.contains(
                                                  h.id,
                                                )
                                                ? 'Selected'
                                                : 'Not selected',
                                        button: true,
                                        child: GestureDetector(
                                          behavior: HitTestBehavior.opaque,
                                          onTap:
                                              () => provider
                                                  .toggleHabitSelection(h.id!),
                                          child: SizedBox(
                                            width: 36,
                                            height: 36,
                                            child: Center(
                                              child: Container(
                                                width: 24,
                                                height: 24,
                                                decoration: BoxDecoration(
                                                  color:
                                                      provider.selectedHabits
                                                              .contains(h.id)
                                                          ? theme
                                                              .colorScheme
                                                              .primary
                                                          : theme
                                                              .colorScheme
                                                              .surfaceContainer,
                                                  shape: BoxShape.circle,
                                                  border: Border.all(
                                                    color:
                                                        provider.selectedHabits
                                                                .contains(h.id)
                                                            ? theme
                                                                .colorScheme
                                                                .primary
                                                            : theme
                                                                .colorScheme
                                                                .outline,
                                                    width: 2,
                                                  ),
                                                ),
                                                child:
                                                    provider.selectedHabits
                                                            .contains(h.id)
                                                        ? const Icon(
                                                          Icons.check_rounded,
                                                          size: 16,
                                                          color: Colors.white,
                                                        )
                                                        : null,
                                              ),
                                            ),
                                          ),
                                        ),
                                      ),
                                    ),
                                  Positioned(
                                    // Top-left: at bottom-right it sat on
                                    // top of the streak count.
                                    left: 0,
                                    top: 0,
                                    child: ReorderableDragStartListener(
                                      index: index,
                                      child: SizedBox(
                                        width: 36,
                                        height: 36,
                                        child: Icon(
                                          Icons.drag_indicator_rounded,
                                          size: 16,
                                          color: theme
                                              .colorScheme
                                              .onSurfaceVariant
                                              .withValues(alpha: 0.45),
                                        ),
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        );
                      },
                    ),
                  ),

                  if (!provider.isSelectionMode && displayHabits.isNotEmpty)
                    Padding(
                      padding: const EdgeInsets.symmetric(vertical: 4),
                      child: Center(
                        child: Text(
                          'Long press to select habits',
                          style: theme.textTheme.bodySmall?.copyWith(
                            color: theme.colorScheme.onSurfaceVariant
                                .withValues(alpha: 0.5),
                            fontSize: 11,
                          ),
                        ),
                      ),
                    ),

                  const Divider(height: 1),

                  if (resolvedSelected != null) ...[
                    // Selected habit header
                    Padding(
                      padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
                      child: Row(
                        children: [
                          Container(
                            width: 40,
                            height: 40,
                            decoration: BoxDecoration(
                              color: Color(
                                resolvedSelected.color,
                              ).withValues(alpha: 0.15),
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: Icon(
                              _getIconData(resolvedSelected.icon),
                              color: Color(resolvedSelected.color),
                              size: 22,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  resolvedSelected.name,
                                  style: theme.textTheme.titleMedium,
                                ),
                                Text(
                                  resolvedSelected.reminderTime == null
                                      ? 'No reminder set'
                                      : 'Daily reminder at ${_formatHabitTime(context, resolvedSelected.reminderTime!)}',
                                  style: theme.textTheme.bodySmall?.copyWith(
                                    color: theme.colorScheme.onSurfaceVariant,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          Row(
                            children: [
                              IconButton(
                                icon: const Icon(Icons.edit_rounded, size: 20),
                                tooltip: 'Edit habit',
                                onPressed:
                                    () => _showEditHabitDialog(
                                      context,
                                      resolvedSelected,
                                      provider,
                                    ),
                              ),
                              IconButton(
                                icon: const Icon(Icons.alarm_rounded, size: 20),
                                tooltip: 'Set reminder',
                                onPressed:
                                    () => _pickReminderTime(
                                      context,
                                      resolvedSelected,
                                      provider,
                                    ),
                              ),
                              IconButton(
                                icon: const Icon(
                                  Icons.delete_outline_rounded,
                                  size: 20,
                                ),
                                tooltip: 'Delete habit',
                                onPressed:
                                    () => _confirmDeleteHabit(
                                      context,
                                      resolvedSelected,
                                      provider,
                                    ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 8),

                    // Weekly checklist with week navigation
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      child: Row(
                        children: [
                          IconButton(
                            icon: const Icon(
                              Icons.chevron_left_rounded,
                              size: 20,
                            ),
                            tooltip: 'Previous week',
                            onPressed: () {
                              setState(
                                () =>
                                    _currentWeekStart = _currentWeekStart
                                        .subtract(const Duration(days: 7)),
                              );
                            },
                          ),
                          Text(
                            'Week of ${DateFormat('MMM d').format(_currentWeekStart)}',
                            style: theme.textTheme.bodySmall?.copyWith(
                              color: theme.colorScheme.onSurfaceVariant,
                            ),
                          ),
                          IconButton(
                            icon: const Icon(
                              Icons.chevron_right_rounded,
                              size: 20,
                            ),
                            tooltip: 'Next week',
                            onPressed: () {
                              setState(
                                () =>
                                    _currentWeekStart = _currentWeekStart.add(
                                      const Duration(days: 7),
                                    ),
                              );
                            },
                          ),
                          const Spacer(),
                          if (_currentWeekStart !=
                              _getWeekStart(DateTime.now()))
                            Tooltip(
                              message: 'Go to current week',
                              child: FilledButton.tonalIcon(
                                icon: const Icon(Icons.today_rounded, size: 16),
                                label: const Text(
                                  'Today',
                                  style: TextStyle(fontSize: 12),
                                ),
                                onPressed: () {
                                  setState(
                                    () =>
                                        _currentWeekStart = _getWeekStart(
                                          DateTime.now(),
                                        ),
                                  );
                                },
                              ),
                            ),
                        ],
                      ),
                    ),
                    _WeeklyChecklist(
                      habit: resolvedSelected,
                      provider: provider,
                      weekStart: _currentWeekStart,
                    ),
                    const SizedBox(height: 16),

                    // Monthly section header
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Monthly Overview',
                            style: theme.textTheme.titleMedium,
                          ),
                          Text(
                            resolvedSelected.isYesNo
                                ? 'Tap a day to mark it done or undo it'
                                : 'Tap a day to add one, long-press to remove one',
                            style: theme.textTheme.bodySmall?.copyWith(
                              color: theme.colorScheme.onSurfaceVariant,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 8),

                    _MonthlyLogCalendar(
                      habit: resolvedSelected,
                      provider: provider,
                      currentMonth: _currentLogMonth,
                      onMonthChanged: (newMonth) {
                        setState(() => _currentLogMonth = newMonth);
                      },
                    ),
                    const SizedBox(height: 24),
                  ],
                ],
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _buildTodayChecklist(
    BuildContext context,
    HabitsProvider provider,
    ThemeData theme,
    List<Habit> displayHabits,
  ) {
    final today = DateTime.now();

    return ListView.separated(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
      itemCount: displayHabits.length,
      separatorBuilder: (_, __) => const SizedBox(height: 8),
      itemBuilder: (context, index) {
        final habit = displayHabits[index];
        final isDone = provider.isCompleted(habit.id!, today);
        final count = provider.getCount(habit.id!, today);
        final streaks = provider.getStreaks(habit.id!);
        final currentStreak = streaks['current'] ?? 0;
        final habitColor = Color(habit.color);

        return Card(
          elevation: 0,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
            side: BorderSide(
              color:
                  isDone
                      ? habitColor.withValues(alpha: 0.45)
                      : theme.colorScheme.outlineVariant.withValues(alpha: 0.4),
              width: isDone ? 1.5 : 1,
            ),
          ),
          color:
              isDone
                  ? habitColor.withValues(
                    alpha: theme.brightness == Brightness.dark ? 0.15 : 0.08,
                  )
                  : theme.colorScheme.surface,
          child: InkWell(
            borderRadius: BorderRadius.circular(16),
            onTap: () {
              HapticFeedback.selectionClick();
              setState(() {
                _selectedHabit = habit;
                _isDetailView = true;
              });
            },
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
              child: Row(
                children: [
                  Container(
                    width: 42,
                    height: 42,
                    decoration: BoxDecoration(
                      color: habitColor.withValues(alpha: 0.18),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Icon(
                      _getIconData(habit.icon),
                      color: habitColor,
                      size: 22,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          habit.name,
                          style: theme.textTheme.titleSmall?.copyWith(
                            fontWeight: FontWeight.w700,
                            decoration:
                                isDone ? TextDecoration.lineThrough : null,
                            color:
                                isDone
                                    ? theme.colorScheme.onSurface.withValues(
                                      alpha: 0.7,
                                    )
                                    : theme.colorScheme.onSurface,
                          ),
                        ),
                        const SizedBox(height: 4),
                        // Wrap, not Row: a long streak ("365 days") plus the
                        // status line will not fit a narrow tile on one line.
                        Wrap(
                          spacing: 8,
                          runSpacing: 2,
                          crossAxisAlignment: WrapCrossAlignment.center,
                          children: [
                            if (currentStreak > 0)
                              FittedBox(
                                fit: BoxFit.scaleDown,
                                child: Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Icon(
                                      Icons.local_fire_department_rounded,
                                      color:
                                          theme.brightness == Brightness.dark
                                              ? Colors.deepOrange.shade300
                                              : Colors.deepOrange.shade700,
                                      size: 14,
                                    ),
                                    const SizedBox(width: 2),
                                    Text(
                                      '$currentStreak day${currentStreak > 1 ? 's' : ''}',
                                      style: TextStyle(
                                        fontSize: 11,
                                        fontWeight: FontWeight.bold,
                                        color:
                                            theme.brightness == Brightness.dark
                                                ? Colors.deepOrange.shade300
                                                : Colors.deepOrange.shade700,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            if (habit.isCount)
                              Text(
                                habit.targetCount > 0
                                    ? '$count / ${habit.targetCount} today'
                                    : '$count today',
                                style: theme.textTheme.bodySmall?.copyWith(
                                  color:
                                      isDone
                                          ? habitColor
                                          : theme.colorScheme.onSurfaceVariant,
                                  fontWeight:
                                      isDone
                                          ? FontWeight.bold
                                          : FontWeight.normal,
                                ),
                              )
                            else
                              Text(
                                // The row opens the habit's details; only the
                                // circle completes it, so don't say "tap".
                                isDone ? 'Completed today' : 'Not done yet',
                                style: theme.textTheme.bodySmall?.copyWith(
                                  color:
                                      isDone
                                          ? habitColor
                                          : theme.colorScheme.onSurfaceVariant,
                                ),
                              ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  if (habit.isCount) ...[
                    IconButton.filledTonal(
                      iconSize: 20,
                      tooltip: 'Decrease ${habit.name} count',
                      onPressed:
                          count > 0
                              ? () {
                                HapticFeedback.selectionClick();
                                provider.decrementLog(habit.id!, today);
                              }
                              : null,
                      icon: const Icon(Icons.remove_rounded),
                    ),
                    const SizedBox(width: 8),
                    IconButton.filled(
                      iconSize: 20,
                      tooltip: 'Increase ${habit.name} count',
                      style: IconButton.styleFrom(
                        backgroundColor: habitColor,
                        foregroundColor:
                            habitColor.computeLuminance() > 0.6
                                ? Colors.black87
                                : Colors.white,
                      ),
                      onPressed: () {
                        HapticFeedback.mediumImpact();
                        provider.incrementLog(habit.id!, today);
                      },
                      icon: const Icon(Icons.add_rounded),
                    ),
                  ] else ...[
                    Semantics(
                      label: isDone ? 'Mark not done' : 'Mark done',
                      button: true,
                      child: GestureDetector(
                        behavior: HitTestBehavior.opaque,
                        onTap: () {
                          HapticFeedback.mediumImpact();
                          provider.toggleLog(habit.id!, today, context);
                        },
                        child: SizedBox(
                          width: 48,
                          height: 48,
                          child: Center(
                            child: AnimatedContainer(
                              duration: const Duration(milliseconds: 200),
                              width: 36,
                              height: 36,
                              decoration: BoxDecoration(
                                color: isDone ? habitColor : Colors.transparent,
                                shape: BoxShape.circle,
                                border: Border.all(
                                  color:
                                      isDone
                                          ? habitColor
                                          : theme.colorScheme.outlineVariant,
                                  width: 2,
                                ),
                              ),
                              child:
                                  isDone
                                      ? Icon(
                                        Icons.check_rounded,
                                        color:
                                            habitColor.computeLuminance() > 0.6
                                                ? Colors.black87
                                                : Colors.white,
                                        size: 20,
                                      )
                                      : null,
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _buildEmptyState(
    BuildContext context,
    ThemeData theme,
    HabitsProvider provider,
  ) {
    final suggestions = [
      {'name': 'Read', 'icon': 'book', 'color': 0xFF1E88E5},
      {'name': 'Meditate', 'icon': 'self_improvement', 'color': 0xFF7CB342},
      {'name': 'Walk', 'icon': 'directions_run', 'color': 0xFF43A047},
      {'name': 'Drink Water', 'icon': 'water_drop', 'color': 0xFF0097A7},
    ];

    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              width: 100,
              height: 100,
              decoration: BoxDecoration(
                color: theme.colorScheme.primaryContainer.withValues(
                  alpha: 0.5,
                ),
                shape: BoxShape.circle,
              ),
              child: Icon(
                Icons.checklist_rtl_rounded,
                size: 50,
                color: theme.colorScheme.primary.withValues(alpha: 0.6),
              ),
            ),
            const SizedBox(height: 20),
            Text(
              'No habits created yet',
              textAlign: TextAlign.center,
              style: theme.textTheme.titleLarge?.copyWith(
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              'Start building better habits today',
              style: theme.textTheme.bodyMedium?.copyWith(
                color: theme.colorScheme.onSurfaceVariant,
              ),
            ),
            const SizedBox(height: 24),
            FilledButton.icon(
              onPressed: () => _showAddHabitDialog(context),
              icon: const Icon(Icons.add),
              label: const Text('Create Custom Habit'),
              style: FilledButton.styleFrom(
                padding: const EdgeInsets.symmetric(
                  horizontal: 24,
                  vertical: 14,
                ),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(16),
                ),
              ),
            ),
            const SizedBox(height: 32),
            Text(
              'Quick suggestions',
              style: theme.textTheme.bodySmall?.copyWith(
                color: theme.colorScheme.onSurfaceVariant,
              ),
            ),
            const SizedBox(height: 12),
            Wrap(
              alignment: WrapAlignment.center,
              spacing: 10,
              runSpacing: 10,
              children:
                  suggestions.map((s) {
                    return ActionChip(
                      avatar: Icon(
                        _getIconData(s['icon'] as String),
                        size: 18,
                        color: Color(s['color'] as int),
                      ),
                      label: Text(
                        s['name'] as String,
                        style: const TextStyle(fontSize: 13),
                      ),
                      onPressed: () {
                        provider.saveHabit(
                          s['name'] as String,
                          s['icon'] as String,
                          s['color'] as int,
                          null,
                          context,
                        );
                      },
                    );
                  }).toList(),
            ),
          ],
        ),
      ),
    );
  }

  void _showAddHabitDialog(BuildContext context) {
    final titleCtrl = TextEditingController();
    final targetCtrl = TextEditingController(text: '8');
    String? selectedReminder;
    String selectedIcon = 'star';
    int selectedColor = _colorPresets[0];
    String selectedType = 'yes_no';
    int targetCount = 8;
    bool nameTouched = false;
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder:
          (ctx) => StatefulBuilder(
            builder:
                (context, setDialogState) => PopScope(
                  canPop: titleCtrl.text.trim().isEmpty,
                  onPopInvokedWithResult: (didPop, _) async {
                    if (didPop) return;
                    final discard = await showDialog<bool>(
                      context: context,
                      builder:
                          (ctx) => AlertDialog(
                            title: const Text('Discard habit?'),
                            content: const Text(
                              'You have unsaved changes. Are you sure you want to discard this habit?',
                            ),
                            actions: [
                              TextButton(
                                onPressed: () => Navigator.pop(ctx, false),
                                child: const Text('Keep editing'),
                              ),
                              TextButton(
                                onPressed: () => Navigator.pop(ctx, true),
                                style: TextButton.styleFrom(
                                  foregroundColor:
                                      Theme.of(ctx).colorScheme.error,
                                ),
                                child: const Text('Discard'),
                              ),
                            ],
                          ),
                    );
                    if (discard == true && ctx.mounted) {
                      Navigator.pop(ctx);
                    }
                  },
                  child: Padding(
                    padding: EdgeInsets.only(
                      bottom:
                          MediaQuery.of(context).viewInsets.bottom +
                          MediaQuery.viewPaddingOf(context).bottom +
                          16,
                      left: 24,
                      right: 24,
                      top: 8,
                    ),
                    child: SingleChildScrollView(
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              const Text(
                                'New Habit',
                                style: TextStyle(
                                  fontSize: 20,
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                              IconButton(
                                icon: const Icon(Icons.close),
                                tooltip: 'Close',
                                onPressed: () => Navigator.maybePop(ctx),
                              ),
                            ],
                          ),
                          const SizedBox(height: 16),
                          TextField(
                            controller: titleCtrl,
                            decoration: InputDecoration(
                              labelText: 'Habit Name *',
                              border: const OutlineInputBorder(),
                              prefixIcon: const Icon(Icons.edit_rounded),
                              helperText:
                                  nameTouched && titleCtrl.text.trim().isEmpty
                                      ? 'Please enter a habit name'
                                      : 'Give your habit a clear name',
                              errorText:
                                  nameTouched && titleCtrl.text.trim().isEmpty
                                      ? 'Name is required'
                                      : null,
                            ),
                            autofocus: true,
                            onChanged:
                                (_) => setDialogState(() {
                                  nameTouched = true;
                                }),
                          ),
                          const SizedBox(height: 20),
                          const Text(
                            'Icon',
                            style: TextStyle(
                              fontWeight: FontWeight.w600,
                              fontSize: 14,
                            ),
                          ),
                          const SizedBox(height: 8),
                          _HabitIconPicker(
                            selectedIcon: selectedIcon,
                            onIconSelected:
                                (icon) =>
                                    setDialogState(() => selectedIcon = icon),
                          ),
                          const SizedBox(height: 20),
                          const Text(
                            'Color',
                            style: TextStyle(
                              fontWeight: FontWeight.w600,
                              fontSize: 14,
                            ),
                          ),
                          const SizedBox(height: 8),
                          _ColorPicker(
                            selectedColor: selectedColor,
                            onColorSelected:
                                (color) =>
                                    setDialogState(() => selectedColor = color),
                          ),
                          const SizedBox(height: 20),
                          const Text(
                            'Tracking Type',
                            style: TextStyle(
                              fontWeight: FontWeight.w600,
                              fontSize: 14,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            'Choose how you want to track this habit',
                            style: Theme.of(
                              context,
                            ).textTheme.bodySmall?.copyWith(
                              color:
                                  Theme.of(
                                    context,
                                  ).colorScheme.onSurfaceVariant,
                            ),
                          ),
                          const SizedBox(height: 8),
                          Row(
                            children: [
                              Expanded(
                                child: _TypeChip(
                                  label: 'Yes / No',
                                  description: 'Done or not',
                                  icon: Icons.check_circle_outline,
                                  selected: selectedType == 'yes_no',
                                  onTap:
                                      () => setDialogState(() {
                                        selectedType = 'yes_no';
                                      }),
                                ),
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: _TypeChip(
                                  label: 'Count + Target',
                                  description: 'Reach a daily goal',
                                  icon: Icons.track_changes,
                                  selected: selectedType == 'count_target',
                                  onTap:
                                      () => setDialogState(() {
                                        selectedType = 'count_target';
                                        if (targetCount <= 0) {
                                          targetCount = 8;
                                          targetCtrl.text = '8';
                                        }
                                      }),
                                ),
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: _TypeChip(
                                  label: 'Free Count',
                                  description: 'Tally, no goal',
                                  icon: Icons.add_circle_outline,
                                  selected: selectedType == 'free_count',
                                  onTap:
                                      () => setDialogState(() {
                                        selectedType = 'free_count';
                                      }),
                                ),
                              ),
                            ],
                          ),
                          if (selectedType == 'count_target') ...[
                            const SizedBox(height: 12),
                            TextField(
                              keyboardType: TextInputType.number,
                              controller: targetCtrl,
                              inputFormatters: [
                                FilteringTextInputFormatter.digitsOnly,
                                LengthLimitingTextInputFormatter(4),
                              ],
                              decoration: const InputDecoration(
                                labelText: 'Daily Target',
                                border: OutlineInputBorder(),
                                prefixIcon: Icon(Icons.flag_outlined),
                                hintText: 'e.g. 8',
                              ),
                              onChanged: (v) {
                                final parsed = int.tryParse(v);
                                if (parsed != null && parsed > 0) {
                                  targetCount = parsed;
                                }
                              },
                            ),
                          ],
                          const SizedBox(height: 20),
                          const Text(
                            'Reminder (optional)',
                            style: TextStyle(
                              fontWeight: FontWeight.w600,
                              fontSize: 14,
                            ),
                          ),
                          const SizedBox(height: 8),
                          _ReminderField(
                            value: selectedReminder,
                            onChanged:
                                (v) =>
                                    setDialogState(() => selectedReminder = v),
                          ),
                          const SizedBox(height: 24),
                          SizedBox(
                            width: double.infinity,
                            child: FilledButton.icon(
                              icon: const Icon(Icons.add),
                              label: const Text('Create Habit'),
                              onPressed:
                                  titleCtrl.text.trim().isNotEmpty
                                      ? () {
                                        final provider =
                                            context.read<HabitsProvider>();
                                        final name = titleCtrl.text.trim();
                                        Navigator.pop(ctx);
                                        provider.saveHabit(
                                          name,
                                          selectedIcon,
                                          selectedColor,
                                          selectedReminder,
                                          context,
                                          selectedType,
                                          selectedType == 'count_target'
                                              ? targetCount
                                              : 0,
                                        );
                                      }
                                      : null,
                            ),
                          ),
                          const SizedBox(height: 16),
                        ],
                      ),
                    ),
                  ),
                ),
          ),
    ).then((_) {
      titleCtrl.dispose();
      targetCtrl.dispose();
    });
  }

  void _pickReminderTime(
    BuildContext context,
    Habit habit,
    HabitsProvider provider,
  ) async {
    final now = TimeOfDay.now();
    TimeOfDay? initial;
    if (habit.reminderTime != null) {
      final parts = habit.reminderTime!.split(':');
      initial = TimeOfDay(
        hour: int.parse(parts[0]),
        minute: int.parse(parts[1]),
      );
    }
    final picked = await showTimePicker(
      context: context,
      initialTime: initial ?? now,
    );
    if (picked != null && context.mounted) {
      final formatted =
          '${picked.hour.toString().padLeft(2, '0')}:${picked.minute.toString().padLeft(2, '0')}';
      await provider.updateReminder(habit.id!, formatted, context);
    }
  }

  void _confirmDeleteHabit(
    BuildContext context,
    Habit habit,
    HabitsProvider provider,
  ) {
    showDialog(
      context: context,
      builder:
          (ctx) => AlertDialog(
            title: const Text('Delete Habit'),
            content: Text(
              'Are you sure you want to delete "${habit.name}" and all of its progress logs?',
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(ctx),
                child: const Text('Cancel'),
              ),
              TextButton(
                onPressed: () {
                  provider.deleteHabit(habit.id!, context);
                  Navigator.pop(ctx);
                },
                child: Text(
                  'Delete',
                  style: TextStyle(color: Theme.of(ctx).colorScheme.error),
                ),
              ),
            ],
          ),
    );
  }

  void _showEditHabitDialog(
    BuildContext context,
    Habit habit,
    HabitsProvider provider,
  ) {
    final titleCtrl = TextEditingController(text: habit.name);
    final targetCtrl = TextEditingController(
      text: habit.targetCount > 0 ? '${habit.targetCount}' : '',
    );
    String selectedIcon = habit.icon;
    int selectedColor = habit.color;
    String? selectedReminder = habit.reminderTime;
    String selectedType = habit.habitType;
    int targetCount = habit.targetCount;
    bool nameTouched = false;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder:
          (ctx) => StatefulBuilder(
            builder: (context, setDialogState) {
              final hasChanges =
                  titleCtrl.text.trim() != habit.name ||
                  selectedIcon != habit.icon ||
                  selectedColor != habit.color ||
                  selectedReminder != habit.reminderTime ||
                  selectedType != habit.habitType ||
                  targetCount != habit.targetCount;
              return PopScope(
                canPop: !hasChanges,
                onPopInvokedWithResult: (didPop, _) async {
                  if (didPop) return;
                  final discard = await showDialog<bool>(
                    context: context,
                    builder:
                        (ctx) => AlertDialog(
                          title: const Text('Discard edits?'),
                          content: const Text(
                            'You have unsaved changes. Are you sure you want to discard your edits?',
                          ),
                          actions: [
                            TextButton(
                              onPressed: () => Navigator.pop(ctx, false),
                              child: const Text('Keep editing'),
                            ),
                            TextButton(
                              onPressed: () => Navigator.pop(ctx, true),
                              style: TextButton.styleFrom(
                                foregroundColor:
                                    Theme.of(ctx).colorScheme.error,
                              ),
                              child: const Text('Discard'),
                            ),
                          ],
                        ),
                  );
                  if (discard == true && ctx.mounted) {
                    Navigator.pop(ctx);
                  }
                },
                child: Padding(
                  padding: EdgeInsets.only(
                    bottom:
                        MediaQuery.of(context).viewInsets.bottom +
                        MediaQuery.viewPaddingOf(context).bottom +
                        16,
                    left: 24,
                    right: 24,
                    top: 8,
                  ),
                  child: SingleChildScrollView(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            const Text(
                              'Edit Habit',
                              style: TextStyle(
                                fontSize: 20,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                            IconButton(
                              icon: const Icon(Icons.close),
                              tooltip: 'Close',
                              onPressed: () => Navigator.maybePop(ctx),
                            ),
                          ],
                        ),
                        const SizedBox(height: 16),
                        TextField(
                          controller: titleCtrl,
                          decoration: InputDecoration(
                            labelText: 'Habit Name *',
                            border: const OutlineInputBorder(),
                            prefixIcon: const Icon(Icons.edit_rounded),
                            helperText:
                                nameTouched && titleCtrl.text.trim().isEmpty
                                    ? 'Please enter a habit name'
                                    : 'Give your habit a clear name',
                            errorText:
                                nameTouched && titleCtrl.text.trim().isEmpty
                                    ? 'Name is required'
                                    : null,
                          ),
                          autofocus: true,
                          onChanged:
                              (_) => setDialogState(() {
                                nameTouched = true;
                              }),
                        ),
                        const SizedBox(height: 20),
                        const Text(
                          'Icon',
                          style: TextStyle(
                            fontWeight: FontWeight.w600,
                            fontSize: 14,
                          ),
                        ),
                        const SizedBox(height: 8),
                        _HabitIconPicker(
                          selectedIcon: selectedIcon,
                          onIconSelected:
                              (icon) =>
                                  setDialogState(() => selectedIcon = icon),
                        ),
                        const SizedBox(height: 20),
                        const Text(
                          'Color',
                          style: TextStyle(
                            fontWeight: FontWeight.w600,
                            fontSize: 14,
                          ),
                        ),
                        const SizedBox(height: 8),
                        _ColorPicker(
                          selectedColor: selectedColor,
                          onColorSelected:
                              (color) =>
                                  setDialogState(() => selectedColor = color),
                        ),
                        const SizedBox(height: 20),
                        const Text(
                          'Tracking Type',
                          style: TextStyle(
                            fontWeight: FontWeight.w600,
                            fontSize: 14,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          'Choose how you want to track this habit',
                          style: Theme.of(
                            context,
                          ).textTheme.bodySmall?.copyWith(
                            color:
                                Theme.of(context).colorScheme.onSurfaceVariant,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Row(
                          children: [
                            Expanded(
                              child: _TypeChip(
                                label: 'Yes / No',
                                description: 'Done or not',
                                icon: Icons.check_circle_outline,
                                selected: selectedType == 'yes_no',
                                onTap:
                                    () => setDialogState(() {
                                      selectedType = 'yes_no';
                                    }),
                              ),
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: _TypeChip(
                                label: 'Count + Target',
                                description: 'Reach a daily goal',
                                icon: Icons.track_changes,
                                selected: selectedType == 'count_target',
                                onTap:
                                    () => setDialogState(() {
                                      selectedType = 'count_target';
                                      // A target of 0 is met by doing
                                      // nothing; start from a real goal.
                                      if (targetCount <= 0) {
                                        targetCount = 8;
                                        targetCtrl.text = '8';
                                      }
                                    }),
                              ),
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: _TypeChip(
                                label: 'Free Count',
                                description: 'Tally, no goal',
                                icon: Icons.add_circle_outline,
                                selected: selectedType == 'free_count',
                                onTap:
                                    () => setDialogState(() {
                                      selectedType = 'free_count';
                                    }),
                              ),
                            ),
                          ],
                        ),
                        if (selectedType == 'count_target') ...[
                          const SizedBox(height: 12),
                          TextField(
                            keyboardType: TextInputType.number,
                            controller: targetCtrl,
                            inputFormatters: [
                              FilteringTextInputFormatter.digitsOnly,
                              LengthLimitingTextInputFormatter(4),
                            ],
                            decoration: const InputDecoration(
                              labelText: 'Daily Target',
                              border: OutlineInputBorder(),
                              prefixIcon: Icon(Icons.flag_outlined),
                              hintText: 'e.g. 8',
                            ),
                            onChanged: (v) {
                              final parsed = int.tryParse(v);
                              if (parsed != null && parsed > 0) {
                                targetCount = parsed;
                              }
                            },
                          ),
                        ],
                        const SizedBox(height: 20),
                        const Text(
                          'Reminder (optional)',
                          style: TextStyle(
                            fontWeight: FontWeight.w600,
                            fontSize: 14,
                          ),
                        ),
                        const SizedBox(height: 8),
                        _ReminderField(
                          value: selectedReminder,
                          onChanged:
                              (v) => setDialogState(() => selectedReminder = v),
                        ),
                        const SizedBox(height: 24),
                        Row(
                          children: [
                            OutlinedButton.icon(
                              icon: Icon(
                                Icons.delete_outline_rounded,
                                color: Theme.of(context).colorScheme.error,
                                size: 18,
                              ),
                              label: Text(
                                'Delete',
                                style: TextStyle(
                                  color: Theme.of(context).colorScheme.error,
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                              style: OutlinedButton.styleFrom(
                                side: BorderSide(
                                  color: Theme.of(
                                    context,
                                  ).colorScheme.error.withValues(alpha: 0.5),
                                ),
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 16,
                                  vertical: 12,
                                ),
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(12),
                                ),
                              ),
                              onPressed: () {
                                Navigator.pop(ctx);
                                _confirmDeleteHabit(context, habit, provider);
                              },
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: OutlinedButton(
                                style: OutlinedButton.styleFrom(
                                  padding: const EdgeInsets.symmetric(
                                    vertical: 12,
                                  ),
                                  shape: RoundedRectangleBorder(
                                    borderRadius: BorderRadius.circular(12),
                                  ),
                                ),
                                onPressed: () => Navigator.pop(ctx),
                                child: const Text('Cancel'),
                              ),
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              flex: 2,
                              child: FilledButton(
                                style: FilledButton.styleFrom(
                                  padding: const EdgeInsets.symmetric(
                                    vertical: 12,
                                  ),
                                  shape: RoundedRectangleBorder(
                                    borderRadius: BorderRadius.circular(12),
                                  ),
                                ),
                                onPressed:
                                    titleCtrl.text.trim().isNotEmpty
                                        ? () {
                                          final name = titleCtrl.text.trim();
                                          Navigator.pop(ctx);
                                          provider.updateHabit(
                                            habit.id!,
                                            name,
                                            selectedIcon,
                                            selectedColor,
                                            selectedReminder,
                                            context,
                                            selectedType,
                                            selectedType == 'count_target'
                                                ? targetCount
                                                : 0,
                                          );
                                        }
                                        : null,
                                child: const Text('Save'),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 16),
                      ],
                    ),
                  ),
                ),
              );
            },
          ),
    ).then((_) {
      titleCtrl.dispose();
      targetCtrl.dispose();
    });
  }
}

// =============================================================================
// Reminder field (add / edit sheets)
// =============================================================================

class _ReminderField extends StatelessWidget {
  final String? value;
  final ValueChanged<String?> onChanged;

  const _ReminderField({required this.value, required this.onChanged});

  Future<void> _pick(BuildContext context) async {
    TimeOfDay? initial;
    final current = value;
    if (current != null) {
      final parts = current.split(':');
      final h = int.tryParse(parts.first);
      final m = parts.length > 1 ? int.tryParse(parts[1]) : null;
      if (h != null && m != null) initial = TimeOfDay(hour: h, minute: m);
    }
    final picked = await showTimePicker(
      context: context,
      initialTime: initial ?? TimeOfDay.now(),
    );
    if (picked != null) {
      onChanged(
        '${picked.hour.toString().padLeft(2, '0')}:${picked.minute.toString().padLeft(2, '0')}',
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final current = value;
    return Material(
      color: Colors.transparent,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: BorderSide(color: theme.colorScheme.outline),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => _pick(context),
        child: ConstrainedBox(
          constraints: const BoxConstraints(minHeight: 56),
          child: Padding(
            padding: const EdgeInsets.only(left: 16, right: 4),
            child: Row(
              children: [
                Icon(
                  current == null
                      ? Icons.alarm_add_rounded
                      : Icons.alarm_on_rounded,
                  size: 20,
                  color:
                      current == null
                          ? theme.colorScheme.onSurfaceVariant
                          : theme.colorScheme.primary,
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Text(
                    current == null
                        ? 'Add a daily reminder'
                        : 'Every day at ${_formatHabitTime(context, current)}',
                    style: theme.textTheme.bodyLarge?.copyWith(
                      color:
                          current == null
                              ? theme.colorScheme.onSurfaceVariant
                              : theme.colorScheme.onSurface,
                    ),
                  ),
                ),
                if (current != null)
                  IconButton(
                    icon: const Icon(Icons.close_rounded, size: 20),
                    tooltip: 'Remove reminder',
                    onPressed: () => onChanged(null),
                  )
                else
                  const SizedBox(width: 12),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

// =============================================================================
// Today Progress Card
// =============================================================================

class _TodayProgressCard extends StatelessWidget {
  final HabitsProvider provider;
  final ThemeData theme;

  static final Set<String> _celebratedDays = <String>{};

  const _TodayProgressCard({required this.provider, required this.theme});

  @override
  Widget build(BuildContext context) {
    if (provider.habits.isEmpty) return const SizedBox.shrink();

    final completed = provider.todayCompletedCount;
    final total = provider.todayTotalCount;
    final progress = provider.todayProgress;

    // Only celebrate on screen: the tab is kept alive in an IndexedStack, and
    // this used to pop the snackbar over whatever tab was open at launch.
    // ignore: deprecated_member_use
    final visible = TickerMode.of(context);
    if (total > 0 && completed == total && visible) {
      final dayKey =
          'celebrate-${DateTime.now().toIso8601String().substring(0, 10)}';
      if (!_celebratedDays.contains(dayKey)) {
        _celebratedDays.add(dayKey);
        WidgetsBinding.instance.addPostFrameCallback((_) {
          HapticFeedback.heavyImpact();
          showSuccessSnackBar(context, 'All habits done! Great job! 🎉');
        });
      }
    }

    String motivationalText;
    if (progress == 0) {
      motivationalText = "Let's build momentum today!";
    } else if (progress < 0.5) {
      motivationalText = "Off to a great start, keep going!";
    } else if (progress < 1.0) {
      motivationalText = "Halfway there or more, finish strong!";
    } else {
      motivationalText = "Flawless execution! All habits done! 🎉";
    }

    return Container(
      margin: const EdgeInsets.fromLTRB(16, 10, 16, 8),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            theme.colorScheme.primaryContainer,
            theme.colorScheme.surfaceContainerHigh,
          ],
        ),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(
          color: theme.colorScheme.outlineVariant.withValues(alpha: 0.4),
          width: 1,
        ),
        boxShadow: [
          BoxShadow(
            color: theme.colorScheme.primary.withValues(alpha: 0.06),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Row(
        children: [
          SizedBox(
            width: 72,
            height: 72,
            child: Stack(
              alignment: Alignment.center,
              children: [
                TweenAnimationBuilder<double>(
                  tween: Tween(begin: 0.0, end: progress),
                  duration: const Duration(milliseconds: 600),
                  curve: Curves.easeOutCubic,
                  builder:
                      (context, val, _) => CircularProgressIndicator(
                        value: val,
                        strokeWidth: 7,
                        backgroundColor:
                            theme.colorScheme.surfaceContainerHighest,
                        valueColor: AlwaysStoppedAnimation<Color>(
                          progress == 1.0
                              ? theme.colorScheme.tertiary
                              : theme.colorScheme.primary,
                        ),
                      ),
                ),
                Icon(
                  progress == 1.0
                      ? Icons.emoji_events_rounded
                      : Icons.local_fire_department_rounded,
                  color:
                      progress == 1.0
                          ? theme.colorScheme.tertiary
                          : theme.colorScheme.primary,
                  size: 30,
                ),
              ],
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Expanded(
                      child: Text(
                        '$completed of $total Habits Done',
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: theme.textTheme.titleMedium?.copyWith(
                          fontWeight: FontWeight.w800,
                          fontSize: 16,
                          letterSpacing: -0.2,
                        ),
                      ),
                    ),
                    TweenAnimationBuilder<double>(
                      tween: Tween(begin: 0.0, end: progress * 100),
                      duration: const Duration(milliseconds: 600),
                      builder:
                          (context, val, _) => Text(
                            '${val.toInt()}%',
                            style: theme.textTheme.titleMedium?.copyWith(
                              fontWeight: FontWeight.w900,
                              fontSize: 20,
                              color:
                                  progress == 1.0
                                      ? theme.colorScheme.tertiary
                                      : theme.colorScheme.primary,
                            ),
                          ),
                    ),
                  ],
                ),
                const SizedBox(height: 4),
                Text(
                  motivationalText,
                  style: theme.textTheme.bodySmall?.copyWith(
                    color: theme.colorScheme.onSurfaceVariant,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

// =============================================================================
// Weekly Checklist
// =============================================================================

class _WeeklyChecklist extends StatelessWidget {
  final Habit habit;
  final HabitsProvider provider;
  final DateTime weekStart;

  const _WeeklyChecklist({
    required this.habit,
    required this.provider,
    required this.weekStart,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final weekDays = List.generate(7, (i) => weekStart.add(Duration(days: i)));
    final dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16),
      padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 8),
      decoration: BoxDecoration(
        color: theme.colorScheme.surfaceContainer,
        borderRadius: BorderRadius.circular(16),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceEvenly,
        children: List.generate(7, (index) {
          final date = weekDays[index];
          final completed = provider.isCompleted(habit.id!, date);
          final isToday = date == today;
          final isFuture = date.isAfter(today);

          return Expanded(
            child: Semantics(
              label:
                  '${dayLabels[index]} ${date.day}${isFuture ? ", cannot log future dates" : ""}',
              button: !isFuture,
              child: GestureDetector(
                onTap:
                    isFuture
                        ? null
                        : () {
                          if (completed) {
                            HapticFeedback.selectionClick();
                          } else {
                            HapticFeedback.mediumImpact();
                          }
                          provider.toggleLog(habit.id!, date);
                        },
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      dayLabels[index],
                      style: TextStyle(
                        fontWeight:
                            isToday ? FontWeight.bold : FontWeight.normal,
                        color:
                            isToday
                                ? Color(habit.color)
                                : theme.colorScheme.onSurfaceVariant,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '${date.day}',
                      style: TextStyle(
                        fontWeight:
                            isToday ? FontWeight.bold : FontWeight.normal,
                        color:
                            isToday
                                ? Color(habit.color)
                                : theme.colorScheme.onSurfaceVariant,
                      ),
                    ),
                    const SizedBox(height: 6),
                    if (!isFuture &&
                        (habit.isCountWithTarget || habit.isFreeCount))
                      _CountDayCell(
                        habit: habit,
                        date: date,
                        provider: provider,
                      )
                    else
                      Padding(
                        // A small gap so neighbouring days don't touch.
                        padding: const EdgeInsets.symmetric(horizontal: 3),
                        child: AspectRatio(
                          aspectRatio: 1,
                          child: AnimatedContainer(
                            duration: const Duration(milliseconds: 250),
                            decoration: BoxDecoration(
                              color:
                                  completed
                                      ? Color(habit.color)
                                      : (isToday
                                          ? Color(
                                            habit.color,
                                          ).withValues(alpha: 0.08)
                                          : theme
                                              .colorScheme
                                              .surfaceContainerHighest),
                              shape: BoxShape.circle,
                              border: Border.all(
                                color:
                                    completed
                                        ? Color(habit.color)
                                        : (isToday
                                            ? Color(
                                              habit.color,
                                            ).withValues(alpha: 0.4)
                                            : Colors.transparent),
                                width: 1.5,
                              ),
                            ),
                            child:
                                completed
                                    ? Icon(
                                      Icons.check_rounded,
                                      color:
                                          Color(
                                                    habit.color,
                                                  ).computeLuminance() >
                                                  0.6
                                              ? Colors.black87
                                              : Colors.white,
                                      size: 22,
                                    )
                                    : (isFuture
                                        ? Icon(
                                          Icons.lock_outline_rounded,
                                          color: theme
                                              .colorScheme
                                              .onSurfaceVariant
                                              .withValues(alpha: 0.4),
                                          size: 16,
                                        )
                                        : null),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
            ),
          );
        }),
      ),
    );
  }
}

// =============================================================================
// Monthly Log Calendar
// =============================================================================

class _MonthlyLogCalendar extends StatelessWidget {
  final Habit habit;
  final HabitsProvider provider;
  final DateTime currentMonth;
  final ValueChanged<DateTime> onMonthChanged;

  const _MonthlyLogCalendar({
    required this.habit,
    required this.provider,
    required this.currentMonth,
    required this.onMonthChanged,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final firstDay = DateTime(currentMonth.year, currentMonth.month, 1);
    final totalDays =
        DateTime(currentMonth.year, currentMonth.month + 1, 0).day;
    final startWeekday = firstDay.weekday;
    final completedCount = provider.completionsInMonth(habit.id!, currentMonth);
    final streakStats = provider.getStreaks(habit.id!);
    final currentStreak = streakStats['current'] ?? 0;
    final maxStreak = streakStats['max'] ?? 0;
    final habitColor = Color(habit.color);

    final cells = <Widget>[];
    for (int i = 1; i < startWeekday; i++) {
      cells.add(const SizedBox());
    }
    for (int day = 1; day <= totalDays; day++) {
      final date = DateTime(currentMonth.year, currentMonth.month, day);
      final isLogged = provider.isCompleted(habit.id!, date);
      final count = provider.getCount(habit.id!, date);
      final isFutureDay = date.isAfter(DateTime.now());
      final isToday = DateUtils.isSameDay(date, DateTime.now());
      cells.add(
        Semantics(
          label:
              '$day ${isLogged ? 'logged' : 'not logged'}${habit.isYesNo ? '' : ', count $count'}',
          button: !date.isAfter(DateTime.now()),
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap:
                date.isAfter(DateTime.now())
                    ? null
                    : () {
                      if (habit.isYesNo) {
                        HapticFeedback.mediumImpact();
                        provider.toggleLog(habit.id!, date);
                      } else {
                        HapticFeedback.mediumImpact();
                        provider.incrementLog(habit.id!, date);
                      }
                    },
            // Count habits only went up from this grid; long-press undoes one.
            onLongPress:
                habit.isYesNo || count == 0 || date.isAfter(DateTime.now())
                    ? null
                    : () {
                      HapticFeedback.selectionClick();
                      provider.decrementLog(habit.id!, date);
                    },
            child: SizedBox(
              width: 42,
              height: 42,
              child: Center(
                child: Container(
                  width: 36,
                  height: 36,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color:
                        isLogged
                            ? habitColor.withValues(alpha: 0.2)
                            : Colors.transparent,
                    border: Border.all(
                      color:
                          isLogged || isToday
                              ? habitColor
                              : theme.colorScheme.outlineVariant.withValues(
                                alpha: isFutureDay ? 0.35 : 1,
                              ),
                      width: isLogged || isToday ? 1.5 : 1,
                    ),
                    shape: BoxShape.circle,
                  ),
                  child:
                      habit.isYesNo
                          ? Text(
                            '$day',
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight:
                                  isLogged
                                      ? FontWeight.bold
                                      : FontWeight.normal,
                              color:
                                  isLogged
                                      ? habitColor
                                      // Days that cannot be logged yet.
                                      : theme.colorScheme.onSurface.withValues(
                                        alpha: isFutureDay ? 0.38 : 1,
                                      ),
                            ),
                          )
                          : Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Text(
                                '$day',
                                style: TextStyle(
                                  fontSize: 11,
                                  color:
                                      isLogged
                                          ? habitColor
                                          : theme.colorScheme.onSurface,
                                ),
                              ),
                              if (count > 0)
                                Text(
                                  '$count',
                                  style: TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.bold,
                                    color: habitColor,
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

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: Card(
        elevation: 0,
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  IconButton(
                    icon: const Icon(Icons.chevron_left_rounded),
                    tooltip: 'Previous month',
                    onPressed:
                        () => onMonthChanged(
                          DateTime(currentMonth.year, currentMonth.month - 1),
                        ),
                  ),
                  Text(
                    DateFormat('MMMM yyyy').format(currentMonth),
                    style: theme.textTheme.titleMedium,
                  ),
                  IconButton(
                    icon: const Icon(Icons.chevron_right_rounded),
                    tooltip: 'Next month',
                    onPressed:
                        () => onMonthChanged(
                          DateTime(currentMonth.year, currentMonth.month + 1),
                        ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Row(
                children:
                    ['M', 'T', 'W', 'T', 'F', 'S', 'S']
                        .map(
                          (d) => Expanded(
                            child: Center(
                              child: Text(
                                d,
                                style: theme.textTheme.bodySmall?.copyWith(
                                  fontWeight: FontWeight.bold,
                                  color: theme.colorScheme.onSurfaceVariant,
                                ),
                              ),
                            ),
                          ),
                        )
                        .toList(),
              ),
              const SizedBox(height: 8),
              GridView.count(
                crossAxisCount: 7,
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                childAspectRatio: 1.0,
                children: cells,
              ),
              const Divider(height: 24),
              // Stats with small progress bars. Top-aligned: the first block has
              // an extra line, which pushed the others' icons out of line.
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: _StatBlock(
                      icon: Icons.calendar_today_rounded,
                      title: 'Completed',
                      value: '$completedCount/$totalDays',
                      subtitle:
                          '${(completedCount / totalDays * 100).toInt()}%',
                      color: habitColor,
                    ),
                  ),
                  Expanded(
                    child: _StatBlock(
                      icon: Icons.local_fire_department_rounded,
                      title: 'Current Streak',
                      value:
                          '$currentStreak ${currentStreak == 1 ? 'day' : 'days'}',
                      color:
                          theme.brightness == Brightness.dark
                              ? Colors.deepOrange.shade300
                              : Colors.deepOrange.shade700,
                    ),
                  ),
                  Expanded(
                    child: _StatBlock(
                      icon: Icons.emoji_events_rounded,
                      title: 'Best Streak',
                      value: '$maxStreak ${maxStreak == 1 ? 'day' : 'days'}',
                      color:
                          theme.brightness == Brightness.dark
                              ? Colors.amber.shade300
                              : Colors.amber.shade800,
                    ),
                  ),
                ],
              ),
              if (completedCount > 0) ...[
                const SizedBox(height: 12),
                ClipRRect(
                  borderRadius: BorderRadius.circular(4),
                  child: LinearProgressIndicator(
                    value: completedCount / totalDays,
                    minHeight: 4,
                    backgroundColor: theme.colorScheme.surfaceContainerHighest,
                    valueColor: AlwaysStoppedAnimation<Color>(habitColor),
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

// =============================================================================
// Stat Block
// =============================================================================

class _StatBlock extends StatelessWidget {
  final IconData icon;
  final String title;
  final String value;
  final Color color;
  final String? subtitle;

  const _StatBlock({
    required this.icon,
    required this.title,
    required this.value,
    this.subtitle,
    required this.color,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Semantics(
      label: '$title: $value',
      child: Column(
        children: [
          CircleAvatar(
            radius: 18,
            backgroundColor: color.withValues(alpha: 0.12),
            child: Icon(icon, color: color, size: 20),
          ),
          const SizedBox(height: 4),
          Text(
            title,
            style: theme.textTheme.labelSmall?.copyWith(
              color: theme.colorScheme.onSurfaceVariant,
            ),
          ),
          Text(
            value,
            style: theme.textTheme.bodyMedium?.copyWith(
              fontWeight: FontWeight.bold,
            ),
          ),
          if (subtitle != null)
            Text(
              subtitle!,
              style: theme.textTheme.labelSmall?.copyWith(
                color: color,
                fontWeight: FontWeight.w600,
              ),
            ),
        ],
      ),
    );
  }
}

// =============================================================================
// Habit Icon Picker — Horizontal Scroll (Dialog-compatible)
// =============================================================================

class _HabitIconPicker extends StatefulWidget {
  final String selectedIcon;
  final ValueChanged<String> onIconSelected;

  const _HabitIconPicker({
    required this.selectedIcon,
    required this.onIconSelected,
  });

  @override
  State<_HabitIconPicker> createState() => _HabitIconPickerState();
}

class _HabitIconPickerState extends State<_HabitIconPicker> {
  String _selectedCategory = 'All';

  List<String> get _filteredIcons =>
      _iconCategories[_selectedCategory] ?? _allIconKeys;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SizedBox(
          height: 44,
          child: ListView(
            scrollDirection: Axis.horizontal,
            children:
                _iconCategories.keys.map((cat) {
                  final isSelected = cat == _selectedCategory;
                  return Padding(
                    padding: const EdgeInsets.only(right: 6),
                    child: ChoiceChip(
                      label: Text(cat, style: const TextStyle(fontSize: 12)),
                      selected: isSelected,
                      onSelected:
                          (_) => setState(() => _selectedCategory = cat),
                      labelPadding: EdgeInsets.zero,
                      padding: const EdgeInsets.symmetric(horizontal: 10),
                    ),
                  );
                }).toList(),
          ),
        ),
        const SizedBox(height: 8),
        SizedBox(
          height: 44,
          child:
              _filteredIcons.isEmpty
                  ? Center(
                    child: Text(
                      'No icons',
                      style: TextStyle(
                        fontSize: 12,
                        color: theme.colorScheme.onSurfaceVariant,
                      ),
                    ),
                  )
                  : ListView.separated(
                    scrollDirection: Axis.horizontal,
                    itemCount: _filteredIcons.length,
                    separatorBuilder: (_, __) => const SizedBox(width: 6),
                    itemBuilder: (context, index) {
                      final iconName = _filteredIcons[index];
                      final isSelected = widget.selectedIcon == iconName;
                      return GestureDetector(
                        onTap: () => widget.onIconSelected(iconName),
                        child: Container(
                          width: 44,
                          height: 44,
                          decoration: BoxDecoration(
                            color:
                                isSelected
                                    ? theme.colorScheme.primaryContainer
                                    : Colors.transparent,
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(
                              color:
                                  isSelected
                                      ? theme.colorScheme.primary
                                      : theme.colorScheme.outlineVariant,
                              width: isSelected ? 2 : 1,
                            ),
                          ),
                          child: Icon(
                            _getIconData(iconName),
                            size: 22,
                            color:
                                isSelected
                                    ? theme.colorScheme.primary
                                    : theme.colorScheme.onSurfaceVariant,
                          ),
                        ),
                      );
                    },
                  ),
        ),
      ],
    );
  }
}

// =============================================================================
// Color Picker
// =============================================================================

class _ColorPicker extends StatelessWidget {
  final int selectedColor;
  final ValueChanged<int> onColorSelected;

  const _ColorPicker({
    required this.selectedColor,
    required this.onColorSelected,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Wrap(
      spacing: 10,
      runSpacing: 10,
      children: [
        ..._colorPresets.map((color) {
          final isSelected = selectedColor == color;
          return GestureDetector(
            onTap: () {
              HapticFeedback.selectionClick();
              onColorSelected(color);
            },
            child: Container(
              width: 48,
              height: 48,
              decoration: BoxDecoration(
                color: Color(color),
                shape: BoxShape.circle,
                border: Border.all(
                  color:
                      isSelected
                          ? (Color(color).computeLuminance() > 0.6
                              ? Colors.black87
                              : Colors.white)
                          : theme.colorScheme.outlineVariant.withValues(
                            alpha: 0.4,
                          ),
                  width: isSelected ? 3 : 1,
                ),
                boxShadow: [
                  BoxShadow(
                    color: Color(
                      color,
                    ).withValues(alpha: isSelected ? 0.5 : 0.2),
                    blurRadius: isSelected ? 8 : 3,
                    offset: const Offset(0, 2),
                  ),
                ],
              ),
              child:
                  isSelected
                      ? Center(
                        child: Icon(
                          Icons.check_rounded,
                          color:
                              Color(color).computeLuminance() > 0.6
                                  ? Colors.black87
                                  : Colors.white,
                          size: 20,
                        ),
                      )
                      : null,
            ),
          );
        }),
        GestureDetector(
          onTap: () async {
            HapticFeedback.selectionClick();
            final color = await showDialog<Color>(
              context: context,
              builder:
                  (ctx) => AppCustomColorPickerDialog(
                    initialColor: Color(selectedColor),
                    title: 'Custom Habit Color',
                  ),
            );
            if (color != null) {
              onColorSelected(color.toARGB32());
            }
          },
          child: Container(
            width: 48,
            height: 48,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              gradient: const SweepGradient(
                colors: [
                  Colors.red,
                  Colors.yellow,
                  Colors.green,
                  Colors.cyan,
                  Colors.blue,
                  Colors.purple,
                  Colors.red,
                ],
              ),
              border: Border.all(
                color: theme.colorScheme.outlineVariant,
                width: 1.5,
              ),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.12),
                  blurRadius: 4,
                  offset: const Offset(0, 2),
                ),
              ],
            ),
            child: const Center(
              child: Icon(
                Icons.palette_outlined,
                color: Colors.white,
                size: 20,
              ),
            ),
          ),
        ),
      ],
    );
  }
}

// =============================================================================
// Type Selector Chip
// =============================================================================

class _TypeChip extends StatelessWidget {
  final String label;
  final IconData icon;
  final bool selected;
  final VoidCallback onTap;
  final String? description;

  const _TypeChip({
    required this.label,
    required this.icon,
    required this.selected,
    required this.onTap,
    this.description,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 8),
        decoration: BoxDecoration(
          color:
              selected
                  ? theme.colorScheme.primaryContainer
                  : theme.colorScheme.surfaceContainerHighest,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(
            color:
                selected
                    ? theme.colorScheme.primary
                    : theme.colorScheme.outline.withValues(alpha: 0.3),
            width: selected ? 2 : 1,
          ),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              icon,
              size: 18,
              color:
                  selected
                      ? theme.colorScheme.primary
                      : theme.colorScheme.onSurfaceVariant,
            ),
            const SizedBox(height: 4),
            Text(
              label,
              style: TextStyle(
                fontSize: 12,
                fontWeight: selected ? FontWeight.bold : FontWeight.normal,
                color:
                    selected
                        ? theme.colorScheme.primary
                        : theme.colorScheme.onSurfaceVariant,
              ),
              textAlign: TextAlign.center,
            ),
            if (description != null) ...[
              const SizedBox(height: 2),
              Text(
                description!,
                style: TextStyle(
                  fontSize: 11,
                  color:
                      selected
                          ? theme.colorScheme.primary.withValues(alpha: 0.9)
                          : theme.colorScheme.onSurfaceVariant.withValues(
                            alpha: 0.85,
                          ),
                ),
                textAlign: TextAlign.center,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
            ],
          ],
        ),
      ),
    );
  }
}

// =============================================================================
// Count Day Cell (for weekly view of count-type habits)
// =============================================================================

class _CountDayCell extends StatelessWidget {
  final Habit habit;
  final DateTime date;
  final HabitsProvider provider;

  const _CountDayCell({
    required this.habit,
    required this.date,
    required this.provider,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final count = provider.getCount(habit.id!, date);
    final target = habit.targetCount;
    final isCompleted = habit.isCountWithTarget ? count >= target : count > 0;
    final progress =
        habit.isCountWithTarget && target > 0
            ? (count / target).clamp(0.0, 1.0)
            : (count > 0 ? 1.0 : 0.0);

    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Semantics(
          label:
              'Add one${habit.isCountWithTarget ? ', count $count of $target' : ', count $count'}',
          button: true,
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: () {
              HapticFeedback.mediumImpact();
              provider.incrementLog(habit.id!, date);
            },
            child: SizedBox(
              width: 40,
              height: 40,
              child: Stack(
                alignment: Alignment.center,
                children: [
                  CircularProgressIndicator(
                    value: progress,
                    strokeWidth: 3,
                    backgroundColor: theme.colorScheme.surfaceContainerHighest,
                    valueColor: AlwaysStoppedAnimation<Color>(
                      isCompleted
                          ? Color(habit.color)
                          : Color(habit.color).withValues(alpha: 0.4),
                    ),
                  ),
                  count == 0
                      ? Icon(
                        Icons.add_rounded,
                        size: 16,
                        color: theme.colorScheme.onSurfaceVariant.withValues(
                          alpha: 0.5,
                        ),
                      )
                      : Text(
                        '$count',
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.bold,
                          color:
                              isCompleted
                                  ? Color(habit.color)
                                  : theme.colorScheme.onSurface,
                        ),
                      ),
                ],
              ),
            ),
          ),
        ),
        if (habit.isCountWithTarget) ...[
          const SizedBox(height: 1),
          Text(
            'of $target',
            style: TextStyle(
              fontSize: 10,
              color: theme.colorScheme.onSurfaceVariant,
            ),
          ),
        ],
        const SizedBox(height: 1),
        count > 0
            ? GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: () {
                HapticFeedback.selectionClick();
                provider.decrementLog(habit.id!, date);
              },
              child: SizedBox(
                width: 32,
                height: 26,
                child: Center(
                  child: Container(
                    width: 22,
                    height: 22,
                    decoration: BoxDecoration(
                      color: theme.colorScheme.errorContainer,
                      shape: BoxShape.circle,
                    ),
                    child: Icon(
                      Icons.remove_rounded,
                      size: 14,
                      color: theme.colorScheme.onErrorContainer,
                    ),
                  ),
                ),
              ),
            )
            : const SizedBox(width: 32, height: 26),
      ],
    );
  }
}
