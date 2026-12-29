import 'package:flutter_test/flutter_test.dart';
import 'package:flutter/material.dart';
import 'package:ge_vacations/main.dart';

void main() {
  testWidgets('employee and general manager flows', (tester) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1;
    var gm = false;
    var admin = false;
    Future<J> respond(J body) async {
      if (body['action'] == 'logout') return {};
      final u = admin
          ? 4
          : gm
              ? 3
              : 0;
      return {
        'u': u,
        'role': u,
        if (gm && !admin)
          'report': {
            'holiday': '',
            'period': 'today',
            'from': '2026-12-28',
            'to': '2026-12-28',
            'people': [
              <String, dynamic>{
                'name': 'موظف الفريق',
                'number': '1001',
                'role': 0,
                'status': 'إجازة',
                'leave': 1,
                'exits': 0,
                'total': 1,
                'pending': 1,
                'slots': []
              }
            ]
          },
        'today': '2026-12-28',
        'ledger': {
          'carry': 10,
          'carryLeft': 9,
          'used': [1, 0, 480]
        },
        'clock': {'minute': 540},
        'users': {
          '$u': ['أحمد الخطيب', '2018-01-01']
        },
        'employee': '1001',
        'adjust': <String, dynamic>{},
        'rows': [],
        'h': <String, dynamic>{},
        'staff': [
          {'id': 0, 'name': 'موظف', 'role': 0, 'active': true, 'number': '1001'}
        ]
      };
    }

    Future<void> tap(String label) async {
      await tester.tap(find.text(label).last);
      await tester.pumpAndSettle();
    }

    expect(host, 'https://ge-vacations-pilot.onrender.com');
    final app = const GeVacations();
    await tester.pumpWidget(Builder(builder: (context) {
      final original = app.build(context) as MaterialApp;
      return MaterialApp(
          locale: original.locale,
          supportedLocales: original.supportedLocales,
          localizationsDelegates: original.localizationsDelegates,
          theme: original.theme,
          home: TestHome(respond));
    }));
    expect(find.textContaining('تجربة محلية'), findsNothing);
    await tester.pumpAndSettle();
    await tap('تسجيل الدخول');
    expect(find.text('ساعات المغادرة'), findsNothing);
    expect(find.text('14.000 يوم متبقٍ'), findsOneWidget);
    expect(find.textContaining('المتبقي من المرحّل 9.000'), findsOneWidget);
    await tap('طلب جديد');
    await tap('إجازة أمومة');
    expect(find.textContaining('70 يومًا'), findsOneWidget);
    await tap('مغادرة');
    expect(find.textContaining('يُخصم 0.125 يوم من السنوية'), findsOneWidget);
    await tester.tap(find.byIcon(Icons.close));
    await tester.pumpAndSettle();
    await tap('التقويم');
    await tester.tap(find.byIcon(Icons.account_circle_outlined));
    await tester.pumpAndSettle();
    await tap('تسجيل الخروج');
    gm = true;
    await tap('تسجيل الدخول');
    expect(find.text('طلب جديد'), findsNothing);
    expect(find.text('الموظفون').evaluate().length, 1);
    expect(find.text('موظف الفريق'), findsOneWidget);
    await tap('مغادرة');
    expect(find.text('لا توجد نتائج'), findsOneWidget);
    await tester.tap(find.byIcon(Icons.account_circle_outlined));
    await tester.pumpAndSettle();
    await tap('تسجيل الخروج');
    admin = true;
    await tap('تسجيل الدخول');
    expect(find.text('التقارير'), findsNothing);
    expect(find.text('الموافقات'), findsNothing);
    await tap('إضافة موظف');
    expect(find.text('الاسم الكامل'), findsOneWidget);
  }, variant: TargetPlatformVariant.only(TargetPlatform.iOS));
}

class TestHome extends Home {
  final Future<J> Function(J) respond;
  const TestHome(this.respond, {super.key});
  @override
  HomeState createState() => TestState();
}

class TestState extends HomeState {
  @override
  Future<J> call(J body) => (widget as TestHome).respond(body);
}
