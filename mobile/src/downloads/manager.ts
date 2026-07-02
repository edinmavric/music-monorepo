/**
 * DownloadManager — transparent offline caching on expo-file-system.
 * Files live in {documentDirectory}/tracks/{videoId}.m4a; the index is
 * persisted in the downloads store (AsyncStorage).
 */
import * as FileSystem from 'expo-file-system/legacy';
import { streamUrl } from '../api/endpoints';
import { useAuthStore } from '../stores/authStore';
import { useConnectivityStore } from '../stores/connectivityStore';
import { useDownloadsStore } from '../stores/downloadsStore';
import { useSettingsStore } from '../stores/settingsStore';
import { toast } from '../stores/toastStore';
import type { TrackRef } from '../types';
import { shouldAutoDownload, type AutoDownloadContext } from './decision';

const TRACKS_DIR = () => `${FileSystem.documentDirectory ?? ''}tracks/`;

const resumables = new Map<string, FileSystem.DownloadResumable>();

function downloadsAvailable(): boolean {
  return !!FileSystem.documentDirectory;
}

async function ensureDir(): Promise<void> {
  await FileSystem.makeDirectoryAsync(TRACKS_DIR(), { intermediates: true }).catch(() => {});
}

/** Download a track for offline playback. Resolves true when saved. */
export async function downloadTrack(track: TrackRef, opts?: { silent?: boolean }): Promise<boolean> {
  const store = useDownloadsStore.getState();
  const { videoId } = track;
  if (store.isDownloaded(videoId) || videoId in store.active) return true;
  if (!downloadsAvailable()) {
    if (!opts?.silent) toast('Downloads aren’t available on this platform.');
    return false;
  }
  const token = useAuthStore.getState().accessToken;
  if (!token) return false;

  await ensureDir();
  const quality = useSettingsStore.getState().settings.audioQuality;
  const fileUri = `${TRACKS_DIR()}${videoId}.m4a`;
  store.setProgress(videoId, 0);

  const resumable = FileSystem.createDownloadResumable(
    streamUrl(videoId, quality, token),
    fileUri,
    {},
    (p) => {
      const progress =
        p.totalBytesExpectedToWrite > 0 ? p.totalBytesWritten / p.totalBytesExpectedToWrite : 0;
      useDownloadsStore.getState().setProgress(videoId, progress);
    },
  );
  resumables.set(videoId, resumable);

  try {
    const result = await resumable.downloadAsync();
    if (!result) return false; // cancelled
    const info = await FileSystem.getInfoAsync(fileUri);
    useDownloadsStore.getState().addDownloaded({
      track,
      fileUri,
      sizeBytes: info.exists && 'size' in info ? (info.size ?? 0) : 0,
      downloadedAt: new Date().toISOString(),
    });
    if (!opts?.silent) toast(`Saved for offline: ${track.title}`);
    return true;
  } catch {
    await FileSystem.deleteAsync(fileUri, { idempotent: true }).catch(() => {});
    if (!opts?.silent) toast('Download failed. Try again.', 'error');
    return false;
  } finally {
    resumables.delete(videoId);
    useDownloadsStore.getState().clearProgress(videoId);
  }
}

export async function cancelDownload(videoId: string): Promise<void> {
  const resumable = resumables.get(videoId);
  if (!resumable) return;
  try {
    await resumable.cancelAsync();
  } catch {
    // already finished/cancelled
  }
  resumables.delete(videoId);
  useDownloadsStore.getState().clearProgress(videoId);
  await FileSystem.deleteAsync(`${TRACKS_DIR()}${videoId}.m4a`, { idempotent: true }).catch(() => {});
}

export async function deleteDownload(videoId: string): Promise<void> {
  const entry = useDownloadsStore.getState().index[videoId];
  if (entry) await FileSystem.deleteAsync(entry.fileUri, { idempotent: true }).catch(() => {});
  useDownloadsStore.getState().removeDownloaded(videoId);
}

export async function clearAllDownloads(): Promise<void> {
  if (downloadsAvailable()) {
    await FileSystem.deleteAsync(TRACKS_DIR(), { idempotent: true }).catch(() => {});
  }
  useDownloadsStore.getState().clearIndex();
}

export function getTotalSizeBytes(): number {
  return useDownloadsStore.getState().totalSizeBytes();
}

/**
 * Automatic caching hook — called when a track completes playing or is
 * favorited. Applies the user's download mode via shouldAutoDownload.
 */
export async function maybeAutoDownload(
  track: TrackRef,
  trigger: AutoDownloadContext['trigger'],
  isFavorite?: boolean,
): Promise<void> {
  const settings = useSettingsStore.getState().settings;
  const favorite = isFavorite ?? isTrackFavorite(track.videoId);
  const ctx: AutoDownloadContext = {
    trigger,
    isFavorite: favorite,
    isWifi: useConnectivityStore.getState().isWifi, // TODO: real netinfo
    alreadyDownloaded: useDownloadsStore.getState().isDownloaded(track.videoId),
  };
  if (shouldAutoDownload(settings, ctx)) {
    await downloadTrack(track, { silent: true });
  }
}

// Favorites live in the react-query cache; the query layer registers a reader
// here so non-React code (the controller) can consult it without a cycle.
let favoriteReader: (videoId: string) => boolean = () => false;

export function registerFavoriteReader(reader: (videoId: string) => boolean): void {
  favoriteReader = reader;
}

function isTrackFavorite(videoId: string): boolean {
  return favoriteReader(videoId);
}
