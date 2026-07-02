import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { TrackRef } from '../types';

export type DownloadedTrack = {
  track: TrackRef;
  fileUri: string;
  sizeBytes: number;
  downloadedAt: string; // ISO
};

type DownloadsState = {
  /** videoId → downloaded file record. Persisted. */
  index: Record<string, DownloadedTrack>;
  /** videoId → progress 0..1 for in-flight downloads. Not persisted. */
  active: Record<string, number>;

  isDownloaded: (videoId: string) => boolean;
  localUri: (videoId: string) => string | null;
  totalSizeBytes: () => number;
  addDownloaded: (entry: DownloadedTrack) => void;
  removeDownloaded: (videoId: string) => void;
  clearIndex: () => void;
  setProgress: (videoId: string, progress: number) => void;
  clearProgress: (videoId: string) => void;
};

export const useDownloadsStore = create<DownloadsState>()(
  persist(
    (set, get) => ({
      index: {},
      active: {},

      isDownloaded: (videoId) => videoId in get().index,
      localUri: (videoId) => get().index[videoId]?.fileUri ?? null,
      totalSizeBytes: () =>
        Object.values(get().index).reduce((sum, d) => sum + d.sizeBytes, 0),
      addDownloaded: (entry) =>
        set((s) => ({ index: { ...s.index, [entry.track.videoId]: entry } })),
      removeDownloaded: (videoId) =>
        set((s) => {
          const { [videoId]: _, ...index } = s.index;
          return { index };
        }),
      clearIndex: () => set({ index: {} }),
      setProgress: (videoId, progress) =>
        set((s) => ({ active: { ...s.active, [videoId]: progress } })),
      clearProgress: (videoId) =>
        set((s) => {
          const { [videoId]: _, ...active } = s.active;
          return { active };
        }),
    }),
    {
      name: 'resono.downloads',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ index }) => ({ index }),
    },
  ),
);
