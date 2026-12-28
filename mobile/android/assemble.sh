#!/usr/bin/env bash
set -euo pipefail
flutter --no-version-check assemble --output=build/bundle -dTargetFile=lib/main.dart -dTargetPlatform=android "-dAndroidArchs=android-arm64 android-arm android-x64" -dBuildMode=release -dTreeShakeIcons=false android_aot_bundle_release_android-arm64 android_aot_bundle_release_android-arm android_aot_bundle_release_android-x64
for abi in armeabi-v7a arm64-v8a x86_64; do
 mkdir -p build/native/"$abi"
 cp build/bundle/"$abi"/app.so build/native/"$abi"/libapp.so
done
mkdir -p build/packed
cp -r build/bundle/flutter_assets build/packed/
cd android
gradle -Duser.home="$HOME" :app:assembleRelease
