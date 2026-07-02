/**
 * Guarded access to react-native-track-player.
 *
 * RNTP is a native module with no web implementation, and Expo Go cannot run
 * it either (a dev build is required). All access goes through this wrapper
 * so that importing app code never crashes at module-evaluation time on web
 * or in environments without the native module.
 */
import { Platform } from 'react-native';

type TPModule = typeof import('react-native-track-player');

let cached: TPModule | null | undefined;

export function getTPModule(): TPModule | null {
  if (Platform.OS === 'web') return null;
  if (cached === undefined) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      cached = require('react-native-track-player') as TPModule;
    } catch {
      cached = null;
    }
  }
  return cached ?? null;
}

export function getTP() {
  return getTPModule()?.default ?? null;
}

let setupDone = false;

/**
 * Idempotent player setup: capabilities for lock-screen + notification
 * controls (play/pause/skip/seek) and 1s progress events for the stats tracker.
 */
export async function ensurePlayerSetup(): Promise<boolean> {
  const mod = getTPModule();
  if (!mod) return false;
  if (setupDone) return true;
  const TP = mod.default;
  try {
    await TP.setupPlayer({ autoHandleInterruptions: true });
  } catch {
    // Already initialized (hot reload) — safe to continue.
  }
  try {
    const { Capability, AppKilledPlaybackBehavior } = mod;
    await TP.updateOptions({
      progressUpdateEventInterval: 1,
      android: {
        appKilledPlaybackBehavior: AppKilledPlaybackBehavior.StopPlaybackAndRemoveNotification,
      },
      capabilities: [
        Capability.Play,
        Capability.Pause,
        Capability.SkipToNext,
        Capability.SkipToPrevious,
        Capability.SeekTo,
      ],
      compactCapabilities: [Capability.Play, Capability.Pause, Capability.SkipToNext],
    });
    setupDone = true;
    return true;
  } catch {
    return false;
  }
}
