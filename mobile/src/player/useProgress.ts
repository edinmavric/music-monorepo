import { useEffect, useState } from 'react';
import { usePlayerStore } from '../stores/playerStore';
import { getTP } from './track-player';

/**
 * Poll playback progress without importing RNTP hooks at module scope
 * (keeps web/static export safe). 500ms while playing.
 */
export function usePlaybackProgress(): { position: number; duration: number } {
  const [progress, setProgress] = useState({ position: 0, duration: 0 });
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const index = usePlayerStore((s) => s.index);
  const track = usePlayerStore((s) => s.queue[s.index] ?? null);

  useEffect(() => {
    let mounted = true;
    const TP = getTP();
    if (!TP) return;

    const read = async () => {
      try {
        const { position, duration } = await TP.getProgress();
        if (mounted) {
          // Prefer YouTube's metadata duration: fragmented-MP4 audio can report a
          // ~2x container duration with a silent tail (see controller early-end).
          setProgress({ position, duration: (track?.durationSec ?? 0) || duration });
        }
      } catch {
        // player not ready yet
      }
    };
    void read();
    const timer = setInterval(read, isPlaying ? 500 : 2000);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, [isPlaying, index, track?.videoId, track?.durationSec]);

  return progress;
}
