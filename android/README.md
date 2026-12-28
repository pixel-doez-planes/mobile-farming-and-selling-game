# Cluck and Truck for Android

A small app that shows `../index.html` full screen. The 3D library and the font are stored inside the app, so it works offline. The internet is only used to look for a newer version.

## Build

You need JDK 17 or newer, Gradle 8.13 or newer, and the Android SDK (platform 36, build-tools 36), with `ANDROID_HOME` set to the SDK folder.

    cd android
    gradle assembleRelease

This makes two apps, which can be installed side by side and keep separate farms:

- `app/build/outputs/apk/game/release/`: Cluck and Truck.
- `app/build/outputs/apk/developer/release/`: Cluck and Truck Developer, the same game plus a panel for changing money, upgrades, animals and buildings, calling the train and showing debug numbers. The panel is `app/src/developer/panel.js`; the normal app does not contain it.

The game is copied from `../index.html` on every build, so there is nothing to keep in step by hand.

## Signing

Put `cluck-and-truck.jks` and `keystore.properties` in this folder. Never commit them; git ignores both. Without them the build makes an unsigned APK, which phones refuse to install.

Every update has to be signed with the same key, or Android will not install it over the old one. Raise `versionCode` in `app/build.gradle` for each update.

## Handing out an update

The app looks at this repository's newest GitHub release when it starts, and shows an "Update" button if its version is higher.

1. Raise `VERSION` in `../index.html` and `versionCode` in `app/build.gradle`, then build the signed APK. The version name comes from `VERSION`.
2. Make a release whose tag is `v` plus the version name, such as `v1.3`, and attach the APK. The developer APK can go on the same release if its file name contains `developer`; each app only takes its own file.

Versions 1.2 and 1.2.1 cannot tell the two files apart, so leave the developer APK off release 1.3.

Attach the APK to the release, not to the repository itself.

## Computers and Chromebooks

`python3 pc/build.py` in the folder above packs the same game into one HTML file, `pc/build/cluck-and-truck-pc.html`. It opens in any browser and works offline. It can go on the release too: the apps only take `.apk` files.

That file updates itself. When it opens, and every half hour after that, it reads `index.html` from this repository's `main` branch. If `VERSION` there is higher, it keeps the new game in the browser's storage and runs that from then on. **So pushing a higher `VERSION` to `main` sends it to every player with the file: test first.** Changes without a higher `VERSION` are not sent out. A download that is cut short is ignored, and a version that fails to start twice is dropped for the last working one. Hand out a newly built file only when `pc/shell.html`, the 3D library or the font changes.
