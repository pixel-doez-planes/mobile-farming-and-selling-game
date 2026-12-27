# Cluck and Truck for Android

A small app that shows `../index.html` full screen. The 3D library and the font are stored inside the app, so it works offline. The internet is only used to look for a newer version.

## Build

You need JDK 17 or newer, Gradle 8.13 or newer, and the Android SDK (platform 36, build-tools 36), with `ANDROID_HOME` set to the SDK folder.

    cd android
    gradle assembleRelease

The APK is written to `app/build/outputs/apk/release/`. The game is copied from `../index.html` on every build, so there is nothing to keep in step by hand.

## Signing

Put `cluck-and-truck.jks` and `keystore.properties` in this folder. Never commit them; git ignores both. Without them the build makes an unsigned APK, which phones refuse to install.

Every update has to be signed with the same key, or Android will not install it over the old one. Raise `versionCode` in `app/build.gradle` for each update.

## Handing out an update

The app looks at this repository's newest GitHub release when it starts, and shows an "Update" button if its version is higher.

1. Raise `versionCode` and `versionName` in `app/build.gradle` and build the signed APK.
2. Make a release whose tag is `v` plus the version name, such as `v1.3`, and attach the APK.

Attach the APK to the release, not to the repository itself.
