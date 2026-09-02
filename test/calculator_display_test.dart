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
    ).thenAnswer((_) async => []);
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

  for (final size in [
    const Size(320, 568),
    const Size(360, 640),
    const Size(393, 873),
  ]) {
    for (final scale in [1.0, 1.3]) {
      testWidgets(
        'result visible ${size.width.toInt()}x${size.height.toInt()} scale=$scale',
        (tester) async {
          await tester.binding.setSurfaceSize(size);
          tester.view.physicalSize = size;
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
                ChangeNotifierProvider(
                  create: (_) {
                    final s = SettingsProvider(prefs: prefs);
                    s.setScientificMode(true);
                    return s;
                  },
                ),
              ],
              child: MaterialApp(
                theme: AppTheme.lightTheme(Colors.blue),
                builder:
                    (ctx, child) => MediaQuery(
                      data: MediaQuery.of(
                        ctx,
                      ).copyWith(textScaler: TextScaler.linear(scale)),
                      child: child!,
                    ),
                home: const MainScreen(),
              ),
            ),
          );
          await tester.pump(const Duration(milliseconds: 300));
          await tester.tap(
            find.descendant(
              of: find.byType(NavigationBar),
              matching: find.text('Calc'),
            ),
          );
          await tester.pump(const Duration(milliseconds: 300));

          final calc = Provider.of<CalculatorProvider>(
            tester.element(find.byType(CalculatorScreen)),
            listen: false,
          );
          for (final key in ['7', '×', '8', '=']) {
            calc.input(key);
            await tester.pump(const Duration(milliseconds: 120));
          }
          expect(calc.result, '56', reason: 'evaluation should produce 56');

          // The result text must be rendered AND fully inside the screen.
          final resultFinder = find.text('56');
          expect(resultFinder, findsWidgets, reason: 'result must be rendered');
          final box = tester.getRect(resultFinder.first);
          final screen = Rect.fromLTWH(0, 0, size.width, size.height);
          expect(
            box.height > 0 && box.width > 0,
            isTrue,
            reason: 'result must have size',
          );
          expect(
            screen.contains(box.topLeft) &&
                screen.contains(box.bottomRight - const Offset(0.01, 0.01)),
            isTrue,
            reason: 'result $box must be on screen $screen',
          );

          // ...and sitting at the bottom-right of the display pane, not
          // floating somewhere in the middle of it.
          final pane = tester.getRect(find.byType(SingleChildScrollView).first);
          expect(
            box.right,
            lessThanOrEqualTo(pane.right + 1),
            reason: 'result should not spill past the display pane',
          );
          expect(
            pane.right - box.right,
            lessThan(72),
            reason: 'result should be right-aligned, beside the copy button',
          );
          expect(
            pane.bottom - box.bottom,
            lessThan(pane.height * 0.6),
            reason: 'result should sit in the lower part of the display',
          );

          // The expression line above it must stay readable too.
          expect(
            find.text('7×8'),
            findsWidgets,
            reason: 'expression should remain visible',
          );
        },
      );
    }
  }
}
