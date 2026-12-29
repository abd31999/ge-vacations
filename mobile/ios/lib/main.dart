import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'package:flutter/services.dart';
import 'package:flutter/material.dart';

import 'package:flutter_localizations/flutter_localizations.dart';
part 'forms.dart';

typedef J = Map<String, dynamic>;
const teal = Color(0xff235440), ink = Color(0xff183347);
const roles = ['موظف', 'مدير', 'مدير مشروع', 'مدير عام', 'مسؤول النظام'];
const types = [
  'إجازة سنوية',
  'إجازة مرضية',
  'مغادرة',
  'مغادرة مرضية',
  'إجازة أمومة'
];
const marks = [
  Icons.beach_access_outlined,
  Icons.health_and_safety_outlined,
  Icons.schedule,
  Icons.medical_services_outlined,
  Icons.child_friendly_outlined
];
const colors = [
  teal,
  Color(0xff7953ba),
  Color(0xff276ac5),
  Color(0xffb36811),
  Color(0xffa63e74)
];
const labels = {
  'wait': 'قيد الانتظار',
  'ok': 'مقبول',
  'no': 'مرفوض',
  'cancel': 'ملغى'
};
const host = 'https://ge-vacations-pilot.onrender.com';
const gap = SizedBox(height: 16);
String iso(DateTime d) => d.toIso8601String().substring(0, 10);
String dayText(num value) => value.toStringAsFixed(3);
Widget title(String s) => Text(s,
    style:
        const TextStyle(fontWeight: FontWeight.bold, fontSize: 21, color: ink));
Widget info(String s) => Container(
    padding: const EdgeInsets.all(14),
    decoration: BoxDecoration(
        color: teal.withOpacity(.09), borderRadius: BorderRadius.circular(14)),
    child: Text(s, style: const TextStyle(color: Color(0xff006654))));
Widget panel(Widget child) => Card(
    elevation: 0,
    color: Colors.white,
    margin: const EdgeInsets.only(bottom: 12),
    child: child);
Widget field(TextEditingController c, String label,
        {bool numeric = false,
        bool secret = false,
        IconData? icon,
        Widget? suffix}) =>
    TextField(
        controller: c,
        obscureText: secret,
        keyboardType: numeric ? TextInputType.number : TextInputType.text,
        decoration: InputDecoration(
            labelText: label,
            prefixIcon: icon == null ? null : Icon(icon),
            suffixIcon: suffix));
void main() => runApp(const GeVacations());

class GeVacations extends StatelessWidget {
  const GeVacations({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
      debugShowCheckedModeBanner: false,
      title: 'GE vacations',
      locale: const Locale('ar'),
      supportedLocales: const [Locale('ar')],
      localizationsDelegates: GlobalMaterialLocalizations.delegates,
      theme: ThemeData(
          useMaterial3: true,
          fontFamily: 'Tajawal',
          scaffoldBackgroundColor: const Color(0xfff7f7f2),
          colorScheme: ColorScheme.fromSeed(seedColor: teal, primary: teal),
          inputDecorationTheme: InputDecorationTheme(
              filled: true,
              fillColor: Colors.white,
              border:
                  OutlineInputBorder(borderRadius: BorderRadius.circular(14))),
          filledButtonTheme: FilledButtonThemeData(
              style: FilledButton.styleFrom(
                  minimumSize: const Size(100, 50),
                  textStyle: const TextStyle(
                      fontFamily: 'Tajawal',
                      fontWeight: FontWeight.bold,
                      fontSize: 16)))),
      home: const Home());
}

class Home extends StatefulWidget {
  const Home({super.key});
  @override
  State<Home> createState() => HomeState();
}

class HomeState extends State<Home> {
  final employee = TextEditingController(), pin = TextEditingController();
  J data = {};
  String token = '', error = '', search = '';
  int page = 0, reportFilter = 0;
  bool busy = false, hide = true;
  DateTime month = DateTime.now();
  int get uid => data['u'];
  int get role => data['role'];
  List get staff => data['staff'];
  List<J> get rows => (data['rows'] as List).cast<J>();
  String get today => data['today'];
  String name(int id) => data['users']['$id'][0];
  String get hire => data['users']['$uid'][1];
  Timer? ticker;
  final sinceSync = Stopwatch();
  int get clockMinute =>
      (data['clock']?['minute'] as int? ?? 1440) + sinceSync.elapsed.inMinutes;
  @override
  void dispose() {
    ticker?.cancel();
    super.dispose();
  }

  String get year => today.substring(0, 4);
  Future<J> call(J body) async {
    final client = HttpClient()
      ..connectionTimeout = const Duration(seconds: 12);
    try {
      final req = await client.postUrl(Uri.parse('$host/api'));
      req.followRedirects = false;
      req.headers.set('X-GE-Version', '1.5.0');
      req.headers.contentType = ContentType.json;
      req.headers.set('X-Fosha-Session', token);
      req.add(utf8.encode(jsonEncode(body)));
      final res = await req.close().timeout(const Duration(seconds: 100));
      final text = await utf8.decoder
          .bind(res)
          .join()
          .timeout(const Duration(seconds: 15));
      if (res.statusCode != 200)
        throw text.length < 180 && !text.contains('<')
            ? text
            : 'تعذّر الاتصال بخادم الشركة';
      return jsonDecode(text) as J;
    } finally {
      client.close(force: true);
    }
  }

  void clear() {
    ticker?.cancel();
    ticker = null;
    token = '';
    data = {};
    page = 0;
    search = '';
    pin.clear();
    hide = true;
    error = '';
  }

  Future<void> send(J body, {bool close = false}) async {
    if (busy) return;
    setState(() {
      busy = true;
      error = '';
    });
    try {
      final report = data['report'];
      if (report != null && body.isEmpty && (role == 3 || page == 4))
        body = {
          'range': {
            for (final k in ['period', 'from', 'to']) k: report[k]
          }
        };
      final out = await call(body);
      if (!mounted) return;
      if (close) Navigator.pop(context);
      if (out['changed'] == true) {
        clear();
        error = 'تم تغيير الرمز. سجّل الدخول بالرمز الجديد';
      } else if (body['action'] == 'logout' ||
          (data.isNotEmpty &&
              body['id'] == uid &&
              ['staffPin', 'staffEdit'].contains(body['action']))) {
        clear();
      } else {
        if (out['session'] != null) {
          token = out['session'];
          pin.clear();
          month = DateTime.parse(out['today']);
        }
        data = out;
        sinceSync
          ..reset()
          ..start();
        ticker ??= Timer.periodic(const Duration(minutes: 1), (_) {
          if (!mounted ||
              busy ||
              data.isEmpty ||
              ModalRoute.of(context)?.isCurrent != true) return;
          if (clockMinute >= 1440) {
            send({});
          } else if (page == 0) {
            setState(() {});
          }
        });
        if (body['action'] != null && body['action'] != 'login')
          message(body['action'] == 'new' && role == 1
              ? 'تم اعتماد الطلب'
              : 'تم حفظ التغييرات');
      }
    } catch (e) {
      if (!mounted) return;
      final msg =
          e is String ? e : 'تعذّر الاتصال. تحقّق من الإنترنت وأعد المحاولة.';
      if (body['action'] == 'logout' || msg.contains('انتهت الجلسة')) {
        Navigator.popUntil(context, (r) => r.isFirst);
        clear();
      }
      if (data.isEmpty) {
        error = msg;
      } else {
        message(msg);
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  void refreshUi(VoidCallback fn) => setState(fn);
  void message(String text) {
    if (Navigator.canPop(context)) {
      showDialog<void>(
          context: context,
          builder: (ctx) => AlertDialog(content: Text(text), actions: [
                TextButton(
                    onPressed: () => Navigator.pop(ctx),
                    child: const Text("حسنًا"))
              ]));
      return;
    }
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(text)));
  }

  Future<void> sheet(
          String label, List<Widget> Function(StateSetter) content) =>
      showModalBottomSheet<void>(
          context: context,
          isScrollControlled: true,
          useSafeArea: true,
          backgroundColor: const Color(0xfff5f9fa),
          builder: (ctx) => StatefulBuilder(
              builder: (ctx, update) => SingleChildScrollView(
                  padding: EdgeInsets.fromLTRB(
                      20, 20, 20, MediaQuery.viewInsetsOf(ctx).bottom + 32),
                  child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Row(children: [
                          Expanded(child: title(label)),
                          IconButton(
                              onPressed: () => Navigator.pop(ctx),
                              icon: const Icon(Icons.close))
                        ]),
                        gap,
                        ...content(update)
                      ]))));
  void changePin() {
    final current = TextEditingController(),
        next = TextEditingController(),
        repeat = TextEditingController();
    sheet(
        'تغيير الرمز السري',
        (_) => [
              field(current, 'الرمز الحالي', secret: true),
              gap,
              field(next, 'الرمز الجديد', secret: true),
              gap,
              field(repeat, 'تأكيد الرمز الجديد', secret: true),
              gap,
              const Text(
                  '6 أحرف أو أرقام على الأقل. سيُطلب منك الدخول مجددًا على جميع أجهزتك.'),
              gap,
              FilledButton(
                  onPressed: () {
                    if (next.text != repeat.text) {
                      message('الرمزان غير متطابقين');
                      return;
                    }
                    send({
                      'action': 'changePin',
                      'current': current.text,
                      'pin': next.text
                    }, close: true);
                  },
                  child: const Text('حفظ الرمز'))
            ]);
  }

  Widget login() => Center(
      child: SingleChildScrollView(
          padding: const EdgeInsets.all(22),
          child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 430),
              child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Image.asset('assets/golden.png',
                        height: 110, semanticLabel: 'Golden Electronics'),
                    const SizedBox(height: 10),
                    const Text('GE vacations',
                        textAlign: TextAlign.center,
                        textDirection: TextDirection.ltr,
                        style: TextStyle(
                            fontFamily: 'sans-serif',
                            fontSize: 29,
                            fontWeight: FontWeight.w700,
                            color: teal)),
                    const SizedBox(height: 22),
                    panel(Padding(
                        padding: const EdgeInsets.all(20),
                        child: Column(
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: [
                              title('تسجيل الدخول'),
                              const Text('بوابة موظفي Golden Electronics'),
                              gap,
                              field(employee, 'الرقم الوظيفي أو اسم المستخدم',
                                  icon: Icons.badge_outlined),
                              gap,
                              field(pin, 'الرمز السري',
                                  secret: hide,
                                  icon: Icons.lock_outline,
                                  suffix: IconButton(
                                      onPressed: () =>
                                          setState(() => hide = !hide),
                                      icon: Icon(hide
                                          ? Icons.visibility_outlined
                                          : Icons.visibility_off_outlined))),
                              gap,
                              if (error.isNotEmpty)
                                Text(error,
                                    style: const TextStyle(color: Colors.red)),
                              FilledButton(
                                  onPressed: busy
                                      ? null
                                      : () => send({
                                            'action': 'login',
                                            'employee': employee.text.trim(),
                                            'pin': pin.text
                                          }),
                                  child: Text(
                                      busy ? 'جارٍ الدخول…' : 'تسجيل الدخول'))
                            ]))),
                  ]))));
  @override
  Widget build(BuildContext context) {
    if (data.isEmpty) return Scaffold(body: SafeArea(child: login()));
    final pages = role == 4
        ? ['الموظفون', 'العطل']
        : role == 3
            ? ['التقارير']
            : [
                'الرئيسية',
                'طلباتي',
                'التقويم',
                if (role > 0) 'الموافقات',
                if (role > 0) 'التقارير'
              ];
    final icons = role == 4
        ? [Icons.people_outline, Icons.calendar_month_outlined]
        : [
            Icons.home_outlined,
            Icons.description_outlined,
            Icons.calendar_month_outlined,
            Icons.fact_check_outlined,
            Icons.bar_chart_outlined
          ];
    return Scaffold(
        appBar: AppBar(
            titleSpacing: 12,
            title: Row(children: [
              ClipRRect(
                  borderRadius: BorderRadius.circular(10),
                  child: Image.asset('assets/icon-192.png', width: 38)),
              const SizedBox(width: 8),
              Flexible(
                  child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                    const Text('GE vacations',
                        textDirection: TextDirection.ltr,
                        style: TextStyle(
                            fontSize: 13,
                            color: teal,
                            fontWeight: FontWeight.bold)),
                    FittedBox(child: title(pages[page]))
                  ]))
            ]),
            actions: [
              IconButton(
                  onPressed: () => send({}), icon: const Icon(Icons.refresh)),
              IconButton(
                  icon: const Icon(Icons.account_circle_outlined),
                  onPressed: () => sheet(
                      'Golden Electronics',
                      (_) => [
                            info(role == 4
                                ? 'مسؤول النظام · admin'
                                : '${name(uid)} · ${roles[role]}\nالرقم الوظيفي ${data["employee"]}\nتاريخ التعيين $hire'),
                            gap,
                            OutlinedButton(
                                onPressed: () {
                                  Navigator.pop(context);
                                  changePin();
                                },
                                child: const Text('تغيير الرمز السري')),
                            FilledButton(
                                onPressed: () =>
                                    send({'action': 'logout'}, close: true),
                                child: const Text('تسجيل الخروج'))
                          ]))
            ]),
        body: Column(children: [
          if (busy) const LinearProgressIndicator(),
          Expanded(
              child: RefreshIndicator(
                  onRefresh: () => send({}),
                  child: ListView(
                      key: ValueKey(page),
                      physics: const AlwaysScrollableScrollPhysics(),
                      padding: const EdgeInsets.fromLTRB(16, 10, 16, 94),
                      children: content())))
        ]),
        floatingActionButton:
            role == 3 || (role == 4 && page != 0) || page == 3 || page == 4
                ? null
                : FloatingActionButton.extended(
                    onPressed: () => role == 4 ? editStaff() : request(),
                    backgroundColor: teal,
                    foregroundColor: Colors.white,
                    icon: const Icon(Icons.add),
                    label: Text(role == 4 ? 'إضافة موظف' : 'طلب جديد')),
        bottomNavigationBar: role == 3
            ? null
            : NavigationBarTheme(
                data: NavigationBarThemeData(
                    labelTextStyle: WidgetStatePropertyAll(
                        TextStyle(fontSize: pages.length > 5 ? 10 : 12))),
                child: NavigationBar(
                    height: 68,
                    selectedIndex: page,
                    onDestinationSelected: (i) {
                      setState(() {
                        page = i;
                        reportFilter = 0;
                        search = '';
                      });
                      send({});
                    },
                    destinations: [
                      for (int i = 0; i < pages.length; i++)
                        NavigationDestination(
                            icon: Icon(icons[i]), label: pages[i])
                    ])));
  }
}
