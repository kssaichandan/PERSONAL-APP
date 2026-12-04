import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';
import 'package:sqflite/sqflite.dart' show ConflictAlgorithm;
import 'package:timezone/timezone.dart' as tz;
import 'package:shared_preferences/shared_preferences.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import '../database.dart';
import '../theme/app_theme.dart';
import '../utils/snackbar_utils.dart';
import 'settings_provider.dart';
import '../services/notification_service.dart';

const _calendarCategories = ['General', 'Work', 'Personal', 'Urgent'];
const _recurrenceOptions = ['none', 'daily', 'weekly', 'monthly'];
const _recurrenceLabels = ['None', 'Daily', 'Weekly', 'Monthly'];
const int _maxTitleLength = 80;
const int _maxNotesLength = 300;

enum CalendarViewMode { month, week, day, agenda }

Color _categoryColor(String category, ThemeData theme) {
  final isDark = theme.brightness == Brightness.dark;
  return switch (category) {
    'Work' => isDark ? const Color(0xFF64B5F6) : const Color(0xFF1976D2),
    'Personal' => isDark ? const Color(0xFF81C784) : const Color(0xFF388E3C),
    'Urgent' => isDark ? const Color(0xFFE57373) : const Color(0xFFD32F2F),
    _ => theme.colorScheme.primary,
  };
}

/// Formats a stored "HH:mm" time in the device's 12/24-hour style.
String _formatEventTime(BuildContext context, String? hhmm) {
  if (hhmm == null) return 'All day';
  final parts = hhmm.split(':');
  final hour = int.tryParse(parts.first);
  final minute = parts.length > 1 ? int.tryParse(parts[1]) : null;
  if (hour == null || minute == null) return hhmm;
  return TimeOfDay(hour: hour, minute: minute).format(context);
}

IconData _categoryIcon(String category) {
  return switch (category) {
    'Work' => Icons.work_rounded,
    'Personal' => Icons.person_rounded,
    'Urgent' => Icons.warning_amber_rounded,
    _ => Icons.event_note_rounded,
  };
}

class CalendarEvent {
  final int? id;
  final String title;
  final DateTime date;
  final String? time;
  final String notes;
  final String category;
  final String recurrence;
  final DateTime? recurrenceEnd;

  CalendarEvent({
    this.id,
    required this.title,
    required this.date,
    this.time,
    this.notes = '',
    this.category = 'General',
    this.recurrence = 'none',
    this.recurrenceEnd,
  });

  Map<String, dynamic> toMap() => {
    'id': id,
    'title': title,
    'date': DateFormat('yyyy-MM-dd').format(date),
    'time': time,
    'notes': notes,
    'category': category,
    'recurrence': recurrence,
    'recurrence_end':
        recurrenceEnd != null
            ? DateFormat('yyyy-MM-dd').format(recurrenceEnd!)
            : null,
  };

  factory CalendarEvent.fromMap(Map<String, dynamic> m) => CalendarEvent(
    id: m['id'],
    title: m['title'],
    date: DateFormat('yyyy-MM-dd').parse(m['date']),
    time: m['time'],
    notes: m['notes'] ?? '',
    category: m['category'] ?? 'General',
    recurrence: m['recurrence'] ?? 'none',
    recurrenceEnd:
        m['recurrence_end'] != null
            ? DateFormat('yyyy-MM-dd').parse(m['recurrence_end'])
            : null,
  );

  static const _unset = Object();

  CalendarEvent copyWith({
    int? id,
    String? title,
    DateTime? date,
    Object? time = _unset,
    String? notes,
    String? category,
    String? recurrence,
    Object? recurrenceEnd = _unset,
  }) => CalendarEvent(
    id: id ?? this.id,
    title: title ?? this.title,
    date: date ?? this.date,
    time: time == _unset ? this.time : time as String?,
    notes: notes ?? this.notes,
    category: category ?? this.category,
    recurrence: recurrence ?? this.recurrence,
    recurrenceEnd:
        recurrenceEnd == _unset
            ? this.recurrenceEnd
            : recurrenceEnd as DateTime?,
  );
}

class CalendarProvider extends ChangeNotifier {
  final NotificationService? _notificationService;
  List<CalendarEvent> _events = [];
  DateTime _currentMonth = DateTime(DateTime.now().year, DateTime.now().month);
  DateTime _selectedDate = DateTime.now();
  bool _loading = true;
  bool _everLoaded = false;
  String? _error;
  String _searchQuery = '';
  String _categoryFilter = 'all';

  List<CalendarEvent> get events => _events;
  DateTime get currentMonth => _currentMonth;
  DateTime get selectedDate => _selectedDate;
  bool get loading => _loading;
  bool get everLoaded => _everLoaded;
  String? get error => _error;
  String get searchQuery => _searchQuery;
  String get categoryFilter => _categoryFilter;

  List<CalendarEvent> get filteredEvents {
    var result = _events;
    if (_searchQuery.isNotEmpty) {
      final query = _searchQuery.toLowerCase();
      result =
          result
              .where(
                (e) =>
                    e.title.toLowerCase().contains(query) ||
                    e.notes.toLowerCase().contains(query),
              )
              .toList();
    }
    if (_categoryFilter != 'all') {
      result = result.where((e) => e.category == _categoryFilter).toList();
    }
    return result;
  }

  CalendarProvider({NotificationService? notificationService})
    : _notificationService = notificationService {
    Future.microtask(() => load().then((_) => _scheduleAllFutureEvents()));
  }

  void setSelectedDate(DateTime date) {
    _selectedDate = date;
    if (date.year != _currentMonth.year || date.month != _currentMonth.month) {
      _currentMonth = DateTime(date.year, date.month);
      load();
    } else {
      notifyListeners();
    }
  }

  void setSearchQuery(String query) {
    _searchQuery = query;
    notifyListeners();
  }

  void clearSearch() {
    _searchQuery = '';
    notifyListeners();
  }

  void setCategoryFilter(String category) {
    _categoryFilter = category;
    notifyListeners();
  }

  void clearCategoryFilter() {
    _categoryFilter = 'all';
    notifyListeners();
  }

  void previousMonth() {
    _currentMonth = DateTime(_currentMonth.year, _currentMonth.month - 1);
    load();
  }

  void nextMonth() {
    _currentMonth = DateTime(_currentMonth.year, _currentMonth.month + 1);
    load();
  }

  void jumpToToday() {
    _selectedDate = DateTime.now();
    _currentMonth = DateTime(_selectedDate.year, _selectedDate.month);
    load();
  }

  List<CalendarEvent> eventsForDay(DateTime day) =>
      filteredEvents.where((e) => _occursOnDay(e, day)).toList();

  bool _occursOnDay(CalendarEvent e, DateTime day) {
    if (e.date.year == day.year &&
        e.date.month == day.month &&
        e.date.day == day.day) {
      return true;
    }
    final rec = e.recurrence;
    switch (rec) {
      case 'daily':
      case 'weekly':
      case 'monthly':
        break;
      default:
        return false;
    }
    final start = DateTime.utc(e.date.year, e.date.month, e.date.day);
    final target = DateTime.utc(day.year, day.month, day.day);
    if (target.isBefore(start)) return false;
    final end = e.recurrenceEnd;
    if (end != null &&
        target.isAfter(DateTime.utc(end.year, end.month, end.day))) {
      return false;
    }
    final diff = target.difference(start).inDays;
    return switch (rec) {
      'daily' => true,
      'weekly' => diff % 7 == 0,
      'monthly' => day.day == e.date.day,
      _ => false,
    };
  }

  Future<void> load() async {
    _loading = true;
    _error = null;
    notifyListeners();
    try {
      final db = await AppDatabase.instance.database;
      // Load all events so search, agenda, and cross-month views work.
      // Personal datasets are small (<1k rows) so this is faster than
      // per-month queries and prevents stale-filter UX bugs.
      final maps = await db.query('calendar_events', orderBy: 'date, time');
      _events = maps.map((m) => CalendarEvent.fromMap(m)).toList();
      _everLoaded = true;
    } catch (e) {
      _error = 'Failed to load events';
    }
    _loading = false;
    notifyListeners();
  }

  /// Everything from today on, for the Agenda ("Upcoming") view: one-off
  /// events on their date, and each occurrence of a repeating event over the
  /// next [recurringDays] days. It used to list every event ever created,
  /// past ones included, and a repeating event only once on its start date.
  List<({DateTime date, CalendarEvent event})> upcomingOccurrences({
    int recurringDays = 30,
  }) {
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final out = <({DateTime date, CalendarEvent event})>[];
    for (final e in filteredEvents) {
      if (e.recurrence == 'none') {
        final d = DateTime(e.date.year, e.date.month, e.date.day);
        if (!d.isBefore(today)) out.add((date: d, event: e));
        continue;
      }
      for (var i = 0; i < recurringDays; i++) {
        final d = DateTime(today.year, today.month, today.day + i);
        if (_occursOnDay(e, d)) out.add((date: d, event: e));
      }
    }
    out.sort((a, b) {
      final byDate = a.date.compareTo(b.date);
      if (byDate != 0) return byDate;
      // All-day events first, then by time of day.
      return (a.event.time ?? '').compareTo(b.event.time ?? '');
    });
    return out;
  }

  /// Events with any occurrence in the current visible month — used by month grid.
  List<CalendarEvent> get monthEvents {
    final first = DateTime(_currentMonth.year, _currentMonth.month, 1);
    final daysInMonth =
        DateTime(_currentMonth.year, _currentMonth.month + 1, 0).day;
    bool hasOccurrence(CalendarEvent e) {
      for (int i = 0; i < daysInMonth; i++) {
        if (_occursOnDay(e, DateTime(first.year, first.month, i + 1))) {
          return true;
        }
      }
      return false;
    }

    return filteredEvents.where(hasOccurrence).toList();
  }

  Future<void> _scheduleAllFutureEvents() async {
    final ns = _notificationService;
    if (ns == null) return;
    try {
      final db = await AppDatabase.instance.database;
      final todayStr = DateFormat('yyyy-MM-dd').format(DateTime.now());
      final maps = await db.query(
        'calendar_events',
        where: 'date >= ?',
        whereArgs: [todayStr],
      );
      final futureEvents = maps.map((m) => CalendarEvent.fromMap(m)).toList();
      for (final event in futureEvents) {
        await _scheduleEventNotification(event);
      }
    } catch (_) {}
  }

  Future<void> _scheduleEventNotification(CalendarEvent event) async {
    final ns = _notificationService;
    if (ns == null || event.id == null) return;

    try {
      final prefs = await SharedPreferences.getInstance();
      final enabled = prefs.getBool('event_reminders_enabled') ?? true;
      final masterEnabled = prefs.getBool('notifications_enabled') ?? true;
      if (!enabled || !masterEnabled) return;
    } catch (_) {}

    DateTime? alertTime;
    if (event.time != null) {
      final parts = event.time!.split(':');
      if (parts.length != 2) return;
      final hour = int.tryParse(parts[0]);
      final minute = int.tryParse(parts[1]);
      if (hour == null || minute == null) return;
      alertTime = DateTime(
        event.date.year,
        event.date.month,
        event.date.day,
        hour,
        minute,
      );
    } else {
      alertTime = DateTime(
        event.date.year,
        event.date.month,
        event.date.day,
        9,
        0,
      );
    }

    final scheduled = tz.TZDateTime.from(alertTime, tz.local);
    if (scheduled.isBefore(tz.TZDateTime.now(tz.local))) return;
    final recurrenceComponents = switch (event.recurrence) {
      'daily' => DateTimeComponents.time,
      'weekly' => DateTimeComponents.dayOfWeekAndTime,
      'monthly' => DateTimeComponents.dayOfMonthAndTime,
      _ => null,
    };

    try {
      await ns.zonedSchedule(
        10000 + event.id!,
        'Event Alert: ${event.title}',
        event.notes.isEmpty ? 'Calendar Event Today' : event.notes,
        scheduled,
        NotificationService.eventDetails,
        matchDateTimeComponents: recurrenceComponents,
      );
    } catch (_) {}
  }

  void _cancelEventNotification(int id) {
    _notificationService?.cancel(10000 + id);
  }

  Future<void> save(CalendarEvent event) async {
    try {
      final db = await AppDatabase.instance.database;
      if (event.id == null) {
        final id = await db.insert(
          'calendar_events',
          event.toMap()..remove('id'),
        );
        await _scheduleEventNotification(event.copyWith(id: id));
      } else {
        final updated = await db.update(
          'calendar_events',
          event.toMap(),
          where: 'id = ?',
          whereArgs: [event.id],
        );
        if (updated == 0 && event.id != null) {
          await db.insert(
            'calendar_events',
            event.toMap(),
            conflictAlgorithm: ConflictAlgorithm.replace,
          );
        }
        _cancelEventNotification(event.id!);
        await _scheduleEventNotification(event);
      }
    } catch (e) {
      _error = 'Failed to save event';
      notifyListeners();
      return;
    }
    await load();
  }

  Future<void> delete(int id) async {
    try {
      final db = await AppDatabase.instance.database;
      await db.delete('calendar_events', where: 'id = ?', whereArgs: [id]);
      _cancelEventNotification(id);
    } catch (e) {
      _error = 'Failed to delete event';
      notifyListeners();
      return;
    }
    await load();
  }
}

class CalendarScreen extends StatefulWidget {
  const CalendarScreen({super.key});

  @override
  State<CalendarScreen> createState() => _CalendarScreenState();
}

class _CalendarScreenState extends State<CalendarScreen> {
  bool _showSearch = false;
  CalendarViewMode _viewMode = CalendarViewMode.month;
  final _searchController = TextEditingController();

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final provider = context.watch<CalendarProvider>();
    final isTodaySelected = DateUtils.isSameDay(
      provider.selectedDate,
      DateTime.now(),
    );

    return Scaffold(
      appBar: AppBar(
        centerTitle: true,
        title:
            _showSearch
                ? TextField(
                  controller: _searchController,
                  autofocus: true,
                  style: theme.textTheme.bodyLarge,
                  decoration: const InputDecoration(
                    hintText: 'Search events...',
                    border: InputBorder.none,
                  ),
                  onChanged: (v) => provider.setSearchQuery(v),
                )
                : const Text(
                  'Calendar',
                  style: TextStyle(fontWeight: FontWeight.bold),
                ),
        actions: [
          if (!_showSearch && !isTodaySelected)
            Padding(
              padding: const EdgeInsets.only(right: 4),
              child: ActionChip(
                avatar: Icon(
                  Icons.today_rounded,
                  size: 16,
                  color: theme.colorScheme.primary,
                ),
                label: const Text('Today'),
                visualDensity: VisualDensity.compact,
                labelStyle: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                  color: theme.colorScheme.primary,
                ),
                backgroundColor: theme.colorScheme.primaryContainer.withValues(
                  alpha: 0.4,
                ),
                side: BorderSide.none,
                onPressed: () {
                  HapticFeedback.lightImpact();
                  provider.jumpToToday();
                },
              ),
            ),
          IconButton(
            icon: Icon(
              _showSearch ? Icons.close_rounded : Icons.search_rounded,
            ),
            tooltip: _showSearch ? 'Close search' : 'Search events',
            onPressed: () {
              HapticFeedback.selectionClick();
              setState(() {
                _showSearch = !_showSearch;
                if (!_showSearch) {
                  _searchController.clear();
                  provider.clearSearch();
                }
              });
            },
          ),
          if (!_showSearch)
            PopupMenuButton<String>(
              icon: const Icon(Icons.filter_list_rounded),
              tooltip: 'Filter by category',
              onSelected: (v) {
                HapticFeedback.selectionClick();
                provider.setCategoryFilter(v);
              },
              itemBuilder: (ctx) {
                final cats = ['all', ..._calendarCategories];
                final current = provider.categoryFilter;
                return cats
                    .map(
                      (c) => PopupMenuItem(
                        value: c,
                        child: Row(
                          children: [
                            if (c == current)
                              Icon(
                                Icons.check_circle_rounded,
                                size: 18,
                                color: theme.colorScheme.primary,
                              )
                            else
                              const SizedBox(width: 18),
                            const SizedBox(width: 8),
                            if (c != 'all')
                              Container(
                                width: 10,
                                height: 10,
                                margin: const EdgeInsets.only(right: 8),
                                decoration: BoxDecoration(
                                  color: _categoryColor(c, theme),
                                  shape: BoxShape.circle,
                                ),
                              ),
                            Text(
                              c == 'all' ? 'All Categories' : c,
                              style: TextStyle(
                                fontWeight:
                                    c == current
                                        ? FontWeight.bold
                                        : FontWeight.normal,
                              ),
                            ),
                          ],
                        ),
                      ),
                    )
                    .toList();
              },
            ),
        ],
      ),
      body: Consumer2<CalendarProvider, SettingsProvider>(
        builder: (context, provider, settings, _) {
          final weekStartsMonday = settings.weekStartsMonday;

          if (provider.error != null) {
            return Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    Icons.error_outline_rounded,
                    size: 56,
                    color: theme.colorScheme.error,
                  ),
                  const SizedBox(height: 12),
                  Text(
                    provider.error!,
                    style: TextStyle(
                      color: theme.colorScheme.error,
                      fontSize: 16,
                    ),
                  ),
                  const SizedBox(height: 16),
                  FilledButton.tonalIcon(
                    onPressed: () {
                      HapticFeedback.lightImpact();
                      provider.load();
                    },
                    icon: const Icon(Icons.refresh_rounded, size: 18),
                    label: const Text('Retry'),
                  ),
                ],
              ),
            );
          }

          if (provider.loading && !provider.everLoaded) {
            return const Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  CircularProgressIndicator(strokeWidth: 3),
                  SizedBox(height: 16),
                  Text(
                    'Loading calendar...',
                    style: TextStyle(fontWeight: FontWeight.w500),
                  ),
                ],
              ),
            );
          }

          return Column(
            children: [
              if (provider.loading) const LinearProgressIndicator(minHeight: 2),
              if (provider.searchQuery.isNotEmpty ||
                  provider.categoryFilter != 'all')
                AnimatedContainer(
                  duration: const Duration(milliseconds: 200),
                  width: double.infinity,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 8,
                  ),
                  color: theme.colorScheme.primaryContainer.withValues(
                    alpha: 0.3,
                  ),
                  child: Row(
                    children: [
                      Icon(
                        provider.searchQuery.isNotEmpty
                            ? Icons.search_rounded
                            : Icons.filter_alt_rounded,
                        size: 16,
                        color: theme.colorScheme.primary,
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          provider.searchQuery.isNotEmpty
                              ? 'Search: "${provider.searchQuery}"'
                              : 'Filter: ${provider.categoryFilter}',
                          style: theme.textTheme.bodySmall?.copyWith(
                            color: theme.colorScheme.onPrimaryContainer,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                      IconButton(
                        icon: Icon(
                          Icons.cancel_rounded,
                          size: 20,
                          color: theme.colorScheme.primary,
                        ),
                        tooltip: 'Clear filters',
                        constraints: const BoxConstraints(
                          minWidth: 48,
                          minHeight: 48,
                        ),
                        onPressed: () {
                          HapticFeedback.selectionClick();
                          provider.clearSearch();
                          provider.clearCategoryFilter();
                          _searchController.clear();
                          setState(() => _showSearch = false);
                        },
                      ),
                    ],
                  ),
                ),

              // Mode View Selector Pills
              Padding(
                padding: const EdgeInsets.symmetric(
                  horizontal: 16,
                  vertical: 6,
                ),
                child: Container(
                  height: 48,
                  decoration: BoxDecoration(
                    color: theme.colorScheme.surfaceContainerHighest.withValues(
                      alpha: 0.5,
                    ),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Row(
                    // Stretch so each pill fills the 48dp bar; centred, their
                    // tap targets were only as tall as their label.
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      _ViewSegmentTab(
                        label: 'Month',
                        icon: Icons.calendar_month_rounded,
                        isSelected: _viewMode == CalendarViewMode.month,
                        onTap: () {
                          HapticFeedback.selectionClick();
                          setState(() => _viewMode = CalendarViewMode.month);
                        },
                      ),
                      _ViewSegmentTab(
                        label: 'Week',
                        icon: Icons.view_week_rounded,
                        isSelected: _viewMode == CalendarViewMode.week,
                        onTap: () {
                          HapticFeedback.selectionClick();
                          setState(() => _viewMode = CalendarViewMode.week);
                        },
                      ),
                      _ViewSegmentTab(
                        label: 'Day',
                        icon: Icons.view_day_rounded,
                        isSelected: _viewMode == CalendarViewMode.day,
                        onTap: () {
                          HapticFeedback.selectionClick();
                          setState(() => _viewMode = CalendarViewMode.day);
                        },
                      ),
                      _ViewSegmentTab(
                        label: 'Agenda',
                        icon: Icons.view_agenda_rounded,
                        isSelected: _viewMode == CalendarViewMode.agenda,
                        onTap: () {
                          HapticFeedback.selectionClick();
                          setState(() => _viewMode = CalendarViewMode.agenda);
                        },
                      ),
                    ],
                  ),
                ),
              ),

              _MonthHeader(provider: provider, viewMode: _viewMode),

              Expanded(
                child: GestureDetector(
                  onHorizontalDragEnd: (details) {
                    final dx = details.velocity.pixelsPerSecond.dx;
                    if (dx.abs() < 250) return;
                    _handleSwipeNavigation(provider, dx < 0);
                  },
                  child: AnimatedSwitcher(
                    duration: const Duration(milliseconds: 250),
                    transitionBuilder: (child, animation) {
                      return FadeTransition(
                        opacity: animation,
                        child: ScaleTransition(
                          scale: Tween<double>(
                            begin: 0.98,
                            end: 1.0,
                          ).animate(animation),
                          child: child,
                        ),
                      );
                    },
                    child: switch (_viewMode) {
                      CalendarViewMode.month => _MonthViewContent(
                        key: const ValueKey('month_view'),
                        provider: provider,
                        weekStartsMonday: weekStartsMonday,
                      ),
                      CalendarViewMode.week => _WeekViewContent(
                        key: const ValueKey('week_view'),
                        provider: provider,
                        weekStartsMonday: weekStartsMonday,
                      ),
                      CalendarViewMode.day => _DayViewContent(
                        key: const ValueKey('day_view'),
                        provider: provider,
                      ),
                      CalendarViewMode.agenda => _AgendaViewContent(
                        key: const ValueKey('agenda_view'),
                        provider: provider,
                      ),
                    },
                  ),
                ),
              ),
            ],
          );
        },
      ),
      floatingActionButton: FloatingActionButton.extended(
        heroTag: 'calendar_fab',
        tooltip: 'Add new event',
        elevation: 4,
        icon: const Icon(Icons.add_rounded),
        label: const Text(
          'New Event',
          style: TextStyle(fontWeight: FontWeight.bold),
        ),
        onPressed: () {
          HapticFeedback.mediumImpact();
          _showEventEditor(context, selectedDate: provider.selectedDate);
        },
      ),
    );
  }

  void _handleSwipeNavigation(CalendarProvider provider, bool forward) {
    HapticFeedback.selectionClick();
    switch (_viewMode) {
      case CalendarViewMode.month:
        if (forward) {
          provider.nextMonth();
        } else {
          provider.previousMonth();
        }
      case CalendarViewMode.week:
        final delta = Duration(days: forward ? 7 : -7);
        provider.setSelectedDate(provider.selectedDate.add(delta));
      case CalendarViewMode.day:
        final delta = Duration(days: forward ? 1 : -1);
        provider.setSelectedDate(provider.selectedDate.add(delta));
      case CalendarViewMode.agenda:
        break;
    }
  }

  void _showEventEditor(
    BuildContext context, {
    CalendarEvent? event,
    DateTime? selectedDate,
  }) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: Colors.transparent,
      // These sheets draw their own handle; the theme's would float
      // above the transparent sheet as a second one.
      showDragHandle: false,
      builder: (_) => EventEditor(event: event, selectedDate: selectedDate),
    );
  }
}

class _ViewSegmentTab extends StatelessWidget {
  final String label;
  final IconData icon;
  final bool isSelected;
  final VoidCallback onTap;

  const _ViewSegmentTab({
    required this.label,
    required this.icon,
    required this.isSelected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Expanded(
      child: GestureDetector(
        onTap: onTap,
        behavior: HitTestBehavior.opaque,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 200),
          margin: const EdgeInsets.symmetric(vertical: 2, horizontal: 2),
          decoration: BoxDecoration(
            color: isSelected ? theme.colorScheme.primary : Colors.transparent,
            borderRadius: BorderRadius.circular(17),
            boxShadow:
                isSelected
                    ? [
                      BoxShadow(
                        color: theme.colorScheme.primary.withValues(alpha: 0.3),
                        blurRadius: 4,
                        offset: const Offset(0, 2),
                      ),
                    ]
                    : null,
          ),
          child: FittedBox(
            fit: BoxFit.scaleDown,
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(
                  icon,
                  size: 15,
                  color:
                      isSelected
                          ? theme.colorScheme.onPrimary
                          : theme.colorScheme.onSurfaceVariant,
                ),
                const SizedBox(width: 4),
                Text(
                  label,
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: isSelected ? FontWeight.bold : FontWeight.w500,
                    color:
                        isSelected
                            ? theme.colorScheme.onPrimary
                            : theme.colorScheme.onSurfaceVariant,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _MonthHeader extends StatelessWidget {
  final CalendarProvider provider;
  final CalendarViewMode viewMode;
  const _MonthHeader({required this.provider, required this.viewMode});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Expanded(
            child:
                viewMode == CalendarViewMode.agenda
                    ? Text(
                      'Upcoming',
                      style: theme.textTheme.titleLarge?.copyWith(
                        fontWeight: FontWeight.bold,
                        letterSpacing: -0.5,
                      ),
                      overflow: TextOverflow.ellipsis,
                    )
                    : Text(
                      DateFormat('MMMM yyyy').format(provider.currentMonth),
                      style: theme.textTheme.titleLarge?.copyWith(
                        fontWeight: FontWeight.bold,
                        letterSpacing: -0.5,
                      ),
                      overflow: TextOverflow.ellipsis,
                    ),
          ),
          if (viewMode != CalendarViewMode.agenda)
            Row(
              children: [
                IconButton.filledTonal(
                  icon: const Icon(Icons.chevron_left_rounded, size: 22),
                  tooltip: switch (viewMode) {
                    CalendarViewMode.day => 'Previous day',
                    CalendarViewMode.week => 'Previous week',
                    _ => 'Previous month',
                  },
                  style: const ButtonStyle(
                    minimumSize: WidgetStatePropertyAll(Size(48, 48)),
                  ),
                  onPressed: () {
                    HapticFeedback.lightImpact();
                    switch (viewMode) {
                      case CalendarViewMode.day:
                        provider.setSelectedDate(
                          provider.selectedDate.subtract(
                            const Duration(days: 1),
                          ),
                        );
                      case CalendarViewMode.week:
                        provider.setSelectedDate(
                          provider.selectedDate.subtract(
                            const Duration(days: 7),
                          ),
                        );
                      default:
                        provider.previousMonth();
                    }
                  },
                ),
                const SizedBox(width: 8),
                IconButton.filledTonal(
                  icon: const Icon(Icons.chevron_right_rounded, size: 22),
                  tooltip: switch (viewMode) {
                    CalendarViewMode.day => 'Next day',
                    CalendarViewMode.week => 'Next week',
                    _ => 'Next month',
                  },
                  style: const ButtonStyle(
                    minimumSize: WidgetStatePropertyAll(Size(48, 48)),
                  ),
                  onPressed: () {
                    HapticFeedback.lightImpact();
                    switch (viewMode) {
                      case CalendarViewMode.day:
                        provider.setSelectedDate(
                          provider.selectedDate.add(const Duration(days: 1)),
                        );
                      case CalendarViewMode.week:
                        provider.setSelectedDate(
                          provider.selectedDate.add(const Duration(days: 7)),
                        );
                      default:
                        provider.nextMonth();
                    }
                  },
                ),
              ],
            ),
        ],
      ),
    );
  }
}

class _DayNamesHeader extends StatelessWidget {
  final bool weekStartsMonday;
  const _DayNamesHeader({required this.weekStartsMonday});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final days =
        weekStartsMonday
            ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
            : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        children:
            days.map((d) {
              final isWeekend = d == 'Sat' || d == 'Sun';
              return Expanded(
                child: Center(
                  child: Text(
                    d,
                    style: theme.textTheme.bodySmall?.copyWith(
                      fontWeight: FontWeight.bold,
                      color:
                          isWeekend
                              ? theme.colorScheme.primary
                              : theme.colorScheme.onSurfaceVariant,
                    ),
                  ),
                ),
              );
            }).toList(),
      ),
    );
  }
}

class _MonthViewContent extends StatelessWidget {
  final CalendarProvider provider;
  final bool weekStartsMonday;

  const _MonthViewContent({
    super.key,
    required this.provider,
    required this.weekStartsMonday,
  });

  @override
  Widget build(BuildContext context) {
    final selectedEvents = provider.eventsForDay(provider.selectedDate);

    return LayoutBuilder(
      builder: (context, constraints) {
        // Side by side only when there is real width for both halves. A
        // phone with large text or a short screen can be wider than tall
        // here, and splitting 360dp in two squashed the grid and the list.
        final isLandscape =
            constraints.maxWidth >= 560 &&
            constraints.maxWidth > constraints.maxHeight;
        final agenda = _AgendaTimelineList(
          date: provider.selectedDate,
          events: selectedEvents,
          provider: provider,
        );

        if (isLandscape) {
          // Short and wide: the month grid would be taller than the pane, so
          // sit it beside the agenda and cap it to the height on offer.
          return Row(
            children: [
              Expanded(
                flex: 5,
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    _DayNamesHeader(weekStartsMonday: weekStartsMonday),
                    Flexible(
                      child: _MonthGrid(
                        provider: provider,
                        weekStartsMonday: weekStartsMonday,
                        maxHeight: constraints.maxHeight - 44,
                      ),
                    ),
                  ],
                ),
              ),
              const VerticalDivider(width: 1, indent: 8, endIndent: 8),
              Expanded(flex: 5, child: agenda),
            ],
          );
        }

        return Column(
          children: [
            _DayNamesHeader(weekStartsMonday: weekStartsMonday),
            _MonthGrid(
              provider: provider,
              weekStartsMonday: weekStartsMonday,
              maxHeight: constraints.maxHeight * 0.62,
            ),
            const Divider(height: 1, indent: 16, endIndent: 16),
            Expanded(child: agenda),
          ],
        );
      },
    );
  }
}

class _MonthGrid extends StatelessWidget {
  final CalendarProvider provider;
  final bool weekStartsMonday;
  final double? maxHeight;
  const _MonthGrid({
    required this.provider,
    this.weekStartsMonday = true,
    this.maxHeight,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final currentMonth = provider.currentMonth;
    final first = DateTime(currentMonth.year, currentMonth.month, 1);
    final daysInMonth =
        DateTime(currentMonth.year, currentMonth.month + 1, 0).day;
    final prevMonthDays =
        DateTime(currentMonth.year, currentMonth.month, 0).day;

    final startWeekday =
        weekStartsMonday
            ? first.weekday
            : ((first.weekday == 7) ? 1 : first.weekday + 1);

    final leadingDaysCount = startWeekday - 1;
    final totalCells = ((leadingDaysCount + daysInMonth) / 7.0).ceil() * 7;
    final today = DateTime.now();

    final cells = <Widget>[];

    // Leading days from previous month
    for (int i = leadingDaysCount - 1; i >= 0; i--) {
      final dayNum = prevMonthDays - i;
      final date = DateTime(currentMonth.year, currentMonth.month - 1, dayNum);
      cells.add(
        _buildDayCell(
          context,
          theme,
          date,
          dayNum,
          isCurrentMonth: false,
          today: today,
        ),
      );
    }

    // Days in current month
    for (int day = 1; day <= daysInMonth; day++) {
      final date = DateTime(currentMonth.year, currentMonth.month, day);
      cells.add(
        _buildDayCell(
          context,
          theme,
          date,
          day,
          isCurrentMonth: true,
          today: today,
        ),
      );
    }

    // Trailing days for next month
    final trailingDaysCount = totalCells - cells.length;
    for (int day = 1; day <= trailingDaysCount; day++) {
      final date = DateTime(currentMonth.year, currentMonth.month + 1, day);
      cells.add(
        _buildDayCell(
          context,
          theme,
          date,
          day,
          isCurrentMonth: false,
          today: today,
        ),
      );
    }

    final rows = totalCells / 7;

    return LayoutBuilder(
      builder: (context, constraints) {
        final width = constraints.maxWidth;
        // Square cells, but no taller than 48dp a row, so the day's events
        // below the grid get more of the screen.
        var height = width * rows / 7;
        if (height > rows * 48.0) height = rows * 48.0;
        final cap = [
          if (maxHeight != null) maxHeight!,
          if (constraints.hasBoundedHeight) constraints.maxHeight,
        ];
        for (final limit in cap) {
          if (limit > 0 && height > limit) height = limit;
        }
        return SizedBox(
          height: height,
          child: GridView.count(
            physics: const NeverScrollableScrollPhysics(),
            crossAxisCount: 7,
            childAspectRatio: (width / 7) / (height / rows),
            children: cells,
          ),
        );
      },
    );
  }

  Widget _buildDayCell(
    BuildContext context,
    ThemeData theme,
    DateTime date,
    int day, {
    required bool isCurrentMonth,
    required DateTime today,
  }) {
    final events = provider.eventsForDay(date);
    final hasEvent = events.isNotEmpty;
    final isToday = DateUtils.isSameDay(date, today);
    final isSelected = DateUtils.isSameDay(date, provider.selectedDate);

    return Semantics(
      button: true,
      selected: isSelected,
      label:
          '${DateFormat('EEEE, MMMM d').format(date)}${hasEvent ? ', ${events.length} events' : ''}',
      child: GestureDetector(
        onTap: () {
          HapticFeedback.lightImpact();
          provider.setSelectedDate(date);
        },
        behavior: HitTestBehavior.opaque,
        child: LayoutBuilder(
          builder: (context, constraints) {
            // Size the date circle and the event dots against the height the
            // grid actually hands this cell, so squat cells (landscape, small
            // screens, six-row months) stay inside their bounds.
            // 3px of Container margin, plus a pixel of slack so sub-pixel
            // rounding cannot push the content past the cell.
            final double inner = (constraints.maxHeight - 4).clamp(
              0.0,
              double.infinity,
            );
            final double dotStripHeight = inner >= 26 ? 5.0 : 0.0;
            final double dotGap = dotStripHeight > 0 ? 2.0 : 0.0;
            final double circleBudget = (inner - dotStripHeight - dotGap).clamp(
              0.0,
              double.infinity,
            );
            final double circleSize = (constraints.maxHeight * 0.62)
                .clamp(16.0, 32.0)
                .clamp(0.0, circleBudget);
            final double fontSize = (circleSize * 0.45).clamp(9.0, 14.0);
            return Container(
              margin: const EdgeInsets.all(1.5),
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(16),
                border:
                    isSelected
                        ? Border.all(color: theme.colorScheme.primary, width: 2)
                        : null,
              ),
              child: Center(
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        width: circleSize,
                        height: circleSize,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color:
                              isToday
                                  ? theme.colorScheme.primary
                                  : (isSelected
                                      ? theme.colorScheme.primaryContainer
                                      : Colors.transparent),
                          boxShadow:
                              isToday
                                  ? [
                                    BoxShadow(
                                      color: theme.colorScheme.primary
                                          .withValues(alpha: 0.38),
                                      blurRadius: 6,
                                      spreadRadius: 1,
                                    ),
                                  ]
                                  : null,
                        ),
                        child: Center(
                          child: Text(
                            '$day',
                            style: TextStyle(
                              fontSize: fontSize,
                              fontWeight:
                                  (isToday || isSelected)
                                      ? FontWeight.bold
                                      : FontWeight.w500,
                              color:
                                  isToday
                                      ? theme.colorScheme.onPrimary
                                      : (isCurrentMonth
                                          ? theme.colorScheme.onSurface
                                          // Days spilling in from the
                                          // neighbouring months read as
                                          // secondary, not as this month.
                                          : theme.colorScheme.onSurface
                                              .withValues(alpha: 0.38)),
                            ),
                          ),
                        ),
                      ),
                      SizedBox(height: dotGap),
                      SizedBox(
                        height: dotStripHeight,
                        child:
                            hasEvent
                                ? Row(
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    ...events
                                        .take(3)
                                        .map(
                                          (e) => Container(
                                            width: 4.5,
                                            height: 4.5,
                                            margin: const EdgeInsets.symmetric(
                                              horizontal: 1,
                                            ),
                                            decoration: BoxDecoration(
                                              color:
                                                  isCurrentMonth
                                                      ? _categoryColor(
                                                        e.category,
                                                        theme,
                                                      )
                                                      : _categoryColor(
                                                        e.category,
                                                        theme,
                                                      ).withValues(alpha: 0.4),
                                              shape: BoxShape.circle,
                                            ),
                                          ),
                                        ),
                                    if (events.length > 3)
                                      Container(
                                        width: 4,
                                        height: 4,
                                        margin: const EdgeInsets.only(left: 1),
                                        decoration: BoxDecoration(
                                          color: theme.colorScheme.primary,
                                          shape: BoxShape.circle,
                                        ),
                                      ),
                                  ],
                                )
                                : const SizedBox(),
                      ),
                    ],
                  ),
                ),
              ),
            );
          },
        ),
      ),
    );
  }
}

class _WeekViewContent extends StatelessWidget {
  final CalendarProvider provider;
  final bool weekStartsMonday;

  const _WeekViewContent({
    super.key,
    required this.provider,
    required this.weekStartsMonday,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final selected = provider.selectedDate;

    final startOfWeek = selected.subtract(
      Duration(
        days:
            weekStartsMonday ? (selected.weekday - 1) : (selected.weekday % 7),
      ),
    );

    final weekDays = List.generate(
      7,
      (i) => startOfWeek.add(Duration(days: i)),
    );

    final dayEvents = provider.eventsForDay(selected);

    return Column(
      children: [
        // 7-day strip
        Container(
          padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 8),
          color: theme.colorScheme.surfaceContainerLow,
          child: Row(
            children:
                weekDays.map((date) {
                  final isSelected = DateUtils.isSameDay(date, selected);
                  final isToday = DateUtils.isSameDay(date, DateTime.now());
                  final cellEvents = provider.eventsForDay(date);
                  final hasEvents = cellEvents.isNotEmpty;

                  return Expanded(
                    child: GestureDetector(
                      onTap: () {
                        HapticFeedback.lightImpact();
                        provider.setSelectedDate(date);
                      },
                      child: Container(
                        padding: const EdgeInsets.symmetric(vertical: 8),
                        decoration: BoxDecoration(
                          color:
                              isSelected
                                  ? theme.colorScheme.primary
                                  : (isToday
                                      ? theme.colorScheme.primaryContainer
                                          .withValues(alpha: 0.5)
                                      : Colors.transparent),
                          borderRadius: BorderRadius.circular(
                            AppTheme.buttonRadius,
                          ),
                        ),
                        child: Column(
                          children: [
                            Text(
                              DateFormat('E').format(date),
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                                color:
                                    isSelected
                                        ? theme.colorScheme.onPrimary
                                        : theme.colorScheme.onSurfaceVariant,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              '${date.day}',
                              style: TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.bold,
                                color:
                                    isSelected
                                        ? theme.colorScheme.onPrimary
                                        : theme.colorScheme.onSurface,
                              ),
                            ),
                            const SizedBox(height: 4),
                            SizedBox(
                              height: 4.5,
                              child:
                                  hasEvents
                                      ? Row(
                                        mainAxisAlignment:
                                            MainAxisAlignment.center,
                                        mainAxisSize: MainAxisSize.min,
                                        children:
                                            cellEvents.take(3).map((e) {
                                              return Container(
                                                width: 4.5,
                                                height: 4.5,
                                                margin:
                                                    const EdgeInsets.symmetric(
                                                      horizontal: 1,
                                                    ),
                                                decoration: BoxDecoration(
                                                  color:
                                                      isSelected
                                                          ? theme
                                                              .colorScheme
                                                              .onPrimary
                                                          : _categoryColor(
                                                            e.category,
                                                            theme,
                                                          ),
                                                  shape: BoxShape.circle,
                                                ),
                                              );
                                            }).toList(),
                                      )
                                      : null,
                            ),
                          ],
                        ),
                      ),
                    ),
                  );
                }).toList(),
          ),
        ),
        Expanded(
          child: _AgendaTimelineList(
            date: selected,
            events: dayEvents,
            provider: provider,
          ),
        ),
      ],
    );
  }
}

class _DayViewContent extends StatefulWidget {
  final CalendarProvider provider;
  const _DayViewContent({super.key, required this.provider});

  @override
  State<_DayViewContent> createState() => _DayViewContentState();
}

class _DayViewContentState extends State<_DayViewContent> {
  static const double _hourRowExtent = 56.0;
  late final ScrollController _scrollController;

  @override
  void initState() {
    super.initState();
    final startHour = ((DateTime.now().hour - 1).clamp(0, 23)).toDouble();
    _scrollController = ScrollController(
      initialScrollOffset: startHour * _hourRowExtent,
    );
  }

  @override
  void dispose() {
    _scrollController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final day = widget.provider.selectedDate;
    final events = widget.provider.eventsForDay(day);
    final allDayEvents = events.where((e) => e.time == null).toList();
    final timedEvents = events.where((e) => e.time != null).toList();
    final now = DateTime.now();
    final viewingToday = DateUtils.isSameDay(day, now);

    return Column(
      children: [
        Container(
          padding: const EdgeInsets.all(12),
          color: theme.colorScheme.surfaceContainerLowest,
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                Icons.event_rounded,
                color: theme.colorScheme.primary,
                size: 20,
              ),
              const SizedBox(width: 8),
              Flexible(
                child: Text(
                  DateFormat('EEEE, MMMM d, yyyy').format(day),
                  style: theme.textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.bold,
                  ),
                  overflow: TextOverflow.ellipsis,
                  maxLines: 1,
                ),
              ),
            ],
          ),
        ),
        if (allDayEvents.isNotEmpty)
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 8, 12, 4),
            child: Card(
              elevation: 0,
              margin: EdgeInsets.zero,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(AppTheme.cardRadius),
                side: BorderSide(
                  color: theme.colorScheme.outlineVariant.withValues(
                    alpha: 0.4,
                  ),
                ),
              ),
              color: theme.colorScheme.surfaceContainerLow,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Padding(
                    padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
                    child: Row(
                      children: [
                        Icon(
                          Icons.event_rounded,
                          size: 14,
                          color: theme.colorScheme.outline,
                        ),
                        const SizedBox(width: 6),
                        Text(
                          'All-day',
                          style: theme.textTheme.bodySmall?.copyWith(
                            fontWeight: FontWeight.bold,
                            color: theme.colorScheme.outline,
                          ),
                        ),
                      ],
                    ),
                  ),
                  ...allDayEvents.map((e) {
                    final catColor = _categoryColor(e.category, theme);
                    return ListTile(
                      dense: true,
                      leading: Icon(_categoryIcon(e.category), color: catColor),
                      title: Text(
                        e.title,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(fontWeight: FontWeight.bold),
                      ),
                      subtitle: Text(e.category),
                      onTap: () {
                        HapticFeedback.selectionClick();
                        showModalBottomSheet(
                          context: context,
                          isScrollControlled: true,
                          useSafeArea: true,
                          backgroundColor: Colors.transparent,
                          // These sheets draw their own handle; the theme's would float
                          // above the transparent sheet as a second one.
                          showDragHandle: false,
                          builder: (_) => EventEditor(event: e),
                        );
                      },
                    );
                  }),
                  const SizedBox(height: 4),
                ],
              ),
            ),
          ),
        Expanded(
          child: ListView.builder(
            controller: _scrollController,
            itemCount: 24,
            // Reserve room for the extended FAB floating over this list.
            padding: const EdgeInsets.fromLTRB(0, 8, 0, 96),
            itemBuilder: (context, hour) {
              final hourFormatted = TimeOfDay(
                hour: hour,
                minute: 0,
              ).format(context);
              final hourEvents =
                  timedEvents.where((e) {
                    final h = int.tryParse(e.time!.split(':')[0]);
                    return h == hour;
                  }).toList();

              return Container(
                constraints: const BoxConstraints(minHeight: 56),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    SizedBox(
                      width: 60,
                      child: Text(
                        hourFormatted,
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          fontSize: 12,
                          color: theme.colorScheme.outline,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ),
                    Expanded(
                      child: Stack(
                        clipBehavior: Clip.none,
                        children: [
                          ConstrainedBox(
                            constraints: const BoxConstraints(
                              minHeight: _hourRowExtent,
                            ),
                            child: Container(
                              decoration: BoxDecoration(
                                border: Border(
                                  top: BorderSide(
                                    color: theme.colorScheme.outlineVariant
                                        .withValues(alpha: 0.5),
                                  ),
                                ),
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children:
                                    hourEvents.map((e) {
                                      final catColor = _categoryColor(
                                        e.category,
                                        theme,
                                      );
                                      return Card(
                                        // Opaque tint, no elevation: a
                                        // see-through card let its own shadow
                                        // show through and turned it grey.
                                        elevation: 0,
                                        margin: const EdgeInsets.only(
                                          bottom: 6,
                                          right: 16,
                                          top: 4,
                                        ),
                                        shape: RoundedRectangleBorder(
                                          borderRadius: BorderRadius.circular(
                                            AppTheme.cardRadius,
                                          ),
                                          side: BorderSide(
                                            color: catColor.withValues(
                                              alpha: 0.5,
                                            ),
                                          ),
                                        ),
                                        color: Color.alphaBlend(
                                          catColor.withValues(alpha: 0.12),
                                          theme.colorScheme.surface,
                                        ),
                                        child: ListTile(
                                          dense: true,
                                          leading: Icon(
                                            _categoryIcon(e.category),
                                            color: catColor,
                                          ),
                                          title: Text(
                                            e.title,
                                            maxLines: 2,
                                            overflow: TextOverflow.ellipsis,
                                            style: const TextStyle(
                                              fontWeight: FontWeight.bold,
                                            ),
                                          ),
                                          subtitle: Text(
                                            [
                                              if (e.time != null)
                                                _formatEventTime(
                                                  context,
                                                  e.time,
                                                ),
                                              e.category,
                                            ].join(' · '),
                                          ),
                                          trailing: Row(
                                            mainAxisSize: MainAxisSize.min,
                                            children: [
                                              IconButton(
                                                icon: const Icon(
                                                  Icons.edit_rounded,
                                                  size: 18,
                                                ),
                                                tooltip: 'Edit event',
                                                onPressed: () {
                                                  HapticFeedback.selectionClick();
                                                  showModalBottomSheet(
                                                    context: context,
                                                    isScrollControlled: true,
                                                    useSafeArea: true,
                                                    backgroundColor:
                                                        Colors.transparent,
                                                    builder:
                                                        (_) => EventEditor(
                                                          event: e,
                                                        ),
                                                  );
                                                },
                                              ),
                                              IconButton(
                                                icon: Icon(
                                                  Icons.delete_outline_rounded,
                                                  size: 18,
                                                  color: theme.colorScheme.error
                                                      .withValues(alpha: 0.8),
                                                ),
                                                tooltip: 'Delete event',
                                                onPressed: () {
                                                  HapticFeedback.lightImpact();
                                                  _confirmDeleteEvent(
                                                    context,
                                                    widget.provider,
                                                    e,
                                                  );
                                                },
                                              ),
                                            ],
                                          ),
                                        ),
                                      );
                                    }).toList(),
                              ),
                            ),
                          ),
                          if (viewingToday && hour == now.hour)
                            Positioned(
                              left: 0,
                              right: 16,
                              top: _hourRowExtent * now.minute / 60 - 1,
                              child: Row(
                                children: [
                                  Container(
                                    width: 7,
                                    height: 7,
                                    decoration: BoxDecoration(
                                      color: theme.colorScheme.error,
                                      shape: BoxShape.circle,
                                    ),
                                  ),
                                  Expanded(
                                    child: Container(
                                      height: 2,
                                      color: theme.colorScheme.error,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                        ],
                      ),
                    ),
                  ],
                ),
              );
            },
          ),
        ),
      ],
    );
  }
}

class _AgendaViewContent extends StatelessWidget {
  final CalendarProvider provider;
  const _AgendaViewContent({super.key, required this.provider});

  @override
  Widget build(BuildContext context) {
    final upcoming = provider.upcomingOccurrences();

    if (upcoming.isEmpty) {
      return _EmptyAgendaView(
        date: provider.selectedDate,
        title: 'No upcoming events',
        subtitle: 'Events from today onward will show up here',
        onAdd: () {
          HapticFeedback.mediumImpact();
          showModalBottomSheet(
            context: context,
            isScrollControlled: true,
            useSafeArea: true,
            backgroundColor: Colors.transparent,
            // These sheets draw their own handle; the theme's would float
            // above the transparent sheet as a second one.
            showDragHandle: false,
            builder: (_) => EventEditor(selectedDate: provider.selectedDate),
          );
        },
      );
    }

    return ListView.builder(
      // Reserve room for the extended FAB floating over this list.
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 96),
      itemCount: upcoming.length,
      itemBuilder: (context, index) {
        final item = upcoming[index];
        return _AgendaEventCard(
          event: item.event,
          date: item.date,
          provider: provider,
          showDateHeader:
              index == 0 ||
              !DateUtils.isSameDay(upcoming[index - 1].date, item.date),
        );
      },
    );
  }
}

class _AgendaTimelineList extends StatelessWidget {
  final DateTime date;
  final List<CalendarEvent> events;
  final CalendarProvider provider;

  const _AgendaTimelineList({
    required this.date,
    required this.events,
    required this.provider,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    if (events.isEmpty) {
      return _EmptyAgendaView(
        date: date,
        onAdd: () {
          HapticFeedback.mediumImpact();
          showModalBottomSheet(
            context: context,
            isScrollControlled: true,
            useSafeArea: true,
            backgroundColor: Colors.transparent,
            // These sheets draw their own handle; the theme's would float
            // above the transparent sheet as a second one.
            showDragHandle: false,
            builder: (_) => EventEditor(selectedDate: date),
          );
        },
      );
    }

    return ListView.builder(
      // Reserve room for the extended FAB floating over this list.
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 96),
      itemCount: events.length,
      itemBuilder: (ctx, index) {
        final e = events[index];
        final catColor = _categoryColor(e.category, theme);
        final isLast = index == events.length - 1;

        return IntrinsicHeight(
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Timeline connector node
              SizedBox(
                width: 32,
                child: Column(
                  children: [
                    Container(
                      width: 14,
                      height: 14,
                      margin: const EdgeInsets.only(top: 16),
                      decoration: BoxDecoration(
                        color: catColor,
                        shape: BoxShape.circle,
                        border: Border.all(
                          color: theme.colorScheme.surface,
                          width: 2,
                        ),
                        boxShadow: [
                          BoxShadow(
                            color: catColor.withValues(alpha: 0.4),
                            blurRadius: 4,
                            spreadRadius: 1,
                          ),
                        ],
                      ),
                    ),
                    if (!isLast)
                      Expanded(
                        child: Container(
                          width: 2,
                          color: theme.colorScheme.outlineVariant.withValues(
                            alpha: 0.6,
                          ),
                        ),
                      ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              // Card
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: Dismissible(
                    key: ValueKey('timeline_${e.id}'),
                    direction: DismissDirection.endToStart,
                    background: Container(
                      decoration: BoxDecoration(
                        color: theme.colorScheme.errorContainer,
                        borderRadius: BorderRadius.circular(
                          AppTheme.cardRadius,
                        ),
                      ),
                      alignment: Alignment.centerRight,
                      padding: const EdgeInsets.only(right: 16),
                      child: Icon(
                        Icons.delete_outline,
                        color: theme.colorScheme.onErrorContainer,
                      ),
                    ),
                    onDismissed: (_) {
                      HapticFeedback.lightImpact();
                      provider.delete(e.id!);
                      if (context.mounted) {
                        showActionSnackBar(
                          context,
                          'Event "${e.title}" deleted',
                          actionLabel: 'Undo',
                          onAction: () => provider.save(e),
                        );
                      }
                    },
                    child: Material(
                      color: theme.colorScheme.surfaceContainerLow,
                      borderRadius: BorderRadius.circular(AppTheme.cardRadius),
                      elevation: 0,
                      child: InkWell(
                        borderRadius: BorderRadius.circular(
                          AppTheme.cardRadius,
                        ),
                        onTap: () {
                          HapticFeedback.selectionClick();
                          showModalBottomSheet(
                            context: context,
                            isScrollControlled: true,
                            useSafeArea: true,
                            backgroundColor: Colors.transparent,
                            // These sheets draw their own handle; the theme's would float
                            // above the transparent sheet as a second one.
                            showDragHandle: false,
                            builder: (_) => EventEditor(event: e),
                          );
                        },
                        child: Container(
                          padding: const EdgeInsets.all(14),
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(
                              AppTheme.cardRadius,
                            ),
                            border: Border.all(
                              color: theme.colorScheme.outlineVariant
                                  .withValues(alpha: 0.4),
                            ),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Expanded(
                                    child: Text(
                                      e.title,
                                      maxLines: 2,
                                      overflow: TextOverflow.ellipsis,
                                      style: theme.textTheme.titleMedium
                                          ?.copyWith(
                                            fontWeight: FontWeight.bold,
                                          ),
                                    ),
                                  ),
                                  Flexible(
                                    child: FittedBox(
                                      fit: BoxFit.scaleDown,
                                      child: Container(
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 8,
                                          vertical: 3,
                                        ),
                                        decoration: BoxDecoration(
                                          color: catColor.withValues(
                                            alpha: 0.15,
                                          ),
                                          borderRadius: BorderRadius.circular(
                                            12,
                                          ),
                                        ),
                                        child: Row(
                                          mainAxisSize: MainAxisSize.min,
                                          children: [
                                            Icon(
                                              _categoryIcon(e.category),
                                              size: 12,
                                              color: catColor,
                                            ),
                                            const SizedBox(width: 4),
                                            Text(
                                              e.category,
                                              style: TextStyle(
                                                fontSize: 11,
                                                fontWeight: FontWeight.bold,
                                                color: catColor,
                                              ),
                                            ),
                                          ],
                                        ),
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 6),
                              Wrap(
                                spacing: 4,
                                runSpacing: 2,
                                crossAxisAlignment: WrapCrossAlignment.center,
                                children: [
                                  Icon(
                                    Icons.access_time_rounded,
                                    size: 14,
                                    color: theme.colorScheme.outline,
                                  ),
                                  Text(
                                    _formatEventTime(context, e.time),
                                    style: theme.textTheme.bodySmall?.copyWith(
                                      fontWeight: FontWeight.w600,
                                      color: theme.colorScheme.outline,
                                    ),
                                  ),
                                  if (e.recurrence != 'none')
                                    Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        const SizedBox(width: 8),
                                        Icon(
                                          Icons.repeat_rounded,
                                          size: 14,
                                          color: theme.colorScheme.outline,
                                        ),
                                        const SizedBox(width: 4),
                                        Text(
                                          e.recurrence.capitalize(),
                                          style: theme.textTheme.bodySmall
                                              ?.copyWith(
                                                color:
                                                    theme.colorScheme.outline,
                                              ),
                                        ),
                                      ],
                                    ),
                                ],
                              ),
                              if (e.notes.isNotEmpty) ...[
                                const SizedBox(height: 8),
                                Text(
                                  e.notes,
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                  style: theme.textTheme.bodySmall?.copyWith(
                                    color: theme.colorScheme.onSurfaceVariant,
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
              ),
            ],
          ),
        );
      },
    );
  }
}

class _AgendaEventCard extends StatelessWidget {
  final CalendarEvent event;

  /// The day this occurrence falls on (differs from [CalendarEvent.date] for
  /// repeating events).
  final DateTime date;
  final CalendarProvider provider;
  final bool showDateHeader;

  const _AgendaEventCard({
    required this.event,
    required this.date,
    required this.provider,
    required this.showDateHeader,
  });

  String _dayLabel(DateTime d) {
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final diff =
        DateTime.utc(
          d.year,
          d.month,
          d.day,
        ).difference(DateTime.utc(today.year, today.month, today.day)).inDays;
    if (diff == 0) return 'Today · ${DateFormat('EEEE, MMMM d').format(d)}';
    if (diff == 1) return 'Tomorrow · ${DateFormat('EEEE, MMMM d').format(d)}';
    if (d.year == now.year) return DateFormat('EEEE, MMMM d').format(d);
    return DateFormat('EEEE, MMMM d, yyyy').format(d);
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final catColor = _categoryColor(event.category, theme);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (showDateHeader)
          Padding(
            padding: const EdgeInsets.only(top: 16, bottom: 8),
            child: Text(
              _dayLabel(date),
              style: theme.textTheme.titleMedium?.copyWith(
                fontWeight: FontWeight.bold,
                color: theme.colorScheme.primary,
              ),
            ),
          ),
        Card(
          elevation: 0,
          margin: const EdgeInsets.only(bottom: 8),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppTheme.cardRadius),
            side: BorderSide(
              color: theme.colorScheme.outlineVariant.withValues(alpha: 0.4),
            ),
          ),
          child: ListTile(
            leading: CircleAvatar(
              backgroundColor: catColor.withValues(alpha: 0.2),
              child: Icon(
                _categoryIcon(event.category),
                color: catColor,
                size: 20,
              ),
            ),
            title: Text(
              event.title,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontWeight: FontWeight.bold),
            ),
            subtitle: Text(
              [
                _formatEventTime(context, event.time),
                event.category,
                if (event.recurrence != 'none') 'Repeats ${event.recurrence}',
              ].join(' · '),
            ),
            onTap: () {
              HapticFeedback.selectionClick();
              showModalBottomSheet(
                context: context,
                isScrollControlled: true,
                useSafeArea: true,
                backgroundColor: Colors.transparent,
                // These sheets draw their own handle; the theme's would float
                // above the transparent sheet as a second one.
                showDragHandle: false,
                builder: (_) => EventEditor(event: event),
              );
            },
            trailing: IconButton(
              icon: const Icon(Icons.more_vert_rounded),
              tooltip: 'Event options',
              onPressed: () {
                HapticFeedback.selectionClick();
                _showActionMenu(context);
              },
            ),
          ),
        ),
      ],
    );
  }

  void _showActionMenu(BuildContext context) {
    showModalBottomSheet(
      context: context,
      builder:
          (ctx) => SafeArea(
            child: Wrap(
              children: [
                ListTile(
                  leading: const Icon(Icons.edit_rounded),
                  title: const Text('Edit Event'),
                  onTap: () {
                    Navigator.pop(ctx);
                    showModalBottomSheet(
                      context: context,
                      isScrollControlled: true,
                      useSafeArea: true,
                      backgroundColor: Colors.transparent,
                      // These sheets draw their own handle; the theme's would float
                      // above the transparent sheet as a second one.
                      showDragHandle: false,
                      builder: (_) => EventEditor(event: event),
                    );
                  },
                ),
                ListTile(
                  leading: Icon(
                    Icons.delete_rounded,
                    color: Theme.of(ctx).colorScheme.error,
                  ),
                  title: Text(
                    'Delete Event',
                    style: TextStyle(color: Theme.of(ctx).colorScheme.error),
                  ),
                  onTap: () {
                    Navigator.pop(ctx);
                    _confirmDeleteEvent(context, provider, event);
                  },
                ),
              ],
            ),
          ),
    );
  }
}

void _confirmDeleteEvent(
  BuildContext context,
  CalendarProvider provider,
  CalendarEvent event,
) {
  showDialog(
    context: context,
    builder:
        (ctx) => AlertDialog(
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(20),
          ),
          icon: Icon(
            Icons.delete_outline_rounded,
            color: Theme.of(ctx).colorScheme.error,
            size: 28,
          ),
          title: const Text('Delete Event'),
          content: Text(
            event.recurrence == 'none'
                ? 'Are you sure you want to delete "${event.title}"?'
                : 'Delete "${event.title}" and all of its repeats?',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('Cancel'),
            ),
            FilledButton(
              onPressed: () {
                HapticFeedback.mediumImpact();
                Navigator.pop(ctx);
                provider.delete(event.id!);
                if (context.mounted) {
                  showActionSnackBar(
                    context,
                    'Event "${event.title}" deleted',
                    actionLabel: 'Undo',
                    onAction: () => provider.save(event),
                  );
                }
              },
              style: FilledButton.styleFrom(
                backgroundColor: Theme.of(ctx).colorScheme.error,
                foregroundColor: Theme.of(ctx).colorScheme.onError,
              ),
              child: const Text('Delete'),
            ),
          ],
        ),
  );
}

class _EmptyAgendaView extends StatelessWidget {
  final DateTime date;
  final VoidCallback onAdd;
  final String title;
  final String? subtitle;

  const _EmptyAgendaView({
    required this.date,
    required this.onAdd,
    this.title = 'No events planned',
    this.subtitle,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return LayoutBuilder(
      builder: (context, constraints) {
        // Under the month grid the pane can be short; drop the big
        // illustration there so the text never ends up behind the FAB.
        final compact =
            constraints.hasBoundedHeight && constraints.maxHeight < 300;
        if (compact) {
          // A single top-aligned row: the floating "New Event" button sits
          // at the bottom right of this pane, so keep clear of it.
          return SingleChildScrollView(
            padding: const EdgeInsets.fromLTRB(20, 16, 20, 88),
            child: Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: theme.colorScheme.primaryContainer.withValues(
                      alpha: 0.4,
                    ),
                    shape: BoxShape.circle,
                  ),
                  child: Icon(
                    Icons.event_available_rounded,
                    size: 24,
                    color: theme.colorScheme.primary,
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        title,
                        style: theme.textTheme.titleSmall?.copyWith(
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        subtitle ??
                            'Nothing on ${DateFormat('EEE, MMM d').format(date)} yet',
                        style: theme.textTheme.bodySmall?.copyWith(
                          color: theme.colorScheme.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          );
        }
        return SingleChildScrollView(
          // Bottom padding keeps the content centred in the space above the
          // floating "New Event" button rather than underneath it.
          padding: EdgeInsets.fromLTRB(24, compact ? 12 : 24, 24, 88),
          child: ConstrainedBox(
            constraints: BoxConstraints(
              minHeight:
                  constraints.hasBoundedHeight
                      ? (constraints.maxHeight - (compact ? 100 : 112)).clamp(
                        0.0,
                        double.infinity,
                      )
                      : 0,
            ),
            child: Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    padding: EdgeInsets.all(compact ? 12 : 20),
                    decoration: BoxDecoration(
                      color: theme.colorScheme.primaryContainer.withValues(
                        alpha: 0.3,
                      ),
                      shape: BoxShape.circle,
                    ),
                    child: Icon(
                      Icons.event_available_rounded,
                      size: compact ? 28 : 48,
                      color: theme.colorScheme.primary,
                    ),
                  ),
                  SizedBox(height: compact ? 8 : 16),
                  Text(
                    title,
                    textAlign: TextAlign.center,
                    style: theme.textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    subtitle ??
                        'Nothing on ${DateFormat('EEE, MMM d').format(date)} yet',
                    textAlign: TextAlign.center,
                    style: theme.textTheme.bodySmall?.copyWith(
                      color: theme.colorScheme.onSurfaceVariant,
                    ),
                  ),
                  if (!compact) ...[
                    const SizedBox(height: 16),
                    FilledButton.tonalIcon(
                      onPressed: onAdd,
                      icon: const Icon(Icons.add_rounded),
                      label: const Text('Add Event'),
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
}

class EventEditor extends StatefulWidget {
  final CalendarEvent? event;
  final DateTime? selectedDate;
  const EventEditor({super.key, this.event, this.selectedDate});

  @override
  State<EventEditor> createState() => _EventEditorState();
}

class _EventEditorState extends State<EventEditor> {
  late TextEditingController _titleCtrl;
  late TextEditingController _notesCtrl;
  late DateTime _date;
  late String _category;
  late String _recurrence;
  DateTime? _recurrenceEnd;
  TimeOfDay? _time;
  bool _isAllDay = false;
  String? _titleError;

  @override
  void initState() {
    super.initState();
    _titleCtrl = TextEditingController(text: widget.event?.title ?? '');
    _notesCtrl = TextEditingController(text: widget.event?.notes ?? '');
    _date = widget.event?.date ?? widget.selectedDate ?? DateTime.now();
    _category = widget.event?.category ?? _calendarCategories.first;
    _recurrence = widget.event?.recurrence ?? 'none';
    _recurrenceEnd = widget.event?.recurrenceEnd;

    if (widget.event?.time != null) {
      final parts = widget.event!.time!.split(':');
      _time = TimeOfDay(hour: int.parse(parts[0]), minute: int.parse(parts[1]));
    } else if (widget.event == null) {
      _time = TimeOfDay(hour: (DateTime.now().hour + 1) % 24, minute: 0);
      _isAllDay = false;
    } else {
      _isAllDay = true;
    }

    _lastTitleText = _titleCtrl.text;
    _titleCtrl.addListener(_onTitleChanged);
    _notesCtrl.addListener(_onNotesChanged);
  }

  @override
  void dispose() {
    _titleCtrl.removeListener(_onTitleChanged);
    _notesCtrl.removeListener(_onNotesChanged);
    _titleCtrl.dispose();
    _notesCtrl.dispose();
    super.dispose();
  }

  String _lastTitleText = '';

  void _onTitleChanged() {
    // The controller also notifies on focus/cursor moves; only validate once
    // the text itself changes, so a new event doesn't open already "in error".
    if (_titleCtrl.text == _lastTitleText) return;
    _lastTitleText = _titleCtrl.text;
    setState(() {
      if (_titleCtrl.text.trim().isEmpty) {
        _titleError = 'Title is required';
      } else if (_titleCtrl.text.length > _maxTitleLength) {
        _titleError = 'Title is too long';
      } else {
        _titleError = null;
      }
    });
  }

  void _onNotesChanged() {
    setState(() {});
  }

  Future<void> _pickDate() async {
    HapticFeedback.selectionClick();
    var first = DateTime.now().subtract(const Duration(days: 365 * 5));
    final last = DateTime.now().add(const Duration(days: 365 * 10));
    // showDatePicker asserts if the initial date is outside the range, which
    // an older event's date can be.
    if (_date.isBefore(first)) first = _date;
    final picked = await showDatePicker(
      context: context,
      initialDate: _date.isAfter(last) ? last : _date,
      firstDate: first,
      lastDate: last,
    );
    if (picked != null && mounted) setState(() => _date = picked);
  }

  Future<void> _pickTime() async {
    HapticFeedback.selectionClick();
    final picked = await showTimePicker(
      context: context,
      initialTime: _time ?? TimeOfDay.now(),
    );
    if (picked != null && mounted) {
      setState(() {
        _time = picked;
        _isAllDay = false;
      });
    }
  }

  Future<void> _pickRecurrenceEnd() async {
    HapticFeedback.selectionClick();
    final suggested = _date.add(const Duration(days: 30));
    final current = _recurrenceEnd;
    final picked = await showDatePicker(
      context: context,
      // The start date may have moved past a previously chosen end date.
      initialDate:
          current == null || current.isBefore(_date) ? suggested : current,
      firstDate: _date,
      lastDate: _date.add(const Duration(days: 365 * 10)),
    );
    if (picked != null && mounted) setState(() => _recurrenceEnd = picked);
  }

  bool _hasUnsavedChanges() {
    final originalTitle = widget.event?.title ?? '';
    final originalNotes = widget.event?.notes ?? '';
    final originalDate =
        widget.event?.date ?? widget.selectedDate ?? DateTime.now();
    final originalCategory =
        widget.event?.category ?? _calendarCategories.first;
    final originalRecurrence = widget.event?.recurrence ?? 'none';
    final originalRecurrenceEnd = widget.event?.recurrenceEnd;

    String? originalTimeStr = widget.event?.time;
    final currentTimeStr =
        (!_isAllDay && _time != null)
            ? '${_time!.hour.toString().padLeft(2, '0')}:${_time!.minute.toString().padLeft(2, '0')}'
            : null;

    return _titleCtrl.text != originalTitle ||
        _notesCtrl.text != originalNotes ||
        !DateUtils.isSameDay(_date, originalDate) ||
        currentTimeStr != originalTimeStr ||
        _category != originalCategory ||
        _recurrence != originalRecurrence ||
        _recurrenceEnd != originalRecurrenceEnd;
  }

  void _save() async {
    final title = _titleCtrl.text.trim();
    if (title.isEmpty) {
      setState(() => _titleError = 'Title is required');
      return;
    }
    if (title.length > _maxTitleLength) {
      setState(() => _titleError = 'Title is too long');
      return;
    }
    HapticFeedback.selectionClick();
    final provider = context.read<CalendarProvider>();
    final event = CalendarEvent(
      id: widget.event?.id,
      title: title,
      date: _date,
      time:
          (!_isAllDay && _time != null)
              ? '${_time!.hour.toString().padLeft(2, '0')}:${_time!.minute.toString().padLeft(2, '0')}'
              : null,
      notes: _notesCtrl.text,
      category: _category,
      recurrence: _recurrence,
      // An end date before the start (possible after moving the start date)
      // would hide every occurrence; treat it as "no end date".
      recurrenceEnd:
          _recurrence != 'none' &&
                  _recurrenceEnd != null &&
                  !_recurrenceEnd!.isBefore(
                    DateTime(_date.year, _date.month, _date.day),
                  )
              ? _recurrenceEnd
              : null,
    );
    await provider.save(event);
    if (!mounted) return;
    final isNew = widget.event == null;
    Navigator.pop(context);
    showSuccessSnackBar(context, isNew ? 'Event added' : 'Event updated');
  }

  void _confirmDelete() {
    if (widget.event == null || widget.event!.id == null) return;
    final event = widget.event!;
    showDialog(
      context: context,
      builder:
          (ctx) => AlertDialog(
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(20),
            ),
            icon: Icon(
              Icons.delete_outline_rounded,
              color: Theme.of(ctx).colorScheme.error,
              size: 28,
            ),
            title: const Text('Delete Event'),
            content: Text(
              event.recurrence == 'none'
                  ? 'Are you sure you want to delete "${event.title}"?'
                  : 'Delete "${event.title}" and all of its repeats?',
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(ctx),
                child: const Text('Cancel'),
              ),
              FilledButton(
                onPressed: () {
                  HapticFeedback.mediumImpact();
                  final provider = context.read<CalendarProvider>();
                  Navigator.pop(ctx);
                  Navigator.pop(context);
                  provider.delete(event.id!);
                  showActionSnackBar(
                    context,
                    'Event "${event.title}" deleted',
                    actionLabel: 'Undo',
                    onAction: () => provider.save(event),
                  );
                },
                style: FilledButton.styleFrom(
                  backgroundColor: Theme.of(ctx).colorScheme.error,
                  foregroundColor: Theme.of(ctx).colorScheme.onError,
                ),
                child: const Text('Delete'),
              ),
            ],
          ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return PopScope(
      canPop: !_hasUnsavedChanges(),
      onPopInvokedWithResult: (didPop, _) async {
        if (didPop) return;
        final discard = await showDialog<bool>(
          context: context,
          builder:
              (context) => AlertDialog(
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(20),
                ),
                title: const Text('Discard changes?'),
                content: const Text(
                  'You have unsaved edits. Are you sure you want to discard them?',
                ),
                actions: [
                  TextButton(
                    onPressed: () => Navigator.pop(context, false),
                    child: const Text('Keep Editing'),
                  ),
                  FilledButton(
                    onPressed: () => Navigator.pop(context, true),
                    style: FilledButton.styleFrom(
                      backgroundColor: theme.colorScheme.error,
                    ),
                    child: const Text('Discard'),
                  ),
                ],
              ),
        );
        if (discard == true && context.mounted) {
          Navigator.pop(context);
        }
      },
      child: ConstrainedBox(
        constraints: BoxConstraints(
          maxHeight: MediaQuery.of(context).size.height * 0.9,
        ),
        child: Container(
          decoration: BoxDecoration(
            color: theme.colorScheme.surface,
            borderRadius: const BorderRadius.vertical(
              top: Radius.circular(AppTheme.sheetRadius),
            ),
          ),
          padding: EdgeInsets.only(
            bottom: MediaQuery.of(context).viewInsets.bottom + 16,
            left: 20,
            right: 20,
            top: 12,
          ),
          child: SafeArea(
            top: false,
            bottom: true,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // Bottom sheet drag handle
                  Center(
                    child: Container(
                      width: 36,
                      height: 4,
                      margin: const EdgeInsets.only(bottom: 16),
                      decoration: BoxDecoration(
                        color: theme.colorScheme.onSurfaceVariant.withValues(
                          alpha: 0.3,
                        ),
                        borderRadius: BorderRadius.circular(2),
                      ),
                    ),
                  ),

                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Text(
                          widget.event == null ? 'New Event' : 'Edit Event',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: theme.textTheme.headlineSmall?.copyWith(
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                      IconButton(
                        icon: const Icon(Icons.close_rounded),
                        tooltip: 'Close',
                        onPressed: () => Navigator.pop(context),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),

                  // Title input
                  TextField(
                    controller: _titleCtrl,
                    autofocus: widget.event == null,
                    textCapitalization: TextCapitalization.sentences,
                    decoration: InputDecoration(
                      labelText: 'Title *',
                      hintText: 'Add title',
                      prefixIcon: const Icon(Icons.title_rounded),
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(16),
                      ),
                      errorText: _titleError,
                      counterText: '${_titleCtrl.text.length}/$_maxTitleLength',
                    ),
                    maxLength: _maxTitleLength,
                  ),
                  const SizedBox(height: 12),

                  // Date & Time pickers
                  Card(
                    elevation: 0,
                    color: theme.colorScheme.surfaceContainerLow,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(16),
                    ),
                    child: Padding(
                      padding: const EdgeInsets.all(12),
                      child: Column(
                        children: [
                          Row(
                            children: [
                              Expanded(
                                child: OutlinedButton.icon(
                                  icon: const Icon(
                                    Icons.calendar_today_rounded,
                                    size: 18,
                                  ),
                                  label: Text(
                                    DateFormat('MMM d, yyyy').format(_date),
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                  style: OutlinedButton.styleFrom(
                                    shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(
                                        AppTheme.buttonRadius,
                                      ),
                                    ),
                                  ),
                                  onPressed: _pickDate,
                                ),
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: OutlinedButton.icon(
                                  icon: const Icon(
                                    Icons.access_time_rounded,
                                    size: 18,
                                  ),
                                  label: Text(
                                    _isAllDay
                                        ? 'All Day'
                                        : (_time != null
                                            ? _time!.format(context)
                                            : 'Add time'),
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                  style: OutlinedButton.styleFrom(
                                    shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(
                                        AppTheme.buttonRadius,
                                      ),
                                    ),
                                  ),
                                  onPressed: _pickTime,
                                ),
                              ),
                            ],
                          ),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Expanded(
                                child: Text(
                                  'All-day Event',
                                  style: theme.textTheme.bodyMedium?.copyWith(
                                    fontWeight: FontWeight.w500,
                                  ),
                                ),
                              ),
                              Switch(
                                value: _isAllDay,
                                onChanged: (val) {
                                  HapticFeedback.selectionClick();
                                  setState(() {
                                    _isAllDay = val;
                                    if (val) _time = null;
                                  });
                                },
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),

                  // Category Choice Chips
                  Text(
                    'Category',
                    style: theme.textTheme.labelLarge?.copyWith(
                      fontWeight: FontWeight.bold,
                      color: theme.colorScheme.primary,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children:
                        _calendarCategories.map((cat) {
                          final isSelected = _category == cat;
                          final color = _categoryColor(cat, theme);
                          return ChoiceChip(
                            selected: isSelected,
                            // Keep the colour dot; a checkmark over it read
                            // as a grey blob. The fill marks the selection.
                            showCheckmark: false,
                            avatar: Container(
                              width: 10,
                              height: 10,
                              decoration: BoxDecoration(
                                color: color,
                                shape: BoxShape.circle,
                              ),
                            ),
                            label: Text(cat),
                            selectedColor: color.withValues(alpha: 0.2),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(
                                AppTheme.chipRadius,
                              ),
                            ),
                            onSelected: (selected) {
                              if (selected) {
                                HapticFeedback.selectionClick();
                                setState(() => _category = cat);
                              }
                            },
                          );
                        }).toList(),
                  ),
                  const SizedBox(height: 16),

                  // Recurrence Choice Chips
                  Text(
                    'Recurrence',
                    style: theme.textTheme.labelLarge?.copyWith(
                      fontWeight: FontWeight.bold,
                      color: theme.colorScheme.primary,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children:
                        _recurrenceOptions.asMap().entries.map((entry) {
                          final key = entry.value;
                          final label = _recurrenceLabels[entry.key];
                          final isSelected = _recurrence == key;
                          return ChoiceChip(
                            selected: isSelected,
                            label: Text(label),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(
                                AppTheme.chipRadius,
                              ),
                            ),
                            onSelected: (selected) {
                              if (selected) {
                                HapticFeedback.selectionClick();
                                setState(() => _recurrence = key);
                              }
                            },
                          );
                        }).toList(),
                  ),

                  if (_recurrence != 'none') ...[
                    const SizedBox(height: 12),
                    OutlinedButton.icon(
                      icon: const Icon(Icons.event_repeat_rounded, size: 18),
                      label: Text(
                        _recurrenceEnd == null
                            ? 'End Date (Optional)'
                            : 'Until ${DateFormat('MMM d, yyyy').format(_recurrenceEnd!)}',
                      ),
                      style: OutlinedButton.styleFrom(
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(
                            AppTheme.buttonRadius,
                          ),
                        ),
                      ),
                      onPressed: _pickRecurrenceEnd,
                    ),
                  ],

                  const SizedBox(height: 16),

                  // Notes input
                  TextField(
                    controller: _notesCtrl,
                    decoration: InputDecoration(
                      labelText: 'Notes (optional)',
                      hintText: 'Add description or notes...',
                      prefixIcon: const Icon(Icons.notes_rounded),
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(16),
                      ),
                      counterText: '${_notesCtrl.text.length}/$_maxNotesLength',
                    ),
                    maxLines: 3,
                    maxLength: _maxNotesLength,
                  ),
                  const SizedBox(height: 20),

                  // Action Buttons (Delete + Update or Save)
                  if (widget.event != null)
                    Row(
                      children: [
                        Expanded(
                          flex: 2,
                          child: OutlinedButton.icon(
                            icon: Icon(
                              Icons.delete_outline_rounded,
                              size: 18,
                              color: theme.colorScheme.error,
                            ),
                            label: Text(
                              'Delete',
                              style: TextStyle(
                                color: theme.colorScheme.error,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                            style: OutlinedButton.styleFrom(
                              padding: const EdgeInsets.symmetric(vertical: 14),
                              side: BorderSide(
                                color: theme.colorScheme.error.withValues(
                                  alpha: 0.5,
                                ),
                              ),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(16),
                              ),
                            ),
                            onPressed: _confirmDelete,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          flex: 3,
                          child: FilledButton.icon(
                            icon: const Icon(Icons.check_rounded),
                            label: const Text(
                              'Update Event',
                              style: TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                            style: FilledButton.styleFrom(
                              padding: const EdgeInsets.symmetric(vertical: 14),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(16),
                              ),
                            ),
                            onPressed: _save,
                          ),
                        ),
                      ],
                    )
                  else
                    FilledButton.icon(
                      icon: const Icon(Icons.check_rounded),
                      label: const Text(
                        'Save Event',
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      style: FilledButton.styleFrom(
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(16),
                        ),
                      ),
                      onPressed: _save,
                    ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

extension on String {
  String capitalize() {
    if (isEmpty) return this;
    return '${this[0].toUpperCase()}${substring(1)}';
  }
}
