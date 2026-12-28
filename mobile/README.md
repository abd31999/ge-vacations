# GE vacations 1.3.0

[تنزيل إصدار الهاتف 1.2.0 السابق](https://github.com/abd31999/ge-vacations/releases/tag/v1.2.0)

يتصل التطبيقان بموقع https://ge-vacations-pilot.onrender.com مباشرة. استخدم حسابات الموقع. لا تنتقل سجلات الهاتف القديمة تلقائيًا.

## Android

يحتوي مجلد android على مشروع Flutter. استُخدم Flutter 3.24.5 وJDK 17 وGradle 8.7 وAndroid SDK 35. من مجلد المشروع شغّل الأوامر التالية بعد إعداد ANDROID_HOME وإضافة Flutter وGradle إلى PATH.

```sh
flutter pub get
flutter test
bash assemble.sh
```

ينتج البناء ملف APK غير موقّع في android/app/build/outputs/apk/release. احتفظ بمفتاح التوقيع خارج المستودع واستخدم مفتاح الإصدار السابق لتثبيت التحديث.

## iOS

راجع [تعليمات البناء والتوقيع](ios/README.md) على macOS.
