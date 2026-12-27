# Cluck and Truck for Android

A small app that shows `../index.html` full screen. The 3D library and the font are stored inside the app, so it works offline.

## Build

You need JDK 17 or newer, Gradle 8.13 or newer, and the Android SDK (platform 36, build-tools 36), with `ANDROID_HOME` set to the SDK folder.

    cd android
    gradle assembleRelease

The APK is written to `app/build/outputs/apk/release/`. The game is copied from `../index.html` on every build, so there is nothing to keep in step by hand.

## Signing

Put `cluck-and-truck.jks` and `keystore.properties` in this folder. Never commit them; git ignores both. Without them the build makes an unsigned APK, which phones refuse to install.

Every update has to be signed with the same key, or Android will not install it over the old one. Raise `versionCode` in `app/build.gradle` for each update.
