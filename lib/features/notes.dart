import 'dart:async';
import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_quill/flutter_quill.dart';
import 'package:provider/provider.dart';
import 'package:share_plus/share_plus.dart';
import 'package:intl/intl.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:timezone/timezone.dart' as tz;
import '../database.dart';
import '../services/notification_service.dart';
import '../theme/app_theme.dart';
import '../utils/text_utils.dart';
import '../utils/snackbar_utils.dart';
import '../widgets/app_color_picker.dart';

const _unset = Object();

class Note {
  final int? id;
  final String title;
  final String content;
  final bool pinned;
  final bool favorite;
  final int? color;
  final bool archived;
  final DateTime? deletedAt;
  final DateTime? reminderTime;
  final int priority;
  final DateTime createdAt;
  final DateTime updatedAt;

  Note({
    this.id,
    required this.title,
    required this.content,
    this.pinned = false,
    this.favorite = false,
    this.color,
    this.archived = false,
    this.deletedAt,
    this.reminderTime,
    this.priority = 0,
    required this.createdAt,
    required this.updatedAt,
  });

  Map<String, dynamic> toMap() => {
    'id': id,
    'title': title,
    'content': content,
    'pinned': pinned ? 1 : 0,
    'favorite': favorite ? 1 : 0,
    'color': color,
    'archived': archived ? 1 : 0,
    'deleted_at': deletedAt?.toIso8601String(),
    'reminder_time': reminderTime?.toIso8601String(),
    'priority': priority,
    'created_at': createdAt.toIso8601String(),
    'updated_at': updatedAt.toIso8601String(),
  };

  factory Note.fromMap(Map<String, dynamic> m) => Note(
    id: m['id'],
    title: m['title'],
    content: m['content'],
    pinned: m['pinned'] == 1,
    favorite: m['favorite'] == 1,
    color: m['color'],
    archived: m['archived'] == 1,
    deletedAt: m['deleted_at'] != null ? DateTime.parse(m['deleted_at']) : null,
    reminderTime:
        m['reminder_time'] != null ? DateTime.parse(m['reminder_time']) : null,
    priority: m['priority'] ?? 0,
    createdAt: DateTime.parse(m['created_at']),
    updatedAt: DateTime.parse(m['updated_at']),
  );

  Note copyWith({
    int? id,
    String? title,
    String? content,
    bool? pinned,
    bool? favorite,
    Object? color = _unset,
    bool? archived,
    Object? deletedAt = _unset,
    Object? reminderTime = _unset,
    int? priority,
    DateTime? updatedAt,
  }) => Note(
    id: id ?? this.id,
    title: title ?? this.title,
    content: content ?? this.content,
    pinned: pinned ?? this.pinned,
    favorite: favorite ?? this.favorite,
    color: color == _unset ? this.color : color as int?,
    archived: archived ?? this.archived,
    deletedAt: deletedAt == _unset ? this.deletedAt : deletedAt as DateTime?,
    reminderTime:
        reminderTime == _unset ? this.reminderTime : reminderTime as DateTime?,
    priority: priority ?? this.priority,
    createdAt: createdAt,
    updatedAt: updatedAt ?? this.updatedAt,
  );
}

String _wordCount(String deltaJson) {
  try {
    final text = deltaToPlainText(deltaJson);
    final n = text.split(RegExp(r'\s+')).where((w) => w.isNotEmpty).length;
    return '$n ${n == 1 ? 'word' : 'words'}';
  } catch (_) {
    return '0 words';
  }
}

class NotesProvider extends ChangeNotifier {
  final NotificationService? _notificationService;
  List<Note> _notes = [];
  List<Note> _filtered = [];
  bool _loading = true;
  String? _error;
  String _query = '';
  Timer? _searchDebounce;
  final Set<int> _selectedNotes = {};
  bool _showArchived = false;
  bool _gridView = false;
  String _sortBy = 'updated';
  String _filterTag =
      'all'; // 'all', 'favorite', 'reminder', 'priority', 'archived'

  static const _noteIdOffset = 5000;

  List<Note> get notes {
    var list = _query.isNotEmpty ? _filtered : _notes;
    list = list.where((n) => n.deletedAt == null).toList();
    switch (filterTag) {
      case 'favorite':
        list = list.where((n) => n.favorite && !n.archived).toList();
      case 'reminder':
        list =
            list.where((n) => n.reminderTime != null && !n.archived).toList();
      case 'priority':
        list = list.where((n) => n.priority >= 2 && !n.archived).toList();
      case 'archived':
        list = list.where((n) => n.archived).toList();
      default:
        list = list.where((n) => _showArchived || !n.archived).toList();
    }
    return _sorted(list);
  }

  List<Note> get trashedNotes =>
      _notes.where((n) => n.deletedAt != null).toList();
  int get trashCount => trashedNotes.length;
  int get totalCount =>
      _notes.where((n) => n.deletedAt == null && !n.archived).length;
  int get favoriteCount =>
      _notes
          .where((n) => n.favorite && n.deletedAt == null && !n.archived)
          .length;
  int get reminderCount =>
      _notes
          .where(
            (n) => n.reminderTime != null && n.deletedAt == null && !n.archived,
          )
          .length;
  int get highPriorityCount =>
      _notes
          .where((n) => n.priority >= 2 && n.deletedAt == null && !n.archived)
          .length;
  int get archivedCount =>
      _notes.where((n) => n.archived && n.deletedAt == null).length;

  bool get loading => _loading;
  String? get error => _error;
  String get query => _query;
  Set<int> get selectedNotes => _selectedNotes;
  bool get isSelectionMode => _selectedNotes.isNotEmpty;
  bool get showArchived => _showArchived;
  bool get gridView => _gridView;
  String get sortBy => _sortBy;

  /// The active filter. Its chip disappears once nothing matches it (e.g. the
  /// last favourite is un-starred), so fall back to 'all' rather than leave
  /// the list stuck empty with no chip left to tap.
  String get filterTag {
    final count = switch (_filterTag) {
      'favorite' => favoriteCount,
      'reminder' => reminderCount,
      'priority' => highPriorityCount,
      'archived' => archivedCount,
      _ => 1,
    };
    return count > 0 ? _filterTag : 'all';
  }

  NotesProvider({NotificationService? notificationService})
    : _notificationService = notificationService {
    Future.microtask(() => load());
  }

  @override
  void dispose() {
    _searchDebounce?.cancel();
    super.dispose();
  }

  List<Note> _sorted(List<Note> list) {
    switch (_sortBy) {
      case 'created':
        return List.from(list)
          ..sort((a, b) => b.createdAt.compareTo(a.createdAt));
      case 'title':
        return List.from(list)..sort((a, b) => a.title.compareTo(b.title));
      default:
        return List.from(list)..sort((a, b) {
          if (a.pinned != b.pinned) return a.pinned ? -1 : 1;
          return b.updatedAt.compareTo(a.updatedAt);
        });
    }
  }

  void setSortBy(String sort) {
    _sortBy = sort;
    notifyListeners();
  }

  void setFilterTag(String tag) {
    _filterTag = tag;
    notifyListeners();
  }

  void toggleShowArchived() {
    _showArchived = !_showArchived;
    notifyListeners();
  }

  void search(String q) {
    _query = q;
    _searchDebounce?.cancel();
    if (q.isEmpty) {
      _filtered = [];
      notifyListeners();
      return;
    }
    _searchDebounce = Timer(const Duration(milliseconds: 250), () {
      final query = _query.toLowerCase();
      _filtered =
          _notes
              .where(
                (n) =>
                    n.title.toLowerCase().contains(query) ||
                    deltaToPlainText(n.content).toLowerCase().contains(query),
              )
              .toList();
      notifyListeners();
    });
  }

  Future<void> load() async {
    _loading = true;
    _error = null;
    notifyListeners();
    try {
      final db = await AppDatabase.instance.database;
      final maps = await db.query(
        'notes',
        orderBy: 'pinned DESC, updated_at DESC',
      );
      _notes = maps.map((m) => Note.fromMap(m)).toList();
      if (_query.isNotEmpty) {
        final query = _query.toLowerCase();
        _filtered =
            _notes
                .where(
                  (n) =>
                      n.title.toLowerCase().contains(query) ||
                      deltaToPlainText(n.content).toLowerCase().contains(query),
                )
                .toList();
      }
    } catch (e) {
      _error = 'Failed to load notes';
    }
    _loading = false;
    notifyListeners();
  }

  Future<int> save(Note note) async {
    int noteId = note.id ?? 0;
    try {
      final db = await AppDatabase.instance.database;
      if (note.id == null) {
        final id = await db.insert('notes', note.toMap()..remove('id'));
        noteId = id;
        if (note.reminderTime != null) {
          await _scheduleReminder(note.copyWith(id: id));
        }
      } else {
        await db.update(
          'notes',
          note.toMap(),
          where: 'id = ?',
          whereArgs: [note.id],
        );
        await _rescheduleReminder(note);
      }
    } catch (e) {
      _error = 'Failed to save note';
      debugLog('Failed to save note: $e');
      notifyListeners();
      return noteId;
    }
    await load();
    return noteId;
  }

  Future<void> delete(int id) async {
    try {
      final db = await AppDatabase.instance.database;
      await db.delete('notes', where: 'id = ?', whereArgs: [id]);
      await _cancelReminder(id);
    } catch (e) {
      _error = 'Failed to delete note';
      debugLog('Failed to delete note: $e');
      notifyListeners();
      return;
    }
    await load();
  }

  Future<void> togglePin(Note note) async {
    await save(note.copyWith(pinned: !note.pinned));
  }

  Future<void> toggleFavorite(Note note) async {
    await save(note.copyWith(favorite: !note.favorite));
  }

  Future<void> setColor(Note note, int? color) async {
    await save(note.copyWith(color: color));
  }

  Future<void> setPriority(Note note, int priority) async {
    await save(note.copyWith(priority: priority));
  }

  Future<void> archive(Note note) async {
    await save(note.copyWith(archived: !note.archived));
  }

  Future<void> trash(Note note) async {
    await save(note.copyWith(deletedAt: DateTime.now()));
  }

  Future<void> restore(Note note) async {
    await save(note.copyWith(deletedAt: null));
  }

  Future<void> duplicate(Note note) async {
    await save(
      Note(
        title: '${note.title} (copy)',
        content: note.content,
        pinned: false,
        favorite: false,
        color: note.color,
        priority: 0,
        archived: false,
        createdAt: DateTime.now(),
        updatedAt: DateTime.now(),
      ),
    );
  }

  Future<void> setReminder(Note note, DateTime? time) async {
    await save(note.copyWith(reminderTime: time));
  }

  Future<void> _scheduleReminder(Note note) async {
    final ns = _notificationService;
    if (ns == null || note.reminderTime == null || note.id == null) return;
    final prefs = await SharedPreferences.getInstance();
    if (!(prefs.getBool('notifications_enabled') ?? true)) return;
    final scheduled = tz.TZDateTime.from(note.reminderTime!, tz.local);
    if (scheduled.isBefore(tz.TZDateTime.now(tz.local))) return;
    try {
      await ns.zonedSchedule(
        _noteIdOffset + note.id!,
        'Note Reminder: ${note.title}',
        deltaToPlainText(note.content),
        scheduled,
        NotificationService.noteDetails,
      );
    } catch (e) {
      debugLog('Failed to schedule note reminder: $e');
    }
  }

  Future<void> _rescheduleReminder(Note note) async {
    await _cancelReminder(note.id);
    await _scheduleReminder(note);
  }

  Future<void> _cancelReminder(int? id) async {
    if (id == null) return;
    await _notificationService?.cancel(_noteIdOffset + id);
  }

  void toggleGridView() {
    _gridView = !_gridView;
    notifyListeners();
  }

  void toggleSelection(int id) {
    if (_selectedNotes.contains(id)) {
      _selectedNotes.remove(id);
    } else {
      _selectedNotes.add(id);
    }
    notifyListeners();
  }

  void clearSelection() {
    _selectedNotes.clear();
    notifyListeners();
  }

  void selectAll() {
    final ids = notes.map((n) => n.id!).toSet();
    _selectedNotes.addAll(ids);
    notifyListeners();
  }

  Future<void> deleteMultiple() async {
    final targets = _notes.where((n) => _selectedNotes.contains(n.id)).toList();
    for (final note in targets) {
      await trash(note);
    }
    clearSelection();
  }
}

class NotesScreen extends StatefulWidget {
  const NotesScreen({super.key});

  @override
  State<NotesScreen> createState() => _NotesScreenState();
}

class _NotesScreenState extends State<NotesScreen> {
  final TextEditingController _searchController = TextEditingController();

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      appBar: AppBar(
        centerTitle: true,
        title: Consumer<NotesProvider>(
          builder:
              (_, p, __) => Text(
                p.isSelectionMode
                    ? '${p.selectedNotes.length} selected'
                    : 'Notes',
              ),
        ),
        actions: [
          Consumer<NotesProvider>(
            builder: (context, p, _) {
              if (p.isSelectionMode) {
                return Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    IconButton(
                      icon: const Icon(Icons.select_all),
                      tooltip: 'Select all',
                      onPressed: p.selectAll,
                    ),
                    IconButton(
                      icon: const Icon(Icons.delete),
                      tooltip: 'Delete selected',
                      onPressed: () async {
                        final count = p.selectedNotes.length;
                        final confirmed = await showDialog<bool>(
                          context: context,
                          builder:
                              (ctx) => AlertDialog(
                                title: const Text('Move to Trash'),
                                content: Text(
                                  'Move $count selected note${count > 1 ? 's' : ''} to trash?',
                                ),
                                actions: [
                                  TextButton(
                                    onPressed: () => Navigator.pop(ctx, false),
                                    child: const Text('Cancel'),
                                  ),
                                  TextButton(
                                    onPressed: () => Navigator.pop(ctx, true),
                                    child: Text(
                                      'Delete',
                                      style: TextStyle(
                                        color:
                                            Theme.of(context).colorScheme.error,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                        );
                        if (confirmed == true) {
                          final targets =
                              p.notes
                                  .where((n) => p.selectedNotes.contains(n.id))
                                  .toList();
                          await p.deleteMultiple();
                          if (context.mounted) {
                            showActionSnackBar(
                              context,
                              'Moved $count note${count > 1 ? 's' : ''} to trash',
                              actionLabel: 'Undo',
                              onAction: () {
                                for (final n in targets) {
                                  p.restore(n);
                                }
                              },
                            );
                          }
                        }
                      },
                    ),
                    IconButton(
                      icon: const Icon(Icons.close),
                      tooltip: 'Cancel',
                      onPressed: p.clearSelection,
                    ),
                  ],
                );
              }
              return Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (p.trashCount > 0)
                    IconButton(
                      icon: const Icon(Icons.delete_outline),
                      tooltip: 'Trash (${p.trashCount})',
                      onPressed: () => _showTrash(context),
                    ),
                  IconButton(
                    icon: Icon(p.gridView ? Icons.list : Icons.grid_view),
                    tooltip: p.gridView ? 'List view' : 'Grid view',
                    onPressed: p.toggleGridView,
                  ),
                  PopupMenuButton<String>(
                    tooltip: 'More options',
                    onSelected: (v) {
                      if (v == 'archived') {
                        p.toggleShowArchived();
                      } else {
                        p.setSortBy(v);
                      }
                    },
                    itemBuilder:
                        (_) => [
                          PopupMenuItem(
                            value: 'updated',
                            child: Row(
                              children: [
                                Icon(
                                  p.sortBy == 'updated'
                                      ? Icons.radio_button_checked
                                      : Icons.radio_button_off,
                                  size: 18,
                                ),
                                const SizedBox(width: 8),
                                const Text('Sort by Updated'),
                              ],
                            ),
                          ),
                          PopupMenuItem(
                            value: 'created',
                            child: Row(
                              children: [
                                Icon(
                                  p.sortBy == 'created'
                                      ? Icons.radio_button_checked
                                      : Icons.radio_button_off,
                                  size: 18,
                                ),
                                const SizedBox(width: 8),
                                const Text('Sort by Created'),
                              ],
                            ),
                          ),
                          PopupMenuItem(
                            value: 'title',
                            child: Row(
                              children: [
                                Icon(
                                  p.sortBy == 'title'
                                      ? Icons.radio_button_checked
                                      : Icons.radio_button_off,
                                  size: 18,
                                ),
                                const SizedBox(width: 8),
                                const Text('Sort by Title'),
                              ],
                            ),
                          ),
                          const PopupMenuDivider(),
                          PopupMenuItem(
                            value: 'archived',
                            child: Row(
                              children: [
                                Icon(
                                  p.showArchived
                                      ? Icons.check_box
                                      : Icons.check_box_outline_blank,
                                  size: 18,
                                ),
                                const SizedBox(width: 8),
                                const Text('Show Archived'),
                              ],
                            ),
                          ),
                        ],
                  ),
                ],
              );
            },
          ),
        ],
      ),
      body: GestureDetector(
        onTap: () => FocusScope.of(context).unfocus(),
        behavior: HitTestBehavior.translucent,
        // Dismissing the keyboard is a convenience, not a control: without
        // this it reads to screen readers as a full-screen unlabelled button.
        excludeFromSemantics: true,
        child: SafeArea(
          child: Column(
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
                child: Container(
                  decoration: BoxDecoration(
                    color: theme.colorScheme.surfaceContainerHighest.withValues(
                      alpha: 0.5,
                    ),
                    borderRadius: BorderRadius.circular(AppTheme.inputRadius),
                  ),
                  child: TextField(
                    controller: _searchController,
                    textInputAction: TextInputAction.search,
                    decoration: InputDecoration(
                      // The rounded Container behind supplies the fill; the
                      // theme's square-cornered fill showed as a second box.
                      filled: false,
                      hintText: 'Search notes',
                      hintStyle: TextStyle(
                        fontSize: 14,
                        color: theme.colorScheme.onSurfaceVariant.withValues(
                          alpha: 0.7,
                        ),
                      ),
                      prefixIcon: Icon(
                        Icons.search_rounded,
                        color: theme.colorScheme.primary,
                      ),
                      suffixIcon: Consumer<NotesProvider>(
                        builder:
                            (_, p, __) =>
                                p.query.isNotEmpty
                                    ? IconButton(
                                      icon: const Icon(
                                        Icons.close_rounded,
                                        size: 20,
                                      ),
                                      tooltip: 'Clear search',
                                      onPressed: () {
                                        _searchController.clear();
                                        p.search('');
                                        FocusScope.of(context).unfocus();
                                      },
                                    )
                                    : const SizedBox.shrink(),
                      ),
                      border: InputBorder.none,
                      enabledBorder: InputBorder.none,
                      focusedBorder: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(
                          AppTheme.inputRadius,
                        ),
                        borderSide: BorderSide(
                          color: theme.colorScheme.primary,
                          width: 1.5,
                        ),
                      ),
                      contentPadding: const EdgeInsets.symmetric(
                        horizontal: 20,
                        vertical: 14,
                      ),
                    ),
                    onChanged: context.read<NotesProvider>().search,
                    onSubmitted: (_) => FocusScope.of(context).unfocus(),
                  ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.only(bottom: 6),
                child: Consumer<NotesProvider>(
                  builder: (context, p, _) {
                    // A lone "All (0)" chip on an empty screen is noise.
                    if (p.totalCount == 0 && p.archivedCount == 0) {
                      return const SizedBox.shrink();
                    }
                    final chips = [
                      ('all', 'All', p.totalCount, Icons.notes_rounded),
                      if (p.favoriteCount > 0)
                        (
                          'favorite',
                          'Favorites',
                          p.favoriteCount,
                          Icons.star_rounded,
                        ),
                      if (p.reminderCount > 0)
                        (
                          'reminder',
                          'Reminders',
                          p.reminderCount,
                          Icons.notifications_active_rounded,
                        ),
                      if (p.highPriorityCount > 0)
                        (
                          'priority',
                          'Priority',
                          p.highPriorityCount,
                          Icons.local_fire_department_rounded,
                        ),
                      if (p.archivedCount > 0)
                        (
                          'archived',
                          'Archived',
                          p.archivedCount,
                          Icons.archive_outlined,
                        ),
                    ];

                    return SizedBox(
                      height: 48,
                      child: ListView.separated(
                        padding: const EdgeInsets.symmetric(horizontal: 16),
                        scrollDirection: Axis.horizontal,
                        itemCount: chips.length,
                        separatorBuilder: (_, __) => const SizedBox(width: 8),
                        itemBuilder: (context, idx) {
                          final (tag, label, count, icon) = chips[idx];
                          final isSelected = p.filterTag == tag;
                          return FilterChip(
                            selected: isSelected,
                            showCheckmark: false,
                            avatar: Icon(
                              icon,
                              size: 14,
                              color:
                                  isSelected
                                      ? theme.colorScheme.onPrimaryContainer
                                      : theme.colorScheme.onSurfaceVariant,
                            ),
                            label: Text(
                              '$label ($count)',
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight:
                                    isSelected
                                        ? FontWeight.bold
                                        : FontWeight.w500,
                                color:
                                    isSelected
                                        ? theme.colorScheme.onPrimaryContainer
                                        : theme.colorScheme.onSurfaceVariant,
                              ),
                            ),
                            padding: const EdgeInsets.symmetric(
                              horizontal: 8,
                              vertical: 0,
                            ),
                            onSelected: (_) {
                              HapticFeedback.selectionClick();
                              p.setFilterTag(
                                isSelected && tag != 'all' ? 'all' : tag,
                              );
                            },
                          );
                        },
                      ),
                    );
                  },
                ),
              ),
              Expanded(
                child: Consumer<NotesProvider>(
                  builder: (context, p, _) {
                    if (p.error != null) {
                      return Center(
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(
                              Icons.error_outline,
                              size: 48,
                              color: Theme.of(context).colorScheme.error,
                            ),
                            const SizedBox(height: 12),
                            Text(
                              p.error!,
                              style: TextStyle(
                                color: Theme.of(context).colorScheme.error,
                              ),
                            ),
                            const SizedBox(height: 16),
                            FilledButton.tonalIcon(
                              onPressed:
                                  () => context.read<NotesProvider>().load(),
                              icon: const Icon(Icons.refresh, size: 18),
                              label: const Text('Retry'),
                            ),
                          ],
                        ),
                      );
                    }
                    if (p.loading) {
                      return const Center(
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            CircularProgressIndicator(),
                            SizedBox(height: 16),
                            Text('Loading notes...'),
                          ],
                        ),
                      );
                    }
                    if (p.notes.isEmpty) {
                      if (p.query.isNotEmpty) {
                        return _ScrollSafeCenter(
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(
                                Icons.search_off,
                                size: 64,
                                color: Theme.of(context).colorScheme.outline,
                              ),
                              const SizedBox(height: 16),
                              Text(
                                'No matching notes found',
                                style: Theme.of(context).textTheme.titleMedium,
                              ),
                              const SizedBox(height: 8),
                              Text(
                                'Try a different search term or clear the search',
                                style: Theme.of(
                                  context,
                                ).textTheme.bodyMedium?.copyWith(
                                  color:
                                      Theme.of(
                                        context,
                                      ).colorScheme.onSurfaceVariant,
                                ),
                              ),
                              const SizedBox(height: 12),
                              TextButton.icon(
                                onPressed: () {
                                  _searchController.clear();
                                  context.read<NotesProvider>().search('');
                                  FocusScope.of(context).unfocus();
                                },
                                icon: const Icon(Icons.clear, size: 18),
                                label: const Text('Clear search'),
                              ),
                            ],
                          ),
                        );
                      }
                      return _ScrollSafeCenter(
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 32),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Container(
                                padding: const EdgeInsets.all(20),
                                decoration: BoxDecoration(
                                  color: theme.colorScheme.primaryContainer
                                      .withValues(alpha: 0.5),
                                  shape: BoxShape.circle,
                                ),
                                child: Icon(
                                  Icons.note_alt_outlined,
                                  size: 48,
                                  color: theme.colorScheme.primary,
                                ),
                              ),
                              const SizedBox(height: 16),
                              Text(
                                'No notes yet',
                                style: theme.textTheme.titleMedium?.copyWith(
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                              const SizedBox(height: 6),
                              Text(
                                'Capture your thoughts, ideas, checklists, and memories all in one place.',
                                textAlign: TextAlign.center,
                                style: theme.textTheme.bodyMedium?.copyWith(
                                  color: theme.colorScheme.onSurfaceVariant,
                                ),
                              ),
                              const SizedBox(height: 20),
                              FilledButton.icon(
                                onPressed: () async {
                                  HapticFeedback.selectionClick();
                                  await Navigator.push(
                                    context,
                                    MaterialPageRoute(
                                      builder:
                                          (_) => NoteEditorScreen(
                                            provider:
                                                context.read<NotesProvider>(),
                                          ),
                                    ),
                                  );
                                },
                                icon: const Icon(Icons.add_rounded, size: 18),
                                label: const Text('Create First Note'),
                              ),
                            ],
                          ),
                        ),
                      );
                    }
                    final textScale = MediaQuery.textScalerOf(
                      context,
                    ).scale(1.0);
                    Widget buildContent() {
                      if (p.gridView) {
                        return GridView.builder(
                          padding: const EdgeInsets.fromLTRB(16, 16, 16, 104),
                          gridDelegate:
                              SliverGridDelegateWithMaxCrossAxisExtent(
                                maxCrossAxisExtent: 200,
                                mainAxisSpacing: 12,
                                crossAxisSpacing: 12,
                                childAspectRatio: textScale > 1.2 ? 0.7 : 0.85,
                              ),
                          itemCount: p.notes.length,
                          itemBuilder:
                              (_, i) => _NoteCard(note: p.notes[i], grid: true),
                        );
                      }
                      return ListView.builder(
                        padding: const EdgeInsets.fromLTRB(16, 16, 16, 104),
                        itemCount: p.notes.length,
                        itemBuilder:
                            (_, i) => _NoteCard(note: p.notes[i], grid: false),
                      );
                    }

                    return RefreshIndicator(
                      onRefresh: () => p.load(),
                      child: buildContent(),
                    );
                  },
                ),
              ),
            ],
          ),
        ),
      ),
      floatingActionButton: FloatingActionButton(
        heroTag: 'notes_fab',
        tooltip: 'Create note',
        child: const Icon(Icons.add),
        onPressed: () async {
          await Navigator.push(
            context,
            MaterialPageRoute(
              builder:
                  (_) =>
                      NoteEditorScreen(provider: context.read<NotesProvider>()),
            ),
          );
        },
      ),
    );
  }

  void _showTrash(BuildContext context) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder:
          (_) => DraggableScrollableSheet(
            initialChildSize: 0.6,
            minChildSize: 0.3,
            maxChildSize: 0.9,
            expand: false,
            // Consumer, so restoring or deleting a note updates the sheet
            // in place instead of leaving the stale row on screen.
            builder:
                (_, scrollController) => Consumer<NotesProvider>(
                  builder:
                      (context, provider, _) => Column(
                        children: [
                          Padding(
                            padding: const EdgeInsets.fromLTRB(20, 4, 12, 12),
                            child: Row(
                              children: [
                                const Text(
                                  'Trash',
                                  style: TextStyle(
                                    fontSize: 18,
                                    fontWeight: FontWeight.bold,
                                  ),
                                ),
                                const SizedBox(width: 10),
                                // Count beside the title, the action at the
                                // far right (Spacer + Flexible used to strand
                                // the count mid-row and the button short of
                                // the edge).
                                Expanded(
                                  child: Text(
                                    '${provider.trashCount} note${provider.trashCount != 1 ? 's' : ''}',
                                    style: Theme.of(
                                      context,
                                    ).textTheme.labelMedium?.copyWith(
                                      color:
                                          Theme.of(
                                            context,
                                          ).colorScheme.onSurfaceVariant,
                                    ),
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                ),
                                if (provider.trashCount > 0)
                                  TextButton(
                                    onPressed: () async {
                                      final confirmed = await showDialog<bool>(
                                        context: context,
                                        builder:
                                            (ctx) => AlertDialog(
                                              title: const Text('Empty Trash'),
                                              content: Text(
                                                'Permanently delete all ${provider.trashCount} trashed note${provider.trashCount != 1 ? 's' : ''}? This action cannot be undone.',
                                              ),
                                              actions: [
                                                TextButton(
                                                  onPressed:
                                                      () => Navigator.pop(
                                                        ctx,
                                                        false,
                                                      ),
                                                  child: const Text('Cancel'),
                                                ),
                                                TextButton(
                                                  onPressed:
                                                      () => Navigator.pop(
                                                        ctx,
                                                        true,
                                                      ),
                                                  child: Text(
                                                    'Delete All',
                                                    style: TextStyle(
                                                      color:
                                                          Theme.of(
                                                            context,
                                                          ).colorScheme.error,
                                                    ),
                                                  ),
                                                ),
                                              ],
                                            ),
                                      );
                                      if (confirmed == true) {
                                        for (final n in provider.trashedNotes) {
                                          await provider.delete(n.id!);
                                        }
                                        if (context.mounted) {
                                          Navigator.pop(context);
                                        }
                                      }
                                    },
                                    child: Text(
                                      'Empty Trash',
                                      style: TextStyle(
                                        color:
                                            Theme.of(context).colorScheme.error,
                                      ),
                                    ),
                                  ),
                              ],
                            ),
                          ),
                          const Divider(height: 1),
                          Expanded(
                            child:
                                provider.trashedNotes.isEmpty
                                    ? Center(
                                      child: Column(
                                        mainAxisSize: MainAxisSize.min,
                                        children: [
                                          Icon(
                                            Icons.delete_outline,
                                            size: 48,
                                            color:
                                                Theme.of(
                                                  context,
                                                ).colorScheme.outline,
                                          ),
                                          const SizedBox(height: 12),
                                          const Text(
                                            'Trash is empty',
                                            style: TextStyle(
                                              fontSize: 16,
                                              fontWeight: FontWeight.w500,
                                            ),
                                          ),
                                          const SizedBox(height: 4),
                                          Text(
                                            'Deleted notes will appear here',
                                            style: Theme.of(
                                              context,
                                            ).textTheme.bodySmall?.copyWith(
                                              color:
                                                  Theme.of(context)
                                                      .colorScheme
                                                      .onSurfaceVariant,
                                            ),
                                          ),
                                        ],
                                      ),
                                    )
                                    : ListView.builder(
                                      controller: scrollController,
                                      padding: EdgeInsets.only(
                                        bottom:
                                            MediaQuery.viewPaddingOf(
                                              context,
                                            ).bottom +
                                            8,
                                      ),
                                      itemCount: provider.trashedNotes.length,
                                      itemBuilder: (_, i) {
                                        final note = provider.trashedNotes[i];
                                        return ListTile(
                                          title: Text(
                                            note.title.isEmpty
                                                ? 'Untitled'
                                                : note.title,
                                            maxLines: 1,
                                            overflow: TextOverflow.ellipsis,
                                          ),
                                          subtitle: Text(
                                            DateFormat.yMMMd().format(
                                              note.deletedAt!,
                                            ),
                                            style:
                                                Theme.of(
                                                  context,
                                                ).textTheme.bodySmall,
                                          ),
                                          leading: const Icon(
                                            Icons.delete_outline,
                                          ),
                                          trailing: Row(
                                            mainAxisSize: MainAxisSize.min,
                                            children: [
                                              IconButton(
                                                icon: const Icon(Icons.restore),
                                                tooltip: 'Restore',
                                                onPressed:
                                                    () =>
                                                        provider.restore(note),
                                              ),
                                              IconButton(
                                                icon: Icon(
                                                  Icons.delete_forever,
                                                  color:
                                                      Theme.of(
                                                        context,
                                                      ).colorScheme.error,
                                                ),
                                                tooltip: 'Delete permanently',
                                                onPressed: () async {
                                                  final confirmed = await showDialog<
                                                    bool
                                                  >(
                                                    context: context,
                                                    builder:
                                                        (ctx) => AlertDialog(
                                                          title: const Text(
                                                            'Delete Permanently',
                                                          ),
                                                          content: Text(
                                                            'Permanently delete "${note.title.isNotEmpty ? note.title : 'Untitled'}"? This action cannot be undone.',
                                                          ),
                                                          actions: [
                                                            TextButton(
                                                              onPressed:
                                                                  () =>
                                                                      Navigator.pop(
                                                                        ctx,
                                                                        false,
                                                                      ),
                                                              child: const Text(
                                                                'Cancel',
                                                              ),
                                                            ),
                                                            TextButton(
                                                              onPressed:
                                                                  () =>
                                                                      Navigator.pop(
                                                                        ctx,
                                                                        true,
                                                                      ),
                                                              child: Text(
                                                                'Delete',
                                                                style: TextStyle(
                                                                  color:
                                                                      Theme.of(
                                                                        context,
                                                                      ).colorScheme.error,
                                                                ),
                                                              ),
                                                            ),
                                                          ],
                                                        ),
                                                  );
                                                  if (confirmed == true) {
                                                    await provider.delete(
                                                      note.id!,
                                                    );
                                                  }
                                                },
                                              ),
                                            ],
                                          ),
                                        );
                                      },
                                    ),
                          ),
                        ],
                      ),
                ),
          ),
    );
  }
}

/// Centres [child] in the available space, falling back to scrolling when the
/// pane is too short to hold it — used for the empty states, which would
/// otherwise overflow on short screens or at large system font sizes.
class _ScrollSafeCenter extends StatelessWidget {
  final Widget child;
  const _ScrollSafeCenter({required this.child});

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        return SingleChildScrollView(
          padding: const EdgeInsets.symmetric(vertical: 16),
          child: ConstrainedBox(
            constraints: BoxConstraints(
              minHeight:
                  constraints.hasBoundedHeight
                      ? (constraints.maxHeight - 32).clamp(0.0, double.infinity)
                      : 0,
            ),
            child: Center(child: child),
          ),
        );
      },
    );
  }
}

class _NoteCard extends StatelessWidget {
  final Note note;
  final bool grid;
  const _NoteCard({required this.note, required this.grid});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final provider = context.read<NotesProvider>();
    final isDark = theme.brightness == Brightness.dark;
    Color priorityTone(int priority) => switch (priority) {
      3 => isDark ? const Color(0xFFFF8A80) : const Color(0xFFB71C1C),
      2 => isDark ? const Color(0xFFFFB74D) : const Color(0xFF8F5200),
      _ => isDark ? const Color(0xFF4DD0E1) : const Color(0xFF006978),
    };

    Color? bg;
    if (note.color != null) {
      bg = Color(
        note.color!,
      ).withValues(alpha: theme.brightness == Brightness.dark ? 0.25 : 0.4);
    }

    final card = Card(
      color: bg,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppTheme.cardRadius),
        side: BorderSide(
          color:
              provider.selectedNotes.contains(note.id)
                  ? theme.colorScheme.primary
                  : theme.colorScheme.outlineVariant.withValues(alpha: 0.4),
          width: provider.selectedNotes.contains(note.id) ? 2 : 1,
        ),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppTheme.cardRadius),
        onTap:
            provider.isSelectionMode
                ? () {
                  HapticFeedback.selectionClick();
                  provider.toggleSelection(note.id!);
                }
                : () {
                  HapticFeedback.selectionClick();
                  Navigator.push(
                    context,
                    MaterialPageRoute(
                      builder:
                          (_) =>
                              NoteEditorScreen(note: note, provider: provider),
                    ),
                  );
                },
        onLongPress: () {
          HapticFeedback.mediumImpact();
          provider.toggleSelection(note.id!);
        },
        child: Padding(
          padding: EdgeInsets.all(grid ? 12 : 14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Wrap(
                      spacing: 4,
                      runSpacing: 4,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        if (note.pinned)
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 6,
                              vertical: 2,
                            ),
                            decoration: BoxDecoration(
                              color: theme.colorScheme.primaryContainer,
                              borderRadius: BorderRadius.circular(6),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(
                                  Icons.push_pin_rounded,
                                  size: 12,
                                  color: theme.colorScheme.onPrimaryContainer,
                                ),
                                const SizedBox(width: 2),
                                Text(
                                  'Pinned',
                                  style: TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.bold,
                                    color: theme.colorScheme.onPrimaryContainer,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        if (note.favorite)
                          Icon(
                            Icons.star_rounded,
                            size: 16,
                            color: theme.colorScheme.tertiary,
                          ),
                        if (note.reminderTime != null)
                          Icon(
                            Icons.notifications_active_rounded,
                            size: 14,
                            color: theme.colorScheme.secondary,
                          ),
                        if (note.priority > 0)
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 6,
                              vertical: 2,
                            ),
                            decoration: BoxDecoration(
                              color: switch (note.priority) {
                                3 =>
                                  theme.brightness == Brightness.dark
                                      ? const Color(0xFF5C1D1D)
                                      : const Color(0xFFFFEBEE),
                                2 =>
                                  theme.brightness == Brightness.dark
                                      ? const Color(0xFF5C3A1D)
                                      : const Color(0xFFFFF3E0),
                                _ =>
                                  theme.brightness == Brightness.dark
                                      ? const Color(0xFF1D4A5C)
                                      : const Color(0xFFE0F7FA),
                              },
                              borderRadius: BorderRadius.circular(6),
                              border: Border.all(
                                color: switch (note.priority) {
                                  3 => const Color(
                                    0xFFE53935,
                                  ).withValues(alpha: 0.4),
                                  2 => const Color(
                                    0xFFFB8C00,
                                  ).withValues(alpha: 0.4),
                                  _ => const Color(
                                    0xFF00ACC1,
                                  ).withValues(alpha: 0.4),
                                },
                                width: 1,
                              ),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(
                                  switch (note.priority) {
                                    3 => Icons.local_fire_department_rounded,
                                    2 => Icons.bolt_rounded,
                                    _ => Icons.arrow_downward_rounded,
                                  },
                                  size: 11,
                                  color: priorityTone(note.priority),
                                ),
                                const SizedBox(width: 2),
                                Text(
                                  switch (note.priority) {
                                    3 => 'High',
                                    2 => 'Med',
                                    _ => 'Low',
                                  },
                                  style: TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.w700,
                                    color: priorityTone(note.priority),
                                  ),
                                ),
                              ],
                            ),
                          ),
                      ],
                    ),
                  ),
                  if (provider.isSelectionMode)
                    Icon(
                      provider.selectedNotes.contains(note.id)
                          ? Icons.check_circle_rounded
                          : Icons.circle_outlined,
                      size: 20,
                      color:
                          provider.selectedNotes.contains(note.id)
                              ? theme.colorScheme.primary
                              : theme.colorScheme.outline,
                    ),
                ],
              ),
              const SizedBox(height: 8),
              Text(
                note.title.isEmpty ? 'Untitled Note' : note.title,
                maxLines: grid ? 1 : 2,
                overflow: TextOverflow.ellipsis,
                style: theme.textTheme.titleMedium?.copyWith(
                  fontWeight: FontWeight.w700,
                  fontSize: 16,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                deltaToPlainText(note.content).trim().isEmpty
                    ? 'No additional text'
                    : deltaToPlainText(note.content),
                maxLines: grid ? 3 : 2,
                overflow: TextOverflow.ellipsis,
                style: theme.textTheme.bodySmall?.copyWith(
                  color: theme.colorScheme.onSurfaceVariant,
                  height: 1.35,
                ),
              ),
              const SizedBox(height: 8),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Builder(
                      builder: (_) {
                        final rawText = deltaToPlainText(note.content).trim();
                        final words =
                            rawText.isEmpty
                                ? 0
                                : rawText
                                    .split(RegExp(r'\s+'))
                                    .where((w) => w.isNotEmpty)
                                    .length;
                        return Text(
                          '${_formatNoteDate(note.updatedAt)}${words > 0 ? ' • $words word${words > 1 ? 's' : ''}' : ''}',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w500,
                            color: theme.colorScheme.onSurfaceVariant,
                          ),
                          overflow: TextOverflow.ellipsis,
                        );
                      },
                    ),
                  ),
                  if (note.color != null) ...[
                    const SizedBox(width: 6),
                    Container(
                      width: 8,
                      height: 8,
                      decoration: BoxDecoration(
                        color: Color(note.color!),
                        shape: BoxShape.circle,
                      ),
                    ),
                  ],
                ],
              ),
            ],
          ),
        ),
      ),
    );

    return Dismissible(
      key: ValueKey(note.id),
      direction:
          grid ? DismissDirection.endToStart : DismissDirection.horizontal,
      background: Container(
        color: theme.colorScheme.primaryContainer,
        alignment: Alignment.centerLeft,
        padding: const EdgeInsets.only(left: 16),
        child: Icon(
          note.pinned ? Icons.push_pin_outlined : Icons.push_pin_rounded,
          color: theme.colorScheme.onPrimaryContainer,
        ),
      ),
      secondaryBackground: Container(
        color: theme.colorScheme.errorContainer,
        alignment: Alignment.centerRight,
        padding: const EdgeInsets.only(right: 16),
        child: Icon(
          Icons.delete_outline,
          color: theme.colorScheme.onErrorContainer,
        ),
      ),
      confirmDismiss: (direction) async {
        HapticFeedback.mediumImpact();
        if (direction == DismissDirection.startToEnd) {
          await provider.togglePin(note);
          if (context.mounted) {
            showSuccessSnackBar(context, note.pinned ? 'Unpinned' : 'Pinned');
          }
          return false;
        }
        return true;
      },
      onDismissed: (_) {
        provider.trash(note);
        if (context.mounted) {
          showActionSnackBar(
            context,
            'Note moved to trash',
            actionLabel: 'Undo',
            onAction: () => provider.restore(note),
          );
        }
      },
      child: card,
    );
  }

  static String _formatNoteDate(DateTime dt) {
    final now = DateTime.now();
    final diff = now.difference(dt);
    if (diff.inMinutes < 1) {
      return 'Just now';
    }
    if (diff.inHours < 1) {
      return '${diff.inMinutes}m ago';
    }
    if (diff.inDays < 1 && now.day == dt.day) {
      return 'Today ${DateFormat('h:mm a').format(dt)}';
    }
    if (diff.inDays < 2 && now.day - dt.day == 1) {
      return 'Yesterday';
    }
    if (now.year == dt.year) {
      return DateFormat('MMM d').format(dt);
    }
    return DateFormat('MMM d, y').format(dt);
  }
}

class NoteEditorScreen extends StatefulWidget {
  final Note? note;
  final NotesProvider provider;
  const NoteEditorScreen({super.key, this.note, required this.provider});

  @override
  State<NoteEditorScreen> createState() => _NoteEditorScreenState();
}

class _NoteEditorScreenState extends State<NoteEditorScreen>
    with WidgetsBindingObserver {
  late QuillController _controller;
  late TextEditingController _titleController;
  final FocusNode _editorFocus = FocusNode();
  final ScrollController _editorScroll = ScrollController();
  bool _saving = false;
  bool _isDirty = false;
  String _saveStatus = '';
  Note? _editingNote;
  bool _isExiting = false;

  /// What is stored for this note, so "dirty" means the text really differs
  /// rather than "a listener fired" (moving the cursor fires one too).
  String _savedTitle = '';
  String _savedContent = '';

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _editingNote = widget.note;
    _titleController = TextEditingController(text: _editingNote?.title ?? '');
    if (_editingNote != null && _editingNote!.content.isNotEmpty) {
      try {
        final delta = jsonDecode(_editingNote!.content);
        _controller = QuillController(
          document: Document.fromJson(delta),
          selection: const TextSelection.collapsed(offset: 0),
        );
      } catch (_) {
        _controller = QuillController.basic();
      }
    } else {
      _controller = QuillController.basic();
    }
    _savedTitle = _titleController.text;
    _savedContent = _currentContent();
    _titleController.addListener(_onEdited);
    _controller.addListener(_onEdited);
  }

  String _currentContent() =>
      jsonEncode(_controller.document.toDelta().toJson());

  void _onEdited() {
    final dirty =
        _titleController.text != _savedTitle ||
        _currentContent() != _savedContent;
    // setState, so PopScope.canPop is rebuilt: without it a back gesture
    // after typing still saw "clean" and closed the editor unsaved.
    if (dirty != _isDirty && mounted) setState(() => _isDirty = dirty);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _titleController.dispose();
    _controller.dispose();
    _editorFocus.dispose();
    _editorScroll.dispose();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    // Save quietly when the app goes to the background, but keep the editor
    // open: closing it here meant coming back to the list mid-sentence.
    if (state == AppLifecycleState.paused && !_saving) {
      _persist(close: false);
    }
  }

  Future<void> _updateNote(Note Function(Note) updater) async {
    final now = DateTime.now();
    // Start from what is on screen, not the last saved copy, so changing a
    // colour or a star never writes stale text over what was just typed.
    final current = (_editingNote ??
            Note(title: '', content: '', createdAt: now, updatedAt: now))
        .copyWith(
          title: _titleController.text,
          content: _currentContent(),
          updatedAt: now,
        );
    final updated = updater(current);
    final id = await widget.provider.save(updated);
    if (mounted) {
      setState(() {
        _editingNote = updated.copyWith(id: id);
        _savedTitle = updated.title;
        _savedContent = updated.content;
        _isDirty = false;
      });
    }
  }

  void _save() => _persist(close: true);

  Future<void> _persist({required bool close}) async {
    if (_saving) return;
    final title = _titleController.text.trim();
    final content = _currentContent();
    final plainText = deltaToPlainText(content).trim();

    // A brand-new note with nothing in it is discarded, not stored.
    if (_editingNote == null && title.isEmpty && plainText.isEmpty) {
      if (close) {
        _isExiting = true;
        Navigator.pop(context);
      }
      return;
    }
    if (!close && !_isDirty) return;

    setState(() {
      _saving = true;
      _saveStatus = 'Saving...';
    });
    final note = Note(
      id: _editingNote?.id,
      title: _titleController.text,
      content: content,
      pinned: _editingNote?.pinned ?? false,
      favorite: _editingNote?.favorite ?? false,
      color: _editingNote?.color,
      archived: _editingNote?.archived ?? false,
      reminderTime: _editingNote?.reminderTime,
      priority: _editingNote?.priority ?? 0,
      createdAt: _editingNote?.createdAt ?? DateTime.now(),
      updatedAt: DateTime.now(),
    );
    final id = await widget.provider.save(note);
    if (!mounted) return;
    setState(() {
      _editingNote = note.copyWith(id: id);
      _savedTitle = note.title;
      _savedContent = content;
      _isDirty = false;
      _saving = false;
      _saveStatus = 'Saved';
      if (close) _isExiting = true;
    });
    if (close) {
      Navigator.pop(context);
      return;
    }
    Future.delayed(const Duration(seconds: 2), () {
      if (mounted) setState(() => _saveStatus = '');
    });
  }

  void _share() {
    final text =
        '${_titleController.text}\n\n${deltaToPlainText(jsonEncode(_controller.document.toDelta().toJson()))}';
    Share.share(text);
  }

  Future<void> _pickReminder() async {
    final now = DateTime.now();
    final existing = _editingNote?.reminderTime;
    // A reminder that already fired is in the past, and showDatePicker
    // asserts when the initial date is before firstDate.
    final initial =
        existing != null && existing.isAfter(now)
            ? existing
            : now.add(const Duration(hours: 1));
    final date = await showDatePicker(
      context: context,
      initialDate: initial,
      firstDate: DateTime(now.year, now.month, now.day),
      lastDate: now.add(const Duration(days: 365 * 2)),
    );
    if (date == null || !mounted) return;
    final time = await showTimePicker(
      context: context,
      initialTime: TimeOfDay.fromDateTime(initial),
    );
    if (time == null || !mounted) return;
    final scheduled = DateTime(
      date.year,
      date.month,
      date.day,
      time.hour,
      time.minute,
    );
    if (!scheduled.isAfter(DateTime.now())) {
      showErrorSnackBar(context, 'Pick a time in the future for the reminder');
      return;
    }
    await _updateNote((n) => n.copyWith(reminderTime: scheduled));
    if (mounted) {
      showSuccessSnackBar(
        context,
        'Reminder set for ${DateFormat.MMMd().add_jm().format(scheduled)}',
      );
    }
  }

  void _duplicate() async {
    // Keep any edits to this note before leaving it for the list.
    await _persist(close: false);
    if (!mounted) return;
    final note = Note(
      title: '${_titleController.text} (Copy)',
      content: jsonEncode(_controller.document.toDelta().toJson()),
      pinned: _editingNote?.pinned ?? false,
      favorite: _editingNote?.favorite ?? false,
      color: _editingNote?.color,
      archived: _editingNote?.archived ?? false,
      reminderTime: _editingNote?.reminderTime,
      priority: _editingNote?.priority ?? 0,
      createdAt: DateTime.now(),
      updatedAt: DateTime.now(),
    );
    await widget.provider.save(note);
    if (mounted) {
      showSuccessSnackBar(context, 'Note duplicated');
      Navigator.pop(context);
    }
  }

  void _pickColor() async {
    final currentColor =
        _editingNote?.color != null ? Color(_editingNote!.color!) : null;
    final chosen = await showAppColorPickerSheet(
      context: context,
      currentColor: currentColor,
      title: 'Note Color',
      allowNone: true,
      presets: appNoteColorPresets,
    );
    if (chosen != null && mounted) {
      final isNone = chosen.toARGB32() == 0;
      await _updateNote(
        (n) => n.copyWith(color: isNone ? null : chosen.toARGB32()),
      );
    }
  }

  String _priorityLabel(int priority) {
    switch (priority) {
      case 3:
        return 'High Priority';
      case 2:
        return 'Medium Priority';
      case 1:
        return 'Low Priority';
      default:
        return 'No Priority';
    }
  }

  String _priorityDescription(int priority) {
    switch (priority) {
      case 3:
        return 'Requires immediate attention';
      case 2:
        return 'Important but not urgent';
      case 1:
        return 'Nice to have / Low urgency';
      default:
        return 'Standard priority';
    }
  }

  void _showPriorityPicker() {
    showModalBottomSheet(
      context: context,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(
          top: Radius.circular(AppTheme.sheetRadius),
        ),
      ),
      builder:
          (sheetCtx) => SafeArea(
            child: Padding(
              padding: const EdgeInsets.only(bottom: 16),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    'Set Priority',
                    style: Theme.of(context).textTheme.titleMedium,
                  ),
                  const SizedBox(height: 12),
                  ...List.generate(4, (i) {
                    final label = _priorityLabel(i);
                    final description = _priorityDescription(i);
                    final isSel = (_editingNote?.priority ?? 0) == i;
                    return ListTile(
                      title: Text(label),
                      subtitle: Text(
                        description,
                        style: Theme.of(context).textTheme.bodySmall?.copyWith(
                          color: Theme.of(context).colorScheme.onSurfaceVariant,
                        ),
                      ),
                      trailing:
                          isSel
                              ? Icon(
                                Icons.check,
                                color: Theme.of(context).colorScheme.primary,
                              )
                              : null,
                      onTap: () async {
                        final nav = Navigator.of(sheetCtx);
                        await _updateNote((n) => n.copyWith(priority: i));
                        nav.pop();
                      },
                    );
                  }),
                ],
              ),
            ),
          ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final Color? noteBg =
        _editingNote?.color != null
            ? Color.alphaBlend(
              Color(
                _editingNote!.color!,
              ).withValues(alpha: isDark ? 0.22 : 0.35),
              theme.colorScheme.surface,
            )
            : null;
    final mutedStyle = theme.textTheme.bodySmall?.copyWith(
      color: theme.colorScheme.onSurfaceVariant,
    );

    return PopScope(
      canPop: _isExiting || !_isDirty,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop && !_saving && _isDirty) _save();
      },
      child: Scaffold(
        backgroundColor: noteBg,
        resizeToAvoidBottomInset: true,
        appBar: AppBar(
          backgroundColor: noteBg,
          scrolledUnderElevation: 0,
          actions: [
            IconButton(
              icon: Icon(
                _editingNote?.favorite == true
                    ? Icons.star_rounded
                    : Icons.star_border_rounded,
                color:
                    _editingNote?.favorite == true
                        ? theme.colorScheme.tertiary
                        : null,
              ),
              tooltip:
                  _editingNote?.favorite == true
                      ? 'Remove from favorites'
                      : 'Favorite',
              onPressed:
                  () => _updateNote((n) => n.copyWith(favorite: !n.favorite)),
            ),
            IconButton(
              icon: const Icon(Icons.palette_outlined),
              tooltip: 'Change color',
              onPressed: _pickColor,
            ),
            IconButton(
              icon: Icon(
                _editingNote?.reminderTime != null
                    ? Icons.notifications_active_rounded
                    : Icons.notifications_none_rounded,
              ),
              tooltip:
                  _editingNote?.reminderTime != null
                      ? 'Edit reminder'
                      : 'Set reminder',
              onPressed: _pickReminder,
              color:
                  _editingNote?.reminderTime != null
                      ? theme.colorScheme.primary
                      : null,
            ),
            PopupMenuButton<String>(
              tooltip: 'More',
              onSelected: (v) async {
                if (v == 'duplicate') {
                  _duplicate();
                } else if (v == 'share') {
                  _share();
                } else if (v == 'pin') {
                  _updateNote((n) => n.copyWith(pinned: !n.pinned));
                } else if (v == 'archive') {
                  final archiving = _editingNote?.archived != true;
                  await _updateNote((n) => n.copyWith(archived: archiving));
                  if (!context.mounted) return;
                  _isExiting = true;
                  Navigator.pop(context);
                  showSuccessSnackBar(
                    context,
                    archiving ? 'Note archived' : 'Note unarchived',
                  );
                } else if (v == 'priority') {
                  _showPriorityPicker();
                } else if (v == 'delete') {
                  _confirmDeleteNote();
                }
              },
              itemBuilder:
                  (ctx) => <PopupMenuEntry<String>>[
                    _menuItem(
                      'pin',
                      _editingNote?.pinned == true
                          ? Icons.push_pin_outlined
                          : Icons.push_pin_rounded,
                      _editingNote?.pinned == true ? 'Unpin' : 'Pin',
                    ),
                    _menuItem(
                      'priority',
                      Icons.flag_outlined,
                      'Priority: ${_priorityLabel(_editingNote?.priority ?? 0)}',
                    ),
                    _menuItem('duplicate', Icons.copy_rounded, 'Duplicate'),
                    _menuItem('share', Icons.share_outlined, 'Share'),
                    _menuItem(
                      'archive',
                      _editingNote?.archived == true
                          ? Icons.unarchive_outlined
                          : Icons.archive_outlined,
                      _editingNote?.archived == true ? 'Unarchive' : 'Archive',
                    ),
                    if (_editingNote?.id != null) ...[
                      const PopupMenuDivider(),
                      PopupMenuItem<String>(
                        value: 'delete',
                        child: Row(
                          children: [
                            Icon(
                              Icons.delete_outline_rounded,
                              color: Theme.of(ctx).colorScheme.error,
                              size: 20,
                            ),
                            const SizedBox(width: 12),
                            Text(
                              'Delete Note',
                              style: TextStyle(
                                color: Theme.of(ctx).colorScheme.error,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ],
            ),
            IconButton(
              icon:
                  _saving
                      ? const SizedBox(
                        width: 20,
                        height: 20,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      )
                      : const Icon(Icons.check_rounded),
              tooltip: 'Save',
              onPressed: _saving ? null : _save,
            ),
            const SizedBox(width: 4),
          ],
        ),
        body: SafeArea(
          top: false,
          child: Column(
            children: [
              // The title lives in the page, not squeezed into the app bar
              // between five action buttons where it had ~60px to show.
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 0, 20, 0),
                child: TextField(
                  controller: _titleController,
                  // A new note starts with the cursor in the title.
                  autofocus: widget.note == null,
                  textCapitalization: TextCapitalization.sentences,
                  textInputAction: TextInputAction.next,
                  onSubmitted: (_) => _editorFocus.requestFocus(),
                  maxLength: 100,
                  maxLines: 2,
                  minLines: 1,
                  style: theme.textTheme.headlineSmall?.copyWith(
                    fontWeight: FontWeight.w700,
                    letterSpacing: -0.3,
                  ),
                  decoration: InputDecoration(
                    hintText: 'Title',
                    hintStyle: theme.textTheme.headlineSmall?.copyWith(
                      fontWeight: FontWeight.w700,
                      color: theme.colorScheme.onSurfaceVariant.withValues(
                        alpha: 0.5,
                      ),
                    ),
                    border: InputBorder.none,
                    enabledBorder: InputBorder.none,
                    focusedBorder: InputBorder.none,
                    filled: false,
                    isDense: true,
                    contentPadding: const EdgeInsets.symmetric(vertical: 8),
                  ),
                  buildCounter: (
                    context, {
                    required currentLength,
                    required isFocused,
                    maxLength,
                  }) {
                    if (!isFocused || currentLength < 80) return null;
                    return Text(
                      '$currentLength/$maxLength',
                      style: theme.textTheme.bodySmall?.copyWith(
                        color: theme.colorScheme.error,
                      ),
                    );
                  },
                ),
              ),
              if (_editingNote?.reminderTime != null ||
                  (_editingNote?.priority ?? 0) > 0)
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 0, 16, 8),
                  child: Align(
                    alignment: Alignment.centerLeft,
                    child: Wrap(
                      spacing: 8,
                      runSpacing: 4,
                      children: [
                        if (_editingNote?.reminderTime != null)
                          InputChip(
                            avatar: const Icon(
                              Icons.notifications_active_rounded,
                              size: 16,
                            ),
                            label: Text(
                              DateFormat.MMMd().add_jm().format(
                                _editingNote!.reminderTime!,
                              ),
                            ),
                            tooltip: 'Edit reminder',
                            onPressed: _pickReminder,
                            deleteButtonTooltipMessage: 'Remove reminder',
                            onDeleted:
                                () => _updateNote(
                                  (n) => n.copyWith(reminderTime: null),
                                ),
                          ),
                        if ((_editingNote?.priority ?? 0) > 0)
                          ActionChip(
                            avatar: const Icon(Icons.flag_rounded, size: 16),
                            label: Text(_priorityLabel(_editingNote!.priority)),
                            tooltip: 'Change priority',
                            onPressed: _showPriorityPicker,
                          ),
                      ],
                    ),
                  ),
                ),
              Container(
                decoration: BoxDecoration(
                  border: Border.symmetric(
                    horizontal: BorderSide(
                      color: theme.colorScheme.outlineVariant.withValues(
                        alpha: 0.6,
                      ),
                    ),
                  ),
                ),
                child: QuillSimpleToolbar(
                  controller: _controller,
                  config: const QuillSimpleToolbarConfig(
                    // One row that scrolls sideways, instead of the buttons
                    // wrapping onto a second row and eating editor space.
                    multiRowsDisplay: false,
                    color: Colors.transparent,
                    showBoldButton: true,
                    showItalicButton: true,
                    showUnderLineButton: true,
                    showStrikeThrough: true,
                    showListNumbers: true,
                    showListBullets: true,
                    showListCheck: true,
                    showQuote: true,
                    showClearFormat: true,
                    showBackgroundColorButton: false,
                    showColorButton: false,
                    showSubscript: false,
                    showSuperscript: false,
                    showInlineCode: false,
                    showCodeBlock: false,
                    showIndent: false,
                    showDirection: false,
                    showLink: false,
                    showSearchButton: false,
                    showFontFamily: false,
                    showFontSize: false,
                    showSmallButton: false,
                    showAlignmentButtons: false,
                    showLineHeightButton: false,
                  ),
                ),
              ),
              Expanded(
                child: QuillEditor.basic(
                  controller: _controller,
                  focusNode: _editorFocus,
                  scrollController: _editorScroll,
                  config: const QuillEditorConfig(
                    placeholder: 'Start writing…',
                    padding: EdgeInsets.fromLTRB(20, 16, 20, 24),
                  ),
                ),
              ),
              Container(
                padding: const EdgeInsets.fromLTRB(20, 8, 20, 8),
                decoration: BoxDecoration(
                  border: Border(
                    top: BorderSide(
                      color: theme.colorScheme.outlineVariant.withValues(
                        alpha: 0.6,
                      ),
                    ),
                  ),
                ),
                child: Row(
                  children: [
                    // Rebuilds with the document so the count is live.
                    ListenableBuilder(
                      listenable: _controller,
                      builder:
                          (context, _) => Text(
                            _wordCount(_currentContent()),
                            style: mutedStyle,
                          ),
                    ),
                    if (_saveStatus.isNotEmpty) ...[
                      const SizedBox(width: 12),
                      if (_saveStatus == 'Saving...') ...[
                        const SizedBox(
                          width: 12,
                          height: 12,
                          child: CircularProgressIndicator(strokeWidth: 1.5),
                        ),
                        const SizedBox(width: 4),
                      ],
                      Text(_saveStatus, style: mutedStyle),
                    ],
                    if (_editingNote != null) ...[
                      const SizedBox(width: 12),
                      Expanded(
                        child: Text(
                          'Edited ${DateFormat.yMMMd().add_jm().format(_editingNote!.updatedAt)}',
                          style: theme.textTheme.labelSmall?.copyWith(
                            color: theme.colorScheme.onSurfaceVariant,
                          ),
                          textAlign: TextAlign.end,
                          overflow: TextOverflow.ellipsis,
                          maxLines: 1,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  PopupMenuItem<String> _menuItem(String value, IconData icon, String label) {
    return PopupMenuItem<String>(
      value: value,
      child: Row(
        children: [
          Icon(icon, size: 20),
          const SizedBox(width: 12),
          Flexible(child: Text(label, overflow: TextOverflow.ellipsis)),
        ],
      ),
    );
  }

  void _confirmDeleteNote() {
    if (_editingNote?.id == null) return;
    final note = _editingNote!;
    final theme = Theme.of(context);
    showDialog(
      context: context,
      builder:
          (ctx) => AlertDialog(
            icon: Icon(
              Icons.delete_outline_rounded,
              color: theme.colorScheme.error,
              size: 28,
            ),
            title: const Text('Move to Trash'),
            content: Text(
              'Move "${note.title.isNotEmpty ? note.title : 'Untitled Note'}" to trash?',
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
                  Navigator.pop(context);
                  widget.provider.trash(note);
                  showActionSnackBar(
                    context,
                    'Note moved to trash',
                    actionLabel: 'Undo',
                    onAction: () => widget.provider.restore(note),
                  );
                },
                style: FilledButton.styleFrom(
                  backgroundColor: theme.colorScheme.error,
                  foregroundColor: theme.colorScheme.onError,
                ),
                child: const Text('Delete'),
              ),
            ],
          ),
    );
  }

  ThemeData get theme => Theme.of(context);
}
