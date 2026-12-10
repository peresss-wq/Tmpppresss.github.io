# Moonquill for Android — early prototype

This is the first native Android shell around the existing Moonquill web reader, using Capacitor 8. The web app still builds and deploys independently. **This project has not yet been compiled or tested on Android. No APK has been generated.** An experimental Google ML Kit bridge and translation UI have been written, but the native code, model downloads and real translations have not been verified. Do not distribute as a finished reader.

## Build a debug APK on a development computer

1. Install Node.js 22.12 or newer, Android Studio (2025.2.1 or newer), JDK 21 (Android Studio's embedded JDK is suitable), Android SDK Platform 36 and SDK Build Tools via Android Studio's SDK Manager. Capacitor 8 requires Android 7.0 / API 24 or newer and an up-to-date Android System WebView. A physical Android device or API 24+ emulator is needed for testing.
2. In this `aurelia/` directory run:

   ```sh
   npm ci
   npm run android:sync
   npx cap open android
   ```

   The sync script builds the web app and copies its assets into the Android project. Run it again after changing web code. The generated assets, Cordova compatibility project, caches, SDK path and output APK are intentionally Git-ignored. `npm ci` and Android Gradle dependency resolution require internet access.
3. Allow Android Studio to sync Gradle and install any requested SDK packages. Select a device/emulator and use **Run**. To make a debug APK, use **Build → Build Bundle(s) / APK(s) → Build APK(s)**; Android Studio reports the output location (usually `android/app/build/outputs/apk/debug/app-debug.apk`). A debug APK is for testing, not a signed public release.

The ID `id.moonquill.reader`, icon and launch screen are prototype defaults and should be reviewed before release. Do not commit signing keys or passwords. Releases need a separately secured signing key, privacy review, device tests and current Play policies.

## Offline and storage caveats

The shell is configured to bundle the built web files instead of loading the live website. The automated `test:packaged` serves those files locally with browser networking disabled and tests an EPUB, bookmark and reload. **That test does not exercise Android's WebView or file picker.** On an actual device, test fresh installation with airplane mode, import a local EPUB, restart offline, bookmarks, theme assets, search and continuous scrolling. EPUBs with remote resources may still request the network; untrusted EPUBs must not be assumed safe. DRM/fixed-layout books remain unsupported or unreliable.

The APK's WebView has separate local storage from Chrome and the website. Existing web libraries do not automatically appear there. The web backup/restore flow exists, but Android file selection and especially export/download handling **have not been verified and may need native work**. Keep original EPUBs and independent backups. Uninstalling or clearing the app may delete local data. Android automatic cloud backup is disabled in this prototype; there is no synchronization.

## Experimental translation prototype — unverified on Android

A native Capacitor bridge calls Google ML Kit on-device translation 17.0.3. The Android-only reader button opens a separate prototype view for English → Indonesian or Korean → Indonesian. The original book bytes and CFI anchors are not changed. User-initiated model download requires Wi-Fi, and a model can be deleted from the panel. English is built into ML Kit; the other necessary models must be downloaded (typically about 30 MB each, actual sizes vary). Once installed, translation is intended to run locally without a network; this **has not been demonstrated on a device**. Korean → Indonesian uses English as an intermediary, so quality can vary.

The prototype currently translates the current **EPUB section on request**, as plain paragraphs in a separate scrollable view. It does **not yet translate automatically as pages or chapters change**. Results are temporary and are discarded when the view is closed or language changes. Original formatting, image placement, translated-text highlights and translated reading position are not preserved. Original bookmarks and annotations remain tied to the source EPUB. Extremely long sections are rejected rather than silently truncated (200,000 UTF-16 characters or 500 chunks maximum). A cancellation discards results; a native operation already running may finish before stopping. The SDK may have its own diagnostics/data-handling terms; review those before making wider privacy claims.

`npm run test:translation` runs Chromium UI and text-chunking tests using an explicitly **fake** native bridge, including English/Korean selections, download confirmation, failures, cancellation, model removal, attribution, and preservation of an original bookmark. This tests the web UI only. The Java files have had syntax validation, **not an Android compile**. Before release, compile in Android Studio; test both actual language pairs, model installation/removal and airplane mode on real devices; evaluate translation quality, lifecycle, memory use, orientation changes, accessibility, long/complex EPUBs and storage durability. Review Google attribution, its disclaimer and store/privacy requirements. The SDK's behavior and model requirements must be verified; do not claim offline translation works until device testing succeeds.

The displayed Google Translate attribution asset comes from the Google branding badge mirrored in the [Liseur project](https://github.com/chmouel/liseur/pull/319); review the current [Google attribution requirements](https://cloud.google.com/translate/attribution) before release. Use of Google Translate is subject to Google's terms and does not imply affiliation or endorsement.

References: [ML Kit translation overview](https://developers.google.com/ml-kit/language/translation), [Android integration](https://developers.google.com/ml-kit/language/translation/android), [attribution guidelines](https://developers.google.com/ml-kit/language/translation/translation-terms), [Capacitor Android](https://capacitorjs.com/docs/android).
