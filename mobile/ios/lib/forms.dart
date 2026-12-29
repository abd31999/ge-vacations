part of 'main.dart';

extension Forms on HomeState {
  bool off(String d) =>
      [5, 6].contains(DateTime.parse(d).weekday) || data['h'][d] != null;
  List<String> working(String a, String b) {
    final days = <String>[];
    for (var d = DateTime.parse(a);
        iso(d).compareTo(b) <= 0;
        d = d.add(const Duration(days: 1))) {
      if (!off(iso(d))) days.add(iso(d));
    }
    return days;
  }

  int minutes(String time) =>
      int.parse(time.substring(0, 2)) * 60 + int.parse(time.substring(3));
  int withinShift(String start, String end) => minutes(end) - minutes(start);
  String chargeLabel(int type, int duration) {
    final pool = type == 2 ? 'السنوية' : 'المرضية';
    return 'يُخصم ${dayText(duration > 180 ? 1 : duration / 480)} يوم من $pool';
  }

  int annualRate(String start) => today.compareTo(
              '${DateTime.parse(start).year + 5}${start.substring(4)}') >=
          0
      ? 21
      : 14;
  List<num> totals(String start, [List? delta]) {
    final schedule = working('$year-01-01', '$year-12-31');
    final total = schedule.length * 480;
    final elapsed = schedule.fold<num>(
        0,
        (n, d) =>
            n +
            (d.compareTo(start) < 0 || d.compareTo(today) > 0
                ? 0
                : d == today
                    ? (clockMinute / 3).clamp(0, 480)
                    : 480));
    final earned = total == 0 ? 0 : annualRate(start) * elapsed / total;
    return [earned + (delta?[0] ?? 0), 14 + (delta?[1] ?? 0)];
  }

  List<Widget> reports() {
    final report = data['report'];
    if (report == null) return [info('تعذّر تحميل التقارير. حدّث الصفحة.')];
    final people = (report['people'] as List).cast<J>();
    const labels = ['الموظفون', 'إجازة', 'مغادرة', 'طلبات معلّقة'];
    bool matches(J x, int i) =>
        i == 0 ||
        (i == 3
            ? x['pending'] > 0
            : i == 1
                ? x['leave'] > 0
                : x['exits'] > 0);
    final visible = people
        .where((x) =>
            matches(x, reportFilter) &&
            "${x['name']} ${x['number']}".contains(search))
        .toList();
    return [
      title(role == 3 ? 'إجازات المديرين ومديري المشاريع' : 'تقرير الفريق'),
      Wrap(spacing: 6, children: [
        for (final item in const {
          'today': 'اليوم',
          'week': 'هذا الأسبوع',
          'month': 'هذا الشهر',
          'custom': 'فترة محددة'
        }.entries)
          ChoiceChip(
              label: Text(item.value),
              selected: report['period'] == item.key,
              onSelected: (_) async {
                final range = <String, dynamic>{'period': item.key};
                if (item.key == 'custom') {
                  final picked = await showDateRangePicker(
                      context: context,
                      firstDate: DateTime(2000),
                      lastDate: DateTime(2035, 12, 31),
                      helpText: 'فترة التقرير');
                  if (picked == null || !mounted) return;
                  range['from'] = iso(picked.start);
                  range['to'] = iso(picked.end);
                }
                refreshUi(() => reportFilter = 0);
                await send({'range': range});
              })
      ]),
      Text("${report['from']} – ${report['to']}",
          textDirection: TextDirection.ltr),
      TextButton.icon(
          icon: const Icon(Icons.copy),
          label: const Text('نسخ التقرير'),
          onPressed: () async {
            final lines = [
              "${report['from']} – ${report['to']}",
              'الاسم\tالرقم\tالدور\tأيام الإجازة\tالمغادرات\tالإجمالي بالأيام\tالمعلّق\tالتواريخ',
              for (final p in visible)
                [
                  p['name'],
                  p['number'],
                  roles[p['role']],
                  p['leave'],
                  p['exits'],
                  dayText(p['total']),
                  p['pending'],
                  p['slots'].join(' | ')
                ].join('\t')
            ];
            await Clipboard.setData(ClipboardData(text: lines.join('\n')));
            if (mounted) message('تم نسخ التقرير');
          }),
      gap,
      if (report['holiday'] != '') info(report['holiday']),
      for (int k = 0; k < 4; k += 2)
        Row(children: [
          for (int i = k; i < k + 2; i++)
            Expanded(
                child: Card(
                    color: reportFilter == i ? teal : Colors.white,
                    child: InkWell(
                        onTap: () => refreshUi(() => reportFilter = i),
                        child: Padding(
                            padding: const EdgeInsets.all(14),
                            child: Column(children: [
                              Text(labels[i],
                                  style: TextStyle(
                                      color: reportFilter == i
                                          ? Colors.white
                                          : ink)),
                              Text(
                                  (i == 3
                                          ? people.fold<int>(
                                              0,
                                              (n, x) =>
                                                  n + (x['pending'] as int))
                                          : people
                                              .where((x) => matches(x, i))
                                              .length)
                                      .toString(),
                                  style: TextStyle(
                                      fontSize: 24,
                                      fontWeight: FontWeight.bold,
                                      color: reportFilter == i
                                          ? Colors.white
                                          : teal))
                            ])))))
        ]),
      gap,
      const Text(
          'تخص الأرقام الفترة المختارة. يشمل الإجمالي الإجازات والمغادرات المعتمدة.'),
      gap,
      TextField(
          onChanged: (v) => refreshUi(() => search = v.trim()),
          decoration: const InputDecoration(
              prefixIcon: Icon(Icons.search),
              labelText: 'الاسم أو الرقم الوظيفي')),
      gap,
      if (visible.isEmpty) info('لا توجد نتائج'),
      for (final x in visible)
        Card(
            color: Colors.white,
            child: ExpansionTile(
                title: Text(x['name']),
                subtitle: Text(
                    "${roles[x['role']]} · ${x['number']}\nأيام الإجازة ${x['leave']} · المغادرات ${x['exits']}\nالإجمالي ${dayText(x['total'])} يوم · المعلّق ${x['pending']}"),
                children: [
                  if (x['slots'].isEmpty) const Text('لا طلب معتمد'),
                  for (final slot in x['slots'])
                    Text(slot, textDirection: TextDirection.ltr),
                  gap
                ])),
    ];
  }

  List<Widget> content() {
    if (role == 4) return page == 0 ? staffList() : calendar();
    if (role == 3 || page == 4) return reports();
    if (page == 2) return calendar();
    final list = rows.where((r) => (r['owner'] == uid) == (page != 3)).toList();
    final result = <Widget>[];
    if (page == 0) {
      final values = totals(hire, data['adjust'][year]);
      final account = data['ledger'];
      final used = (account?['used'] as List?)?.cast<num>() ?? [0, 0, 0];
      final carry = account?['carry'] as num? ?? 0;
      final carryLeft = account?['carryLeft'] as num? ?? 0;
      result.addAll(
          [title('مرحبًا، ${name(uid).split(' ')[0]} 👋'), Text(today), gap]);
      for (int i = 0; i < 2; i++) {
        final n = (values[i] + (i == 0 ? carry : 0) - used[i]).clamp(0, 9999);
        result.add(Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(22),
                gradient: LinearGradient(
                    colors: [colors[i].withOpacity(.13), Colors.white])),
            child: Row(children: [
              Expanded(
                  child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                    Text(types[i],
                        style: const TextStyle(
                            fontSize: 17, fontWeight: FontWeight.bold)),
                    Text('${dayText(n)} يوم متبقٍ',
                        style: TextStyle(
                            fontSize: 18,
                            color: colors[i],
                            fontWeight: FontWeight.bold)),
                    Text(i == 0
                        ? 'المتراكم ${dayText(values[0])} · المستخدم ${dayText(used[0])}\nالمتبقي من المرحّل ${dayText(carryLeft)} يوم حتى نهاية $year'
                        : 'المستحق ${dayText(values[1])} · المستخدم ${dayText(used[1])}')
                  ])),
              Icon(marks[i], size: 42, color: colors[i])
            ])));
      }
      result.addAll([gap, title('أحدث الطلبات'), gap]);
    }
    if (list.isEmpty) result.add(info('لا توجد طلبات'));
    if (page == 3)
      list.sort((a, b) => (a['stage'] == uid && a['status'] == 'wait' ? 0 : 1)
          .compareTo(b['stage'] == uid && b['status'] == 'wait' ? 0 : 1));
    for (final r in list.take(page == 0 ? 5 : list.length)) {
      int i = r['type'];
      result.add(panel(ListTile(
          onTap: () => detail(r),
          leading: Icon(marks[i], color: colors[i]),
          title: Text(types[i]),
          subtitle: Text(page == 3 ? name(r['owner']) : r['a']),
          trailing: Text(labels[r['status']]!,
              style: TextStyle(
                  color: r['status'] == 'ok'
                      ? teal
                      : r['status'] == 'no'
                          ? Colors.red
                          : colors[3])))));
    }
    return result;
  }

  void detail(J r) {
    final mine = r['owner'] == uid;
    void act(String action) =>
        send({'action': action, 'id': r['id']}, close: true);
    sheet(
        types[r['type']],
        (_) => [
              info('${name(r['owner'])} · ${labels[r['status']]}\n${r['a']}  —  ${r['b']}\n' +
                  (r['type'] == 4
                      ? '70 يومًا تقويميًا بأجر كامل\nالولادة المتوقعة أو الفعلية · ${r['birth']}'
                      : r['type'] < 2
                          ? 'أيام العمل · ${working(r["a"], r["b"]).length}'
                          : '${r['start']} — ${r['end']}\n${chargeLabel(r['type'], withinShift(r['start'], r['end']))}')),
              gap,
              Text(r['note'] ?? ''),
              if (r['type'] == 1)
                Text(r['extension'] == true
                    ? 'تم تأكيد مستندات التمديد'
                    : 'تم تأكيد توفر التقرير الطبي'),
              for (final h in r['history'])
                Text('${roles[h[3] ?? h[0]]} · ${labels[h[1]]} · ${h[2]}'),
              if (r['status'] == 'wait') ...[
                if (mine && role == 1)
                  FilledButton(
                      onPressed: () => act('confirm'),
                      child: const Text('تأكيد الطلب السابق'))
                else
                  Text('بانتظار ${r['reviewer']}'),
                gap,
                if (mine)
                  OutlinedButton(
                      onPressed: () => act('cancel'),
                      child: const Text('إلغاء الطلب')),
                if (!mine && r['stage'] == uid) ...[
                  FilledButton(
                      onPressed: () => act('ok'), child: const Text('موافقة')),
                  TextButton(
                      onPressed: () => act('no'),
                      child: const Text('رفض الطلب'))
                ]
              ]
            ]);
  }

  Widget dateField(String label, String value, ValueChanged<String> change,
          {bool past = false}) =>
      OutlinedButton.icon(
          onPressed: () async {
            final d = await showDatePicker(
                context: context,
                initialDate: DateTime.parse(value),
                firstDate: DateTime(past ? 1900 : 2000),
                lastDate:
                    past ? DateTime.parse(today) : DateTime(2035, 12, 31));
            if (d != null) change(iso(d));
          },
          icon: const Icon(Icons.calendar_month),
          label: Text('$label  $value'));
  Widget timeField(String label, String value, ValueChanged<String> change) =>
      OutlinedButton(
          onPressed: () async {
            final t = await showTimePicker(
                context: context,
                initialTime: TimeOfDay(
                    hour: minutes(value) ~/ 60, minute: minutes(value) % 60));
            if (t != null)
              change(
                  '${t.hour.toString().padLeft(2, '0')}:${t.minute.toString().padLeft(2, '0')}');
          },
          child: Text('$label  $value'));
  void request([String? date]) {
    var a = date ?? today,
        b = iso(DateTime.parse(date ?? today).add(const Duration(days: 1))),
        start = '09:00',
        end = '10:00';
    int type = 0;
    var birth = a;
    bool report = false, extension = false;
    final note = TextEditingController();
    sheet('طلب جديد', (set) {
      final hourly = type == 2 || type == 3;
      final duration = withinShift(start, end);
      if (type == 4) b = iso(DateTime.parse(a).add(const Duration(days: 69)));
      final diff = DateTime.parse(b).difference(DateTime.parse(a)).inDays;
      final count = hourly || diff < 0 || diff > 730 ? 0 : working(a, b).length;
      String? issue;
      if (type == 4) {
        final offset =
            DateTime.parse(birth).difference(DateTime.parse(a)).inDays;
        if (offset < 0 || offset > 28)
          issue = 'يجب أن تقع الولادة بين بداية الإجازة ومرور 28 يومًا عليها';
        if (b.compareTo('2035-12-31') > 0)
          issue = 'الفترة تتجاوز التقويم المتاح';
      } else if (hourly) {
        if (minutes(end) <= minutes(start))
          issue = 'يجب أن يكون وقت النهاية بعد وقت البداية';
        else if (duration > 480)
          issue = 'لا تتجاوز المغادرة 8 ساعات';
        else if (off(a)) issue = 'اختر يوم عمل';
      } else if (diff < 0) {
        issue = 'تاريخ النهاية يسبق البداية';
      } else if (diff > 730) {
        issue = 'الفترة طويلة جدًا';
      } else if (count == 0 || type == 0 && count < 2) {
        issue = type == 0 ? 'اختر يومي عمل على الأقل' : 'اختر يوم عمل';
      }
      return [
        Wrap(spacing: 8, children: [
          for (int i = 0; i < types.length; i++)
            ChoiceChip(
                label: Text(types[i]),
                selected: type == i,
                onSelected: (_) => set(() {
                      if (type == 4 && i == 0)
                        b = iso(DateTime.parse(a).add(const Duration(days: 1)));
                      type = i;
                      if (i == 4) birth = a;
                      if (i == 1) b = a;
                    }))
        ]),
        gap,
        dateField(
            hourly ? 'التاريخ' : 'من',
            a,
            (d) => set(() {
                  if (birth == a) birth = d;
                  a = d;
                  if (b.compareTo(a) < 0)
                    b = type == 0
                        ? iso(DateTime.parse(d).add(const Duration(days: 1)))
                        : d;
                })),
        if (type == 4) ...[
          info('إلى $b · 70 يومًا تقويميًا بأجر كامل'),
          dateField(
              'الولادة المتوقعة أو الفعلية', birth, (d) => set(() => birth = d))
        ] else if (!hourly)
          dateField('إلى', b, (d) => set(() => b = d))
        else ...[
          const Text(
              'دوام مرن حتى 8 ساعات في اليوم نفسه · ما زاد على 3 ساعات يُحسب يومًا كاملًا'),
          timeField('المغادرة', start, (v) => set(() => start = v)),
          timeField('العودة', end, (v) => set(() => end = v))
        ],
        gap,
        info(issue ??
            (type == 4
                ? '10 أسابيع متصلة تشمل العطل، منها 6 أسابيع على الأقل بعد الولادة. لا تخصم من السنوية أو المرضية.'
                : hourly
                    ? chargeLabel(type, duration)
                    : 'أيام العمل $count · العطل المستبعدة ${diff + 1 - count}')),
        if (type == 1) ...[
          CheckboxListTile(
              value: report,
              onChanged: (v) => set(() => report = v!),
              title: const Text('لديّ تقرير طبي معتمد')),
          CheckboxListTile(
              value: extension,
              onChanged: (v) => set(() => extension = v!),
              title: const Text('تمديد بمستندات طبية معتمدة'))
        ],
        gap,
        field(note, 'ملاحظة اختيارية'),
        gap,
        FilledButton(
            onPressed: issue != null || type == 1 && !report
                ? null
                : () => send({
                      'action': 'new',
                      'a': a,
                      'b': hourly ? a : b,
                      'start': start,
                      'end': end,
                      'type': type,
                      if (type == 4) 'birth': birth,
                      'note': note.text,
                      'report': report ? 'on' : '',
                      'extension': extension
                    }, close: true),
            child: const Text('إرسال الطلب'))
      ];
    });
  }

  List<Widget> calendar() {
    final first = DateTime(month.year, month.month);
    final end = DateTime(month.year, month.month + 1, 0);
    final skip = (first.weekday + 1) % 7;
    final h = data['h'] as J;
    final holidays = h.keys
        .where((key) => key.startsWith(iso(first).substring(0, 7)))
        .toList()
      ..sort();
    void move(int n) =>
        refreshUi(() => month = DateTime(month.year, month.month + n));
    return [
      panel(Padding(
          padding: const EdgeInsets.all(10),
          child: Column(children: [
            Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
              IconButton(
                  onPressed:
                      first.isAfter(DateTime(2000)) ? () => move(-1) : null,
                  icon: const Icon(Icons.chevron_left)),
              title('${month.month} / ${month.year}'),
              IconButton(
                  onPressed: end.isBefore(DateTime(2035, 12, 31))
                      ? () => move(1)
                      : null,
                  icon: const Icon(Icons.chevron_right))
            ]),
            GridView.count(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                crossAxisCount: 7,
                children: [
                  for (final day in [
                    'سبت',
                    'أحد',
                    'إثن',
                    'ثلا',
                    'أرب',
                    'خمي',
                    'جمع'
                  ])
                    Center(child: Text(day)),
                  for (int i = 0; i < skip; i++) const SizedBox(),
                  for (int i = 1; i <= end.day; i++)
                    dayCell(iso(DateTime(month.year, month.month, i)), i)
                ])
          ]))),
      info('الأخضر للطلبات المقبولة · البرتقالي للعطل الرسمية'),
      gap,
      title('العطل الرسمية'),
      gap,
      for (final d in holidays)
        panel(ListTile(
            title: Text(h[d]),
            subtitle: Text(d),
            onTap: role == 4 ? () => holiday(d) : null)),
      if (holidays.isEmpty) const Text('لا توجد عطلات مسجلة لهذا الشهر'),
      if (role == 4)
        TextButton.icon(
            onPressed: () => holiday(iso(first)),
            icon: const Icon(Icons.add),
            label: const Text('إضافة عطلة'))
    ];
  }

  Widget dayCell(String d, int i) {
    final approved = rows.where((r) =>
        r['owner'] == uid &&
        r['status'] == 'ok' &&
        d.compareTo(r['a']) >= 0 &&
        d.compareTo(r['b']) <= 0 &&
        (r['type'] == 4 || !off(d)));
    final official = data['h'][d] != null;
    return InkWell(
        onTap: () => sheet(
            d,
            (_) => [
                  if (off(d))
                    info(data['h'][d] ?? 'عطلة أسبوعية')
                  else if (role < 3)
                    FilledButton(
                        onPressed: () {
                          Navigator.pop(context);
                          request(d);
                        },
                        child: const Text('طلب جديد')),
                  for (final r in approved) Text(types[r['type']]),
                  if (role == 4)
                    TextButton(
                        onPressed: () {
                          Navigator.pop(context);
                          holiday(d);
                        },
                        child: const Text('إدارة العطلة'))
                ]),
        child: Container(
            margin: const EdgeInsets.all(2),
            alignment: Alignment.center,
            decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: official
                    ? Colors.orange.shade100
                    : approved.isNotEmpty
                        ? Colors.teal.shade100
                        : null,
                border: d == today ? Border.all(color: teal) : null),
            child: Text('$i',
                style: TextStyle(
                    color: off(d) && !official ? Colors.grey : ink))));
  }

  void holiday(String date) {
    final text = TextEditingController(text: data['h'][date]);
    void save(String n) =>
        send({'action': 'holiday', 'date': date, 'name': n}, close: true);
    sheet(
        'عطلة رسمية',
        (set) => [
              dateField(
                  'التاريخ',
                  date,
                  (v) => set(() {
                        date = v;
                        text.text = data['h'][v] ?? '';
                      })),
              gap,
              field(text, 'اسم العطلة'),
              gap,
              FilledButton(
                  onPressed: () {
                    if (text.text.trim().isNotEmpty) save(text.text);
                  },
                  child: const Text('حفظ')),
              if (data['h'][date] != null)
                TextButton(
                    onPressed: () => save(''), child: const Text('حذف العطلة'))
            ]);
  }

  List<Widget> staffList() => [
        TextField(
            onChanged: (v) => refreshUi(() => search = v.trim()),
            decoration: const InputDecoration(
                prefixIcon: Icon(Icons.search),
                hintText: 'الاسم أو الرقم الوظيفي أو الدور')),
        gap,
        for (final x in staff)
          if ('${x["number"]} ${x["name"]} ${roles[x["role"]]}'
              .contains(search))
            panel(ListTile(
                onTap: () => staffDetail(x),
                leading: CircleAvatar(child: Text(x['name'][0])),
                title: Text(x['name']),
                subtitle: Text('${x["number"]} · ${roles[x["role"]]}'),
                trailing: Text(x['active'] ? 'نشط' : 'معطّل',
                    style: TextStyle(color: x['active'] ? teal : Colors.grey))))
      ];
  J pair(J x) => {'id': x['id'], 'version': x['version']};
  void staffDetail(J x) {
    void next(VoidCallback action) {
      Navigator.pop(context);
      action();
    }

    sheet(
        x['name'],
        (_) => [
              info(
                  '${roles[x["role"]]} · ${x["number"]}\nالتعيين · ${x["hire"]}\nسنوية · ${dayText(x["remaining"][0])}    مرضية · ${dayText(x["remaining"][1])}\nالمتبقي من المرحّل · ${dayText(x["carryLeft"] ?? 0)}'),
              if (x['manager'] != null)
                Text(
                    'المدير المباشر · ${staff.firstWhere((a) => a["id"] == x["manager"])["name"]}'),
              if (x['project'] != null)
                Text(
                    'مدير المشروع · ${staff.firstWhere((a) => a["id"] == x["project"])["name"]}'),
              gap,
              FilledButton(
                  onPressed: () => next(() => editStaff(x)),
                  child: const Text('تعديل البيانات')),
              TextButton(
                  onPressed: () => next(() => balance(x)),
                  child: const Text('تعديل الأرصدة')),
              TextButton(
                  onPressed: () => next(() => reset(x)),
                  child: const Text('تغيير الرمز السري')),
              TextButton(
                  onPressed: () => next(() => sheet(
                      'حذف الموظف',
                      (_) => [
                            info(
                                "سيُحذف حساب ${x['name']} من الدليل ويُمنع دخوله مع حفظ السجل السابق. لا يمكن التراجع من التطبيق."),
                            FilledButton(
                                onPressed: () => send(
                                    {...pair(x), 'action': 'staffDelete'},
                                    close: true),
                                child: const Text('تأكيد الحذف'))
                          ])),
                  child: const Text('حذف الموظف',
                      style: TextStyle(color: Colors.red))),
              if (uid != x['id'])
                TextButton(
                    onPressed: () => next(() => sheet(
                        'تأكيد تغيير حالة الحساب',
                        (_) => [
                              FilledButton(
                                  onPressed: () => send(
                                      {...pair(x), 'action': 'staffStatus'},
                                      close: true),
                                  child: Text(
                                      '${x["active"] ? "تعطيل" : "تفعيل"} حساب ${x["name"]}'))
                            ])),
                    child: Text(x['active'] ? 'تعطيل الحساب' : 'تفعيل الحساب'))
            ]);
  }

  void balance(J x) {
    final delta = x['adjust'][year] ?? [0, 0];
    final a = TextEditingController(text: '${delta[0]}'),
        s = TextEditingController(text: '${delta[1]}');
    sheet(
        'تعديل رصيد $year',
        (_) => [
              info(
                  'أدخل مجموع التعديل للسنة الحالية. استخدم رقمًا سالبًا للخصم وصفرًا لإلغاء التعديل.'),
              gap,
              field(a, 'السنوية بالأيام'),
              gap,
              field(s, 'المرضية بالأيام'),
              gap,
              FilledButton(
                  onPressed: () => send({
                        ...pair(x),
                        'action': 'staffBalance',
                        'year': year,
                        'annual': int.tryParse(a.text),
                        'sick': int.tryParse(s.text)
                      }, close: true),
                  child: const Text('حفظ التعديل'))
            ]);
  }

  void reset(J x) {
    final p = TextEditingController(), confirm = TextEditingController();
    sheet(
        'تغيير الرمز السري',
        (set) => [
              field(p, 'الرمز الجديد', secret: true),
              gap,
              field(confirm, 'تأكيد الرمز', secret: true),
              gap,
              FilledButton(
                  onPressed: () {
                    if (p.text != confirm.text) {
                      message('الرمزان غير متطابقين');
                      return;
                    }
                    send({...pair(x), 'action': 'staffPin', 'pin': p.text},
                        close: true);
                  },
                  child: const Text('حفظ'))
            ]);
  }

  void editStaff([J? x]) {
    final person = TextEditingController(text: x?['name']),
        number = TextEditingController(text: x?['number']),
        password = TextEditingController();
    String start = x?['hire'] ?? today;
    int level = x?['role'] ?? 0;
    int? manager = x?['manager'], project = x?['project'];
    List<DropdownMenuItem<int>> options(int r) => [
          for (final a in staff)
            if (a['active'] && a['id'] != x?['id'] && a['role'] == r)
              DropdownMenuItem<int>(
                  value: a['id'], child: Text('${a['name']} · ${a['number']}'))
        ];
    sheet(x == null ? 'إضافة موظف' : 'تعديل بيانات الموظف', (set) {
      Widget pick(String label, int? value, List<DropdownMenuItem<int>> items,
              ValueChanged<int?>? changed) =>
          DropdownButtonFormField<int>(
              isExpanded: true,
              decoration: InputDecoration(labelText: label),
              items: items,
              value: items.any((item) => item.value == value) ? value : null,
              onChanged: changed);
      return [
        field(person, 'الاسم الكامل'),
        gap,
        field(number, 'الرقم الوظيفي', numeric: true),
        gap,
        dateField('التعيين', start, (v) => set(() => start = v), past: true),
        gap,
        pick(
            'الدور',
            level,
            [
              for (int i = 0; i < 4; i++)
                DropdownMenuItem(value: i, child: Text(roles[i]))
            ],
            uid == x?['id'] ? null : (v) => set(() => level = v!)),
        gap,
        if (level == 2) ...[
          pick('المدير المباشر', manager, options(1),
              (v) => set(() => manager = v)),
          gap
        ],
        if (level == 0) ...[
          pick('مدير المشروع', project, options(2),
              (v) => set(() => project = v)),
          gap
        ],
        if (x == null) ...[
          field(password, 'الرمز السري · 6 خانات على الأقل', secret: true),
          gap
        ],
        info(
            'المتراكم قبل التعديلات · سنوية ${dayText(totals(start).first)} يوم · مرضية 14.000 يوم'),
        gap,
        FilledButton(
            onPressed: () => send({
                  if (x != null) ...pair(x),
                  'action': x == null ? 'staffAdd' : 'staffEdit',
                  'name': person.text,
                  'number': number.text,
                  'role': level,
                  'manager': manager,
                  'project': project,
                  'hire': start,
                  'pin': password.text
                }, close: true),
            child: const Text('حفظ البيانات'))
      ];
    });
  }
}
