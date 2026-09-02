// A floating action button overlays the list it sits on, which is fine while
// scrolling — but the last row must be reachable. These screens need enough
// bottom padding that scrolling to the end lifts the final card clear of the
// FAB, otherwise part of it can never be read or tapped.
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
        8,
        (i) => <String, Object?>{
          'id': i + 1,
          'title': 'Note number $i',
          'content': '[{"insert":"Body of note $i.\\n"}]',
          'pinned': 0,
          'favorite': 0,
          'color': null,
          'archived': 0,
          'deleted_at': null,
          'reminder_time': null,
          'priority': 0,
          'created_at': _iso(now.subtract(Duration(days: i))),
          'updated_at': _iso(now.subtract(Duration(days: i))),
        },
      );
    case 'calendar_events':
      return List.generate(
        8,
        (i) => <String, Object?>{
          'id': i + 1,
          'title': 'Event number $i',
          'date': _iso(DateTime(now.year, now.month, now.day)),
          'time': '${(8 + i).toString().padLeft(2, '0')}:00',
          'notes': '',
          'category': 'Work',
          'recurrence': 'none',
          'recurrence_end': null,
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

  Widget app() => MultiProvider(
    providers: [
      ChangeNotifierProvider(create: (_) => NotesProvider()),
      ChangeNotifierProvider(
        create: (_) => HabitsProvider(MockNotificationService()),
      ),
      ChangeNotifierProvider(create: (_) => CalendarProvider()),
      ChangeNotifierProvider(create: (_) => CalculatorProvider()),
      ChangeNotifierProvider(create: (_) => LifeProvider()),
      ChangeNotifierProvider(create: (_) => SettingsProvider(prefs: prefs)),
    ],
    child: MaterialApp(
      localizationsDelegates: const [
        FlutterQuillLocalizations.delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
      ],
      supportedLocales: const [Locale('en')],
      theme: AppTheme.lightTheme(Colors.blue),
      home: const MainScreen(),
    ),
  );

  Future<void> checkClearance(
    WidgetTester tester,
    String tab,
    String lastItemText,
  ) async {
    await tester.binding.setSurfaceSize(const Size(393, 873));
    tester.view.physicalSize = const Size(393, 873);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    await tester.pumpWidget(app());
    await tester.pump(const Duration(milliseconds: 500));
    await tester.tap(
      find.descendant(of: find.byType(NavigationBar), matching: find.text(tab)),
    );
    await tester.pump(const Duration(milliseconds: 500));

    // Scroll the list to its end.
    final scrollable = find.byType(Scrollable);
    for (var i = 0; i < 12; i++) {
      await tester.drag(scrollable.last, const Offset(0, -300));
      await tester.pump(const Duration(milliseconds: 120));
    }
    await tester.pump(const Duration(milliseconds: 400));

    final fab = find.byType(FloatingActionButton);
    expect(fab, findsOneWidget, reason: '$tab should have a FAB');
    final fabRect = tester.getRect(fab);

    final last = find.text(lastItemText);
    expect(
      last,
      findsWidgets,
      reason: '$tab: "$lastItemText" should be reachable by scrolling',
    );
    final lastRect = tester.getRect(last.first);

    expect(
      lastRect.bottom,
      lessThanOrEqualTo(fabRect.top),
      reason:
          '$tab: the last row ($lastRect) is still under the FAB ($fabRect) '
          'after scrolling to the end — the list needs bottom padding that '
          'clears the FAB.',
    );
  }

  testWidgets('Notes: last note clears the FAB', (tester) async {
    await checkClearance(tester, 'Notes', 'Note number 7');
  });

  testWidgets('Calendar: last event clears the FAB', (tester) async {
    await checkClearance(tester, 'Calendar', 'Event number 7');
  });
}
