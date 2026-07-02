import { Platform } from 'react-native';
import { create } from 'zustand';

/**
 * Connectivity signal for the app.
 *
 * `isOnline` is kept fresh from two sources: API request outcomes (see
 * api/client.ts) and, when available, @react-native-community/netinfo — a
 * native module with no web build, so it is loaded through a guard exactly
 * like react-native-track-player. `isWifi` drives the "Wi-Fi only" download
 * setting; until a netinfo event arrives it defaults to true so downloads are
 * never wrongly blocked on first launch.
 */
type ConnectivityState = {
  isOnline: boolean;
  isWifi: boolean;
  setOnline: (online: boolean) => void;
  setFromNetInfo: (online: boolean, isWifi: boolean) => void;
};

export const useConnectivityStore = create<ConnectivityState>((set) => ({
  isOnline: true,
  isWifi: true,
  setOnline: (isOnline) => set({ isOnline }),
  setFromNetInfo: (isOnline, isWifi) => set({ isOnline, isWifi }),
}));

type NetInfoModule = typeof import('@react-native-community/netinfo');

let netInfoCached: NetInfoModule | null | undefined;
function getNetInfo(): NetInfoModule | null {
  if (Platform.OS === 'web') return null;
  if (netInfoCached === undefined) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      netInfoCached = require('@react-native-community/netinfo') as NetInfoModule;
    } catch {
      netInfoCached = null;
    }
  }
  return netInfoCached ?? null;
}

let unsubscribe: (() => void) | null = null;

/**
 * Begin listening for connectivity changes. Idempotent; safe to call on every
 * app start. No-op on web / where the native module is absent (the store keeps
 * its request-inferred `isOnline` and optimistic `isWifi`).
 */
export function initConnectivity(): void {
  if (unsubscribe) return;
  const netInfo = getNetInfo();
  if (!netInfo) return;
  const NetInfo = netInfo.default;
  unsubscribe = NetInfo.addEventListener((state) => {
    const isOnline = state.isConnected !== false && state.isInternetReachable !== false;
    const isWifi = state.type === 'wifi' || state.type === 'ethernet';
    useConnectivityStore.getState().setFromNetInfo(isOnline, isWifi);
  });
}

export function stopConnectivity(): void {
  unsubscribe?.();
  unsubscribe = null;
}
