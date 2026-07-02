/**
 * RNTP background playback service — remote (lock screen / notification /
 * headset) controls. Registered from the app entry (index.js) on native only,
 * so the module-scope import here never evaluates on web.
 */
import TrackPlayer, { Event } from 'react-native-track-player';
import { next, previous } from './controller';

export async function playbackService(): Promise<void> {
  TrackPlayer.addEventListener(Event.RemotePlay, () => TrackPlayer.play());
  TrackPlayer.addEventListener(Event.RemotePause, () => TrackPlayer.pause());
  TrackPlayer.addEventListener(Event.RemoteNext, () => void next());
  TrackPlayer.addEventListener(Event.RemotePrevious, () => void previous());
  TrackPlayer.addEventListener(Event.RemoteSeek, (e) => TrackPlayer.seekTo(e.position));
  TrackPlayer.addEventListener(Event.RemoteDuck, async (e) => {
    if (e.paused) await TrackPlayer.pause();
  });
}
