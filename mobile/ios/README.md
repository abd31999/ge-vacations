# GE vacations · Golden Electronics · iOS

مشروع Flutter لأجهزة iPhone وiPad بإصدار iOS 15 أو أحدث. رقم الإصدار 1.4.0 والبناء 6. هذه حزمة مصدر تحتاج إلى البناء والتوقيع على macOS.

## التجربة الفورية

افتح [GE vacations](https://ge-vacations-pilot.onrender.com/) في Safari، ثم اختر مشاركة وإضافة إلى الشاشة الرئيسية. تتطلب هذه النسخة اتصالًا بالإنترنت.

## تشغيل المشروع على Mac

ثبّت Xcode مع محاكي iOS وFlutter وCocoaPods. أُعد المشروع باستخدام Flutter 3.24.5 وDart 3.5.4. استخدم إصدار Flutter متوافقًا مع إصدار Xcode لديك وراجع تغييرات الترقية عند استخدام إصدار أحدث. من مجلد المشروع نفّذ

```sh
flutter doctor -v
flutter pub get
flutter analyze
flutter test
open -a Simulator
flutter devices
flutter run
```

## توقيع النسخة

افتح `ios/Runner.xcworkspace` واختر Runner ثم Signing & Capabilities. اختر فريق Apple الخاص بالشركة واضبط التوقيع التلقائي ومعرّف الحزمة. المعرّف المقترح `com.goldenelectronics.geVacations` ويجب تأكيد توفره لدى الشركة. استخدم Run مع هاتف موصول لاختبار النسخة. لإعداد TestFlight يتطلب الأمر عضوية Apple Developer وإعداد App Store Connect. شغّل `flutter build ipa --release` بعد إعداد التوقيع أو استخدم Product ثم Archive من Xcode. اختبر الأذونات والأدوار وسياسة الخصوصية وإعدادات الإنتاج قبل التوزيع.

## الاتصال

يتصل التطبيق مباشرة بخادم https://ge-vacations-pilot.onrender.com باستخدام حسابات الموقع. تتطلب هذه النسخة اتصالاً بالإنترنت. لا تنقل سجلات التجربة المحلية السابقة. لم يُبنَ المشروع على Xcode في بيئة Linux.
