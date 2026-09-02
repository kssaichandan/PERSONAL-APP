// The six screens live in an IndexedStack, so every one of them stays alive.
// This pins down that the Life tab's per-second work stops while it is not the
// selected tab, and resumes when it is.
import 'package:flutter/material.dart';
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
    ).thenAnswer((inv) async {
      // A stored date of birth, so the Life tab renders its live view.
      if (inv.positionalArguments.first == 'settings') {
        return [
          {'key': 'dob', 'value': DateTime(1995, 4, 12).toIso8601String()},
        ];
      }
      return [];
    });
    when(() => db.rawQuery(any(), any())).thenAnswer((_) async => []);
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

  testWidgets('Life tab stops ticking while another tab is selected', (
    tester,
  ) async {
    await tester.binding.setSurfaceSize(const Size(393, 873));
    tester.view.physicalSize = const Size(393, 873);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    await tester.pumpWidget(
      MultiProvider(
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
          theme: AppTheme.lightTheme(Colors.blue),
          home: const MainScreen(),
        ),
      ),
    );
    await tester.pump(const Duration(milliseconds: 500));

    // Notes is the starting tab, so the Life screen is alive but not visible.
    // Its repeating pulse would keep scheduling frames forever if it were not
    // muted, and pumpAndSettle would time out instead of returning.
    await tester.pumpAndSettle();

    // Switching to Life must actually start the animation again.
    await tester.tap(
      find.descendant(
        of: find.byType(NavigationBar),
        matching: find.text('Life'),
      ),
    );
    await tester.pump(const Duration(milliseconds: 400));
    expect(find.byType(LifeScreen), findsOneWidget);
    expect(
      tester.binding.transientCallbackCount,
      greaterThan(0),
      reason: 'the live pulse should run while the Life tab is on screen',
    );

    // The per-second readout keeps updating while the tab is visible.
    await tester.pump(const Duration(seconds: 1));
    await tester.pump(const Duration(seconds: 1));
    expect(find.byType(LifeScreen), findsOneWidget);

    // Leaving the tab must quiesce it again.
    await tester.tap(
      find.descendant(
        of: find.byType(NavigationBar),
        matching: find.text('Notes'),
      ),
    );
    await tester.pump(const Duration(milliseconds: 400));
    await tester.pumpAndSettle();
  });
}
