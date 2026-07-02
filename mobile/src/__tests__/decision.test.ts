import { shouldAutoDownload, type AutoDownloadContext } from '../downloads/decision';
import type { UserSettings } from '../types';

const settings = (over: Partial<UserSettings> = {}): UserSettings => ({
  downloadMode: 'off',
  audioQuality: 'medium',
  wifiOnlyDownloads: false,
  ...over,
});

const ctx = (over: Partial<AutoDownloadContext> = {}): AutoDownloadContext => ({
  trigger: 'completedPlay',
  isFavorite: false,
  isWifi: true,
  alreadyDownloaded: false,
  ...over,
});

describe('shouldAutoDownload', () => {
  it('never downloads in off mode', () => {
    expect(shouldAutoDownload(settings({ downloadMode: 'off' }), ctx())).toBe(false);
    expect(shouldAutoDownload(settings({ downloadMode: 'off' }), ctx({ trigger: 'favorited', isFavorite: true }))).toBe(false);
  });

  it('never auto-downloads in manual mode', () => {
    expect(shouldAutoDownload(settings({ downloadMode: 'manual' }), ctx())).toBe(false);
    expect(shouldAutoDownload(settings({ downloadMode: 'manual' }), ctx({ trigger: 'favorited', isFavorite: true }))).toBe(false);
  });

  it('auto mode saves every completed play, favorite or not', () => {
    expect(shouldAutoDownload(settings({ downloadMode: 'auto' }), ctx())).toBe(true);
    expect(shouldAutoDownload(settings({ downloadMode: 'auto' }), ctx({ isFavorite: true }))).toBe(true);
  });

  it('auto mode does not download on the favorited trigger alone', () => {
    expect(shouldAutoDownload(settings({ downloadMode: 'auto' }), ctx({ trigger: 'favorited', isFavorite: true }))).toBe(false);
  });

  it('favorites mode saves when a track is favorited', () => {
    expect(shouldAutoDownload(settings({ downloadMode: 'favorites' }), ctx({ trigger: 'favorited', isFavorite: true }))).toBe(true);
  });

  it('favorites mode saves a favorite that finishes playing, but not a non-favorite', () => {
    expect(shouldAutoDownload(settings({ downloadMode: 'favorites' }), ctx({ isFavorite: true }))).toBe(true);
    expect(shouldAutoDownload(settings({ downloadMode: 'favorites' }), ctx({ isFavorite: false }))).toBe(false);
  });

  it('wifiOnlyDownloads blocks off-wifi automatic downloads in every mode', () => {
    for (const downloadMode of ['auto', 'favorites'] as const) {
      expect(
        shouldAutoDownload(settings({ downloadMode, wifiOnlyDownloads: true }), ctx({ isWifi: false, isFavorite: true, trigger: 'favorited' })),
      ).toBe(false);
      expect(
        shouldAutoDownload(settings({ downloadMode, wifiOnlyDownloads: true }), ctx({ isWifi: false, isFavorite: true })),
      ).toBe(false);
    }
  });

  it('wifiOnlyDownloads allows downloads on wifi', () => {
    expect(
      shouldAutoDownload(settings({ downloadMode: 'auto', wifiOnlyDownloads: true }), ctx({ isWifi: true })),
    ).toBe(true);
  });

  it('never re-downloads a track that is already on disk', () => {
    expect(shouldAutoDownload(settings({ downloadMode: 'auto' }), ctx({ alreadyDownloaded: true }))).toBe(false);
    expect(
      shouldAutoDownload(settings({ downloadMode: 'favorites' }), ctx({ trigger: 'favorited', isFavorite: true, alreadyDownloaded: true })),
    ).toBe(false);
  });
});
