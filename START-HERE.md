# Resono — start commands (local Android dev)

## One command (recommended)

```bash
cd ~/music-app/mobile
./dev-android.sh          # starts Mongo, backend, emulator, Metro, launches the app
./dev-android.sh stop     # stops Metro, backend, emulator
```

That script skips anything already running, so it's safe to re-run.

## Manual steps (if you prefer, or to debug one piece)

```bash
# 1. MongoDB — auto-starts on boot (native mongod). Nothing to do.

# 2. Backend API  (leave running in its own terminal)
dotnet run --project ~/music-app/backend/src/Resono.Api
#    health check:  curl http://localhost:5179/health   -> {"status":"ok"}

# 3. Emulator with hardware GPU  (leave running)
~/Android/Sdk/emulator/emulator -avd resono -gpu host &
adb wait-for-device

# 4. Bridge emulator -> PC  (RESETS on every emulator reboot — re-run if you see
#    "Unable to load script")
adb reverse tcp:8081 tcp:8081
adb reverse tcp:5179 tcp:5179

# 5. Metro dev server  (leave running)
cd ~/music-app/mobile && npx expo start --dev-client
#    then press  a   to open the app on the emulator
```

## Gotchas (learned the hard way)

- **Always open the dev build** (`app.resono.mobile`), never Expo Go — Expo Go has no
  audio engine and can't play music. (It's been uninstalled from the emulator.)
- **`adb reverse` is wiped on every emulator reboot** — re-run step 4.
- The emulator **must** use `-gpu host` or it renders in software (black screen).

## Volume too quiet?

Audio plays at the **emulator's** Android media volume **and** your **PC's** system
volume — both must be up.
- Emulator: click the emulator window, press its volume-up, or:
  `for i in $(seq 1 15); do adb shell input keyevent 24; done` (with music playing)
- PC: raise your Ubuntu system/output volume in the top-right sound menu.

## Notes

- First play of a track takes a few seconds (the backend resolves the YouTube audio;
  results are cached ~30 min afterward).
- Weekly-expiring builds only apply to iOS; the Android dev build does not expire.
