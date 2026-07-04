#!/usr/bin/env bash
# Resono — one-command Android dev launcher.
# Brings up the whole stack on a local emulator: Mongo (native), backend API,
# emulator (hardware GPU), Metro (dev-client), then launches the dev build.
#
#   ./dev-android.sh
#
# Stop everything later with:  ./dev-android.sh stop
set -euo pipefail

export ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/Sdk}"
export JAVA_HOME="${JAVA_HOME:-/usr/lib/jvm/java-17-openjdk-amd64}"
export PATH="$PATH:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator"

REPO="$HOME/music-app"
MOBILE="$REPO/mobile"
AVD="resono"
PKG="app.resono.mobile"
DEEP="resono://expo-development-client/?url=http%3A%2F%2F10.0.2.2%3A8081"
LOGDIR="$MOBILE/.devlogs"; mkdir -p "$LOGDIR"

if [ "${1:-}" = "stop" ]; then
  echo "Stopping Metro, backend, emulator…"
  pkill -f "expo start" 2>/dev/null || true
  pkill -f "Resono.Api" 2>/dev/null || true
  adb emu kill 2>/dev/null || true
  echo "Done. (Native mongod is left running — it's a system service.)"
  exit 0
fi

echo "① MongoDB … $(systemctl is-active mongod 2>/dev/null || echo unknown)"
systemctl is-active --quiet mongod || sudo systemctl start mongod

echo "② Backend API …"
if ! curl -sf -m 2 http://localhost:5179/health >/dev/null 2>&1; then
  ( cd "$REPO/backend" && nohup dotnet run --project src/Resono.Api > "$LOGDIR/backend.log" 2>&1 & )
  printf "   waiting for backend"; until curl -sf -m 2 http://localhost:5179/health >/dev/null 2>&1; do printf .; sleep 2; done; echo " up"
else echo "   already up"; fi

echo "③ Emulator …"
if ! adb devices | grep -q "emulator-.*device"; then
  nohup emulator -avd "$AVD" -gpu host -no-snapshot-load > "$LOGDIR/emulator.log" 2>&1 &
  adb wait-for-device
  printf "   waiting for boot"; until [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = "1" ]; do printf .; sleep 2; done; echo " booted"
else echo "   already running"; fi

echo "④ Metro bridge (adb reverse) …"
adb reverse tcp:8081 tcp:8081 >/dev/null
adb reverse tcp:5179 tcp:5179 >/dev/null

echo "⑤ Metro dev server …"
if ! curl -sf -m 2 http://localhost:8081/status >/dev/null 2>&1; then
  ( cd "$MOBILE" && nohup npx expo start --dev-client --port 8081 > "$LOGDIR/metro.log" 2>&1 & )
  printf "   waiting for Metro"; until curl -sf -m 2 http://localhost:8081/status >/dev/null 2>&1; do printf .; sleep 2; done; echo " up"
else echo "   already up"; fi

echo "⑥ Launching Resono dev build …"
adb shell am force-stop "$PKG" 2>/dev/null || true
adb shell am start -a android.intent.action.VIEW -d "$DEEP" "$PKG" >/dev/null 2>&1
echo
echo "✅ Resono is launching on the emulator. Logs live in $LOGDIR/"
echo "   Metro: tail -f $LOGDIR/metro.log   ·   stop all: ./dev-android.sh stop"
