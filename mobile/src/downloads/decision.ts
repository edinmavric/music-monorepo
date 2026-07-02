/**
 * Pure decision function for automatic downloads. See design spec §5:
 *   off       — never auto-download
 *   manual    — only explicit user downloads (never automatic)
 *   auto      — save every track after it completes playing
 *   favorites — save when a track is favorited, or when a favorite completes playing
 * `wifiOnlyDownloads` gates every automatic download.
 */
import type { UserSettings } from '../types';

export type AutoDownloadContext = {
  /** What just happened. */
  trigger: 'completedPlay' | 'favorited';
  /** Whether the track is in the user's favorites. */
  isFavorite: boolean;
  /** Current connection. TODO: wire @react-native-community/netinfo; stubbed true for now. */
  isWifi: boolean;
  /** Already on disk — never re-download. */
  alreadyDownloaded: boolean;
};

export function shouldAutoDownload(settings: UserSettings, ctx: AutoDownloadContext): boolean {
  if (ctx.alreadyDownloaded) return false;
  if (settings.wifiOnlyDownloads && !ctx.isWifi) return false;

  switch (settings.downloadMode) {
    case 'off':
    case 'manual':
      return false;
    case 'auto':
      return ctx.trigger === 'completedPlay';
    case 'favorites':
      return ctx.trigger === 'favorited' || (ctx.trigger === 'completedPlay' && ctx.isFavorite);
  }
}
