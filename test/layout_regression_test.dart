// Layout regression gate.
//
// Pumps every screen — and the editors, dialogs and bottom sheets behind them —
// across a matrix of device sizes, text scales and calculator modes, and fails
// on any RenderFlex overflow. Each finding names the source location, so a
// failure points straight at the widget that broke.
//
// Run the populated variant too, which exercises the states that only appear
// once there is data in the app:
//
//   flutter test test/ui_overflow_audit_test.dart
//   flutter test test/ui_overflow_audit_test.dart --dart-define=POPULATED=true
import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_quill/flutter_quill.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:provider/provider.dart';
import 'package:mocktail/mocktail.dart';
import 'package:sqflite_common_ffi/sqflite_ffi.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:personal_app/main.dart';
import 'package:personal_app/features/notes.dart';
import 'package:personal_app/features/habits.dart';
import 'package:personal_app/features/calendar.dart';
import 'package:personal_app/features/calculator.dart';
import 'package:personal_app/features/life.dart';
import 'package:personal_app/features/settings_provider.dart';
import 'package:personal_app/services/notification_service.dart';
import 'package:personal_app/database.dart';
import 'package:personal_app/theme/app_theme.dart';

class MockNotificationService extends Mock implements NotificationService {}

class MockAppDatabase extends Mock implements AppDatabase {}

class MockDatabase extends Mock implements Database {}

final List<String> report = [];

String _iso(DateTime d) => d.toIso8601String();

/// Fixture rows so the audit also measures populated states (note cards,
/// agenda rows, calculator history), not just the empty states.
List<Map<String, Object?>> _rowsFor(String table) {
  final now = DateTime.now();
  switch (table) {
    case 'notes':
      return List.generate(
        6,
        (i) => <String, Object?>{
          'id': i + 1,
          'title':
              i.isEven
                  ? 'A deliberately long note title that should ellipsize $i'
                  : 'Note $i',
          'content':
              '[{"insert":"Body copy for note $i that runs on for a while.\\n"}]',
          'pinned': i == 0 ? 1 : 0,
          'favorite': i == 1 ? 1 : 0,
          'color': null,
          'archived': 0,
          'deleted_at': null,
          'reminder_time':
              i == 2 ? _iso(now.add(const Duration(days: 1))) : null,
          'priority': i % 3,
          'created_at': _iso(now.subtract(Duration(days: i))),
          'updated_at': _iso(now.subtract(Duration(days: i))),
        },
      );
    case 'calendar_events':
      return List.generate(
        5,
        (i) => <String, Object?>{
          'id': i + 1,
          'title': 'An event with a fairly long title number $i',
          'date': _iso(DateTime(now.year, now.month, now.day)),
          'time': '0${8 + i}:30',
          'notes': 'Notes for event $i',
          'category': ['Work', 'Personal', 'Urgent'][i % 3],
          'recurrence': 'none',
          'recurrence_end': null,
        },
      );
    case 'calculator_history':
      return List.generate(
        8,
        (i) => <String, Object?>{
          'id': i + 1,
          'expression': '123456 × 78901 + $i',
          'result': '${9740660706 + i}',
          'created_at': _iso(now.subtract(Duration(minutes: i))),
        },
      );
    case 'habits':
      return List.generate(
        5,
        (i) => <String, Object?>{
          'id': i + 1,
          'name':
              i.isEven ? 'A habit with a long descriptive name $i' : 'Habit $i',
          'icon': 'star',
          'color': 4284993700,
          'reminder_time': i == 0 ? '07:30' : null,
          'reminder_days': null,
          'created_at': _iso(now.subtract(Duration(days: 30 + i))),
          'display_order': i,
          'habit_type': i == 4 ? 'count' : 'yes_no',
          'target_count': i == 4 ? 8 : 0,
        },
      );
    case 'habit_logs':
      return List.generate(
        20,
        (i) => <String, Object?>{
          'id': i + 1,
          'habit_id': (i % 5) + 1,
          'date': _iso(now.subtract(Duration(days: i ~/ 5))).split('T').first,
          'count': 1,
          'created_at': _iso(now),
        },
      );
    default:
      return const [];
  }
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  sqfliteFfiInit();
  databaseFactory = databaseFactoryFfi;

  TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
      .setMockMethodCallHandler(
        const MethodChannel('plugins.flutter.io/local_auth'),
        (MethodCall c) async =>
            c.method == 'authenticate'
                ? true
                : (c.method == 'isDeviceSupported'
                    ? true
                    : (c.method == 'getEnrolledBiometrics'
                        ? <String>[]
                        : false)),
      );
  TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
      .setMockMethodCallHandler(
        const MethodChannel('dev.fluttercommunity.plus/package_info'),
        (MethodCall c) async => <String, dynamic>{
          'appName': 'Personal App',
          'packageName': 'com.example.personal_app',
          'version': '1.5.1',
          'buildNumber': '7',
        },
      );

  late SharedPreferences testPrefs;
  const populated = bool.fromEnvironment('POPULATED', defaultValue: false);

  setUp(() async {
    SharedPreferences.setMockInitialValues({'onboarding_complete_v1': true});
    testPrefs = await SharedPreferences.getInstance();
    final mockDb = MockDatabase();
    final mockAppDb = MockAppDatabase();
    when(() => mockAppDb.database).thenAnswer((_) async => mockDb);
    AppDatabase.setInstanceForTesting(mockAppDb);
    when(
      () => mockDb.query(
        any(),
        where: any(named: 'where'),
        whereArgs: any(named: 'whereArgs'),
        orderBy: any(named: 'orderBy'),
        limit: any(named: 'limit'),
      ),
    ).thenAnswer(
      (inv) async =>
          populated ? _rowsFor(inv.positionalArguments.first as String) : [],
    );
    when(() => mockDb.rawQuery(any(), any())).thenAnswer((_) async => []);
    when(() => mockDb.rawQuery(any())).thenAnswer((_) async => []);
    when(() => mockDb.insert(any(), any())).thenAnswer((_) async => 0);
    when(
      () => mockDb.update(
        any(),
        any(),
        where: any(named: 'where'),
        whereArgs: any(named: 'whereArgs'),
      ),
    ).thenAnswer((_) async => 0);
    when(
      () => mockDb.delete(
        any(),
        where: any(named: 'where'),
        whereArgs: any(named: 'whereArgs'),
      ),
    ).thenAnswer((_) async => 0);
  });

  tearDown(() => AppDatabase.clearInstanceForTesting());

  Widget app({
    required double textScale,
    bool sci = false,
    Brightness brightness = Brightness.light,
  }) {
    return MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => NotesProvider()),
        ChangeNotifierProvider(
          create: (_) => HabitsProvider(MockNotificationService()),
        ),
        ChangeNotifierProvider(create: (_) => CalendarProvider()),
        ChangeNotifierProvider(create: (_) => CalculatorProvider()),
        ChangeNotifierProvider(create: (_) => LifeProvider()),
        ChangeNotifierProvider(
          create: (_) {
            final s = SettingsProvider(prefs: testPrefs);
            if (sci) s.setScientificMode(true);
            return s;
          },
        ),
      ],
      child: MaterialApp(
        localizationsDelegates: const [
          FlutterQuillLocalizations.delegate,
          GlobalMaterialLocalizations.delegate,
          GlobalWidgetsLocalizations.delegate,
        ],
        supportedLocales: const [Locale('en')],
        theme:
            brightness == Brightness.dark
                ? AppTheme.darkTheme(Colors.blue)
                : AppTheme.lightTheme(Colors.blue),
        builder:
            (ctx, child) => MediaQuery(
              data: MediaQuery.of(
                ctx,
              ).copyWith(textScaler: TextScaler.linear(textScale)),
              child: child!,
            ),
        home: const MainScreen(),
      ),
    );
  }

  const devices = <String, Size>{
    'small-320x568': Size(320, 568),
    'compact-360x640': Size(360, 640),
    'common-393x873': Size(393, 873),
    'large-411x914': Size(411, 914),
    'landscape-740x360': Size(740, 360),
    'tablet-800x1280': Size(800, 1280),
  };
  const tabs = ['Settings', 'Habits', 'Calendar', 'Calc', 'Life', 'Notes'];

  const brightness =
      bool.fromEnvironment('DARK', defaultValue: false)
          ? Brightness.dark
          : Brightness.light;

  for (final scale in [1.0, 1.3]) {
    for (final sci in [false, true]) {
      for (final entry in devices.entries) {
        testWidgets('audit ${entry.key} scale=$scale sci=$sci', (tester) async {
          await tester.binding.setSurfaceSize(entry.value);
          tester.view.physicalSize = entry.value;
          tester.view.devicePixelRatio = 1.0;
          addTearDown(tester.view.reset);

          final errs = <String>[];
          final old = FlutterError.onError;
          FlutterError.onError = (d) {
            final s = d.exceptionAsString();
            if (s.contains('overflowed')) {
              final buf = StringBuffer(s.split('\n').first);
              final ctx = d.context?.toString() ?? '';
              buf.write(' :: ctx=$ctx');
              final full = d.toDiagnosticsNode().toStringDeep(
                minLevel: DiagnosticLevel.debug,
              );
              final locs =
                  RegExp(
                    r'[A-Za-z_]+\.dart:[0-9]+:[0-9]+',
                  ).allMatches(full).map((m) => m.group(0)!).toSet();
              buf.write(' :: LOC=${locs.take(8).join(" | ")}');
              final size = RegExp(
                r'size: Size\([^)]*\)',
              ).firstMatch(full)?.group(0);
              final cons = RegExp(
                r'constraints: BoxConstraints\([^)]*\)',
              ).firstMatch(full)?.group(0);
              buf.write(' :: $size :: $cons');
              errs.add(buf.toString());
            } else {
              old?.call(d);
            }
          };
          await tester.pumpWidget(
            app(textScale: scale, sci: sci, brightness: brightness),
          );
          await tester.pump(const Duration(milliseconds: 400));
          for (final e in errs.toSet()) {
            report.add(
              '${entry.key} scale=$scale sci=$sci | Notes(initial) | $e',
            );
          }

          for (var i = 0; i < tabs.length; i++) {
            errs.clear();
            final navFinder = find.byType(NavigationBar);
            final railFinder = find.byType(NavigationRail);
            try {
              if (navFinder.evaluate().isNotEmpty) {
                await tester.tap(
                  find.descendant(of: navFinder, matching: find.text(tabs[i])),
                  warnIfMissed: false,
                );
              } else if (railFinder.evaluate().isNotEmpty) {
                await tester.tap(
                  find.descendant(of: railFinder, matching: find.text(tabs[i])),
                  warnIfMissed: false,
                );
              }
              await tester.pump(const Duration(milliseconds: 400));
            } catch (e) {
              report.add(
                '${entry.key} scale=$scale sci=$sci | ${tabs[i]} | TAP-FAIL $e',
              );
            }
            for (final e in errs.toSet()) {
              report.add(
                '${entry.key} scale=$scale sci=$sci | ${tabs[i]} | $e',
              );
            }
          }

          // Sub-surfaces: editors, dialogs and bottom sheets are where the
          // tab sweep above never reaches.
          Future<void> openAndCheck(String label, Finder opener) async {
            if (opener.evaluate().isEmpty) return;
            errs.clear();
            try {
              await tester.tap(opener.first, warnIfMissed: false);
              await tester.pump(const Duration(milliseconds: 500));
            } catch (_) {
              return;
            }
            for (final e in errs.toSet()) {
              report.add('${entry.key} scale=$scale sci=$sci | $label | $e');
            }
            // Back out again.
            final nav = tester.state<NavigatorState>(
              find.byType(Navigator).first,
            );
            if (nav.canPop()) {
              nav.pop();
              await tester.pump(const Duration(milliseconds: 500));
            }
          }

          Future<void> onTab(String tab) async {
            final navFinder = find.byType(NavigationBar);
            final railFinder = find.byType(NavigationRail);
            final host =
                navFinder.evaluate().isNotEmpty ? navFinder : railFinder;
            if (host.evaluate().isEmpty) return;
            await tester.tap(
              find.descendant(of: host, matching: find.text(tab)),
              warnIfMissed: false,
            );
            await tester.pump(const Duration(milliseconds: 400));
          }

          await onTab('Notes');
          await openAndCheck('Notes>Editor', find.byType(FloatingActionButton));

          await onTab('Habits');
          await openAndCheck(
            'Habits>AddDialog',
            find.byIcon(Icons.add_rounded),
          );

          await onTab('Calendar');
          await openAndCheck(
            'Calendar>EventEditor',
            find.byType(FloatingActionButton),
          );

          await onTab('Calc');
          await openAndCheck('Calc>History', find.text('History'));

          await onTab('Settings');
          await openAndCheck('Settings>ColorPicker', find.text('More'));

          FlutterError.onError = old;

          final mine =
              report
                  .where(
                    (r) => r.startsWith('${entry.key} scale=$scale sci=$sci'),
                  )
                  .toList();
          expect(
            mine,
            isEmpty,
            reason:
                'Layout overflow on ${entry.key} at text scale $scale '
                '(scientific=$sci):\n${mine.join("\n")}',
          );
        });
      }
    }
  }

  tearDownAll(() {
    // ignore: avoid_print
    print('\n===== UI OVERFLOW AUDIT (${report.length} findings) =====');
    for (final r in report) {
      // ignore: avoid_print
      print(r);
    }
    // ignore: avoid_print
    print('===== END AUDIT =====\n');
  });
}
