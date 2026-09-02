// Accessibility audit.
//
// Checks every screen against Flutter's built-in accessibility guidelines:
// minimum tap-target size, labelled tap targets, and WCAG AA text contrast —
// the last in both light and dark themes, since contrast differs between them.
//
//   flutter test test/accessibility_test.dart
//   flutter test test/accessibility_test.dart --dart-define=DARK=true
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_quill/flutter_quill.dart';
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

String _iso(DateTime d) => d.toIso8601String();

List<Map<String, Object?>> _rowsFor(String table) {
  final now = DateTime.now();
  switch (table) {
    case 'notes':
      return List.generate(
        4,
        (i) => <String, Object?>{
          'id': i + 1,
          'title': 'Note $i',
          'content': '[{"insert":"Body copy for note $i.\\n"}]',
          'pinned': i == 0 ? 1 : 0,
          'favorite': i == 1 ? 1 : 0,
          'color': null,
          'archived': 0,
          'deleted_at': null,
          'reminder_time': null,
          'priority': i % 3,
          'created_at': _iso(now.subtract(Duration(days: i))),
          'updated_at': _iso(now.subtract(Duration(days: i))),
        },
      );
    case 'calendar_events':
      return List.generate(
        3,
        (i) => <String, Object?>{
          'id': i + 1,
          'title': 'Event $i',
          'date': _iso(DateTime(now.year, now.month, now.day)),
          'time': '0${8 + i}:30',
          'notes': '',
          'category': ['Work', 'Personal', 'Urgent'][i % 3],
          'recurrence': 'none',
          'recurrence_end': null,
        },
      );
    case 'calculator_history':
      return List.generate(
        3,
        (i) => <String, Object?>{
          'id': i + 1,
          'expression': '12 × 3 + $i',
          'result': '${36 + i}',
          'created_at': _iso(now.subtract(Duration(minutes: i))),
        },
      );
    case 'habits':
      return List.generate(
        4,
        (i) => <String, Object?>{
          'id': i + 1,
          'name': 'Habit $i',
          'icon': 'star',
          'color': 4284993700,
          'reminder_time': null,
          'reminder_days': null,
          'created_at': _iso(now.subtract(Duration(days: 30 + i))),
          'display_order': i,
          'habit_type': i == 3 ? 'count' : 'yes_no',
          'target_count': i == 3 ? 8 : 0,
        },
      );
    case 'habit_logs':
      return List.generate(
        8,
        (i) => <String, Object?>{
          'id': i + 1,
          'habit_id': (i % 4) + 1,
          'date': _iso(now.subtract(Duration(days: i ~/ 4))).split('T').first,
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
        (c) async => false,
      );
  TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
      .setMockMethodCallHandler(
        const MethodChannel('dev.fluttercommunity.plus/package_info'),
        (c) async => <String, dynamic>{
          'appName': 'Personal App',
          'packageName': 'com.example.personal_app',
          'version': '1.5.2',
          'buildNumber': '8',
        },
      );

  const brightness =
      bool.fromEnvironment('DARK', defaultValue: false)
          ? Brightness.dark
          : Brightness.light;

  late SharedPreferences prefs;

  setUp(() async {
    SharedPreferences.setMockInitialValues({'onboarding_complete_v1': true});
    prefs = await SharedPreferences.getInstance();
    final db = MockDatabase();
    final appDb = MockAppDatabase();
    when(() => appDb.database).thenAnswer((_) async => db);
    AppDatabase.setInstanceForTesting(appDb);
    when(
      () => db.query(
        any(),
        where: any(named: 'where'),
        whereArgs: any(named: 'whereArgs'),
        orderBy: any(named: 'orderBy'),
        limit: any(named: 'limit'),
      ),
    ).thenAnswer(
      (inv) async => _rowsFor(inv.positionalArguments.first as String),
    );
    when(() => db.rawQuery(any(), any())).thenAnswer((_) async => []);
    when(() => db.rawQuery(any())).thenAnswer((_) async => []);
    when(() => db.insert(any(), any())).thenAnswer((_) async => 0);
    when(
      () => db.update(
        any(),
        any(),
        where: any(named: 'where'),
        whereArgs: any(named: 'whereArgs'),
      ),
    ).thenAnswer((_) async => 0);
    when(
      () => db.delete(
        any(),
        where: any(named: 'where'),
        whereArgs: any(named: 'whereArgs'),
      ),
    ).thenAnswer((_) async => 0);
  });

  tearDown(() => AppDatabase.clearInstanceForTesting());

  Widget app({bool sci = false}) => MultiProvider(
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
          final s = SettingsProvider(prefs: prefs);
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
      home: const MainScreen(),
    ),
  );

  const tabs = ['Settings', 'Habits', 'Calendar', 'Calc', 'Life', 'Notes'];

  for (final sci in [false, true]) {
    for (final tab in tabs) {
      testWidgets('$tab meets accessibility guidelines (sci=$sci)', (
        tester,
      ) async {
        final handle = tester.ensureSemantics();
        await tester.binding.setSurfaceSize(const Size(393, 873));
        tester.view.physicalSize = const Size(393, 873);
        tester.view.devicePixelRatio = 1.0;
        addTearDown(tester.view.reset);

        await tester.pumpWidget(app(sci: sci));
        await tester.pump(const Duration(milliseconds: 400));
        await tester.tap(
          find.descendant(
            of: find.byType(NavigationBar),
            matching: find.text(tab),
          ),
          warnIfMissed: false,
        );
        await tester.pump(const Duration(milliseconds: 400));

        await expectLater(tester, meetsGuideline(androidTapTargetGuideline));
        await expectLater(tester, meetsGuideline(labeledTapTargetGuideline));
        await expectLater(tester, meetsGuideline(textContrastGuideline));

        handle.dispose();
      });
    }
  }
}
