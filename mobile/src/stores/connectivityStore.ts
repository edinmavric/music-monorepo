import { create } from 'zustand';

/**
 * Lightweight connectivity signal, inferred from API request outcomes.
 * TODO: replace with @react-native-community/netinfo for real reachability
 * and wifi-vs-cellular detection (downloads currently assume wifi).
 */
type ConnectivityState = {
  isOnline: boolean;
  /** Stubbed true until netinfo is wired in. */
  isWifi: boolean;
  setOnline: (online: boolean) => void;
};

export const useConnectivityStore = create<ConnectivityState>((set) => ({
  isOnline: true,
  isWifi: true,
  setOnline: (isOnline) => set({ isOnline }),
}));
