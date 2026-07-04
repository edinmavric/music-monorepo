/**
 * Rewrites incoming deep links before Expo Router matches them.
 *
 * react-native-track-player's Android media notification opens the app with a
 * `.../notification.click` URL (MusicService sets it so apps can detect a
 * notification tap). We have no such route, so without this the tap lands on
 * "Unmatched Route". Redirect it to the player screen instead.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  try {
    if (path.includes('notification.click')) return '/player';
  } catch {
    // fall through to default routing
  }
  return path;
}
