#!/usr/bin/env bash
# Invoked as one script by android-emulator-runner; it executes input lines separately.
set +e
cd "$(dirname "$0")" || exit 1
adb shell svc wifi disable
adb shell svc data disable
./gradlew --no-daemon --console=plain :app:connectedDebugAndroidTest -Pandroid.testInstrumentationRunnerArguments.class=id.moonquill.reader.PackagedReaderOfflineTest > /tmp/moonquill-emulator-offline.log 2>&1
offline=$?
adb shell svc wifi enable
adb shell svc data enable
sleep 10
./gradlew --no-daemon --console=plain :app:connectedDebugAndroidTest -Pandroid.testInstrumentationRunnerArguments.class=id.moonquill.reader.TranslationDeviceTest > /tmp/moonquill-emulator-translation.log 2>&1
translate=$?
for f in /tmp/moonquill-emulator-offline.log /tmp/moonquill-emulator-translation.log; do tail -40 "$f"; done
if [ "$offline" -ne 0 ] || [ "$translate" -ne 0 ]; then
  python3 -c 'from pathlib import Path; files=list(Path("app/build/outputs/androidTest-results").rglob("*.xml")); text="\n".join(p.read_text(errors="replace") for p in files) if files else "No instrumentation XML reports found."; logs="\n".join(Path(p).read_text(errors="replace")[-6000:] for p in ["/tmp/moonquill-emulator-offline.log","/tmp/moonquill-emulator-translation.log"]); print("::error title=Android emulator tests failed::"+(text[-12000:]+"\n"+logs[-9000:]).replace("%","%25").replace("\r","%0D").replace("\n","%0A"))'
  exit 1
fi
