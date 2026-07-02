/**
 * Resono entry — expo-router plus the RNTP playback service.
 * The service registration is guarded so web / environments without the
 * native module never evaluate react-native-track-player.
 */
import 'expo-router/entry';
import { Platform } from 'react-native';

if (Platform.OS !== 'web') {
  try {
    const TrackPlayer = require('react-native-track-player').default;
    TrackPlayer.registerPlaybackService(
      () => require('./src/player/playback-service').playbackService,
    );
  } catch {
    // Native module unavailable (e.g. Expo Go) — the app still renders;
    // playback prompts for a dev build at runtime.
  }
}
