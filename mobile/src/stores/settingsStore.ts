import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { settingsApi } from '../api/endpoints';
import type { UserSettings } from '../types';

export const DEFAULT_SETTINGS: UserSettings = {
  downloadMode: 'manual',
  audioQuality: 'medium',
  wifiOnlyDownloads: true,
};

type SettingsState = {
  settings: UserSettings;
  /** Replace local copy (e.g. from AuthResponse.user.settings). */
  setLocal: (settings: UserSettings) => void;
  /** Optimistically update locally, then persist to the server. */
  update: (patch: Partial<UserSettings>) => Promise<void>;
  /** Pull latest from the server. */
  syncFromServer: () => Promise<void>;
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      settings: DEFAULT_SETTINGS,
      setLocal: (settings) => set({ settings }),
      update: async (patch) => {
        const previous = get().settings;
        const next = { ...previous, ...patch };
        set({ settings: next });
        try {
          const saved = await settingsApi.update(next);
          set({ settings: saved });
        } catch {
          // Keep the local value; it will re-sync on next launch/login.
        }
      },
      syncFromServer: async () => {
        try {
          set({ settings: await settingsApi.get() });
        } catch {
          // Offline — local copy stands.
        }
      },
    }),
    { name: 'resono.settings', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
