/**
 * Share-code helpers. Shared playlists travel as `resono://shared/{code}`
 * deep links plus a plain code for manual entry.
 */

export const SHARE_SCHEME_PREFIX = 'resono://shared/';

export function buildShareUrl(shareCode: string): string {
  return `${SHARE_SCHEME_PREFIX}${shareCode}`;
}

export function buildShareMessage(playlistName: string, shareCode: string): string {
  return `Listen to ${playlistName} on Resono: ${buildShareUrl(shareCode)} (code: ${shareCode})`;
}

/**
 * Extract a share code from whatever the user pasted: a bare code, a
 * resono:// link, an https link containing /shared/{code} or /s/{code},
 * or a full share message containing "(code: X)".
 */
export function parseShareInput(input: string): string | null {
  const text = input.trim();
  if (!text) return null;

  const codeTag = text.match(/\(code:\s*([A-Za-z0-9_-]+)\s*\)/);
  if (codeTag) return codeTag[1];

  const deepLink = text.match(/resono:\/\/shared\/([A-Za-z0-9_-]+)/i);
  if (deepLink) return deepLink[1];

  const urlPath = text.match(/https?:\/\/[^\s]*\/(?:shared|s)\/([A-Za-z0-9_-]+)/i);
  if (urlPath) return urlPath[1];

  // Bare code: single token, url-safe characters only.
  if (/^[A-Za-z0-9_-]{4,32}$/.test(text)) return text;

  return null;
}
