// Learn more: https://docs.expo.dev/guides/customizing-metro/
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

/**
 * react-native-track-player's web entry requires the optional `shaka-player`
 * peer at bundle time. Resono never uses RNTP on web (all access is behind
 * Platform guards in src/player/track-player.ts and index.js), so resolve it
 * to an empty module there instead of shipping a video engine.
 */
const defaultResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (
    platform === 'web' &&
    (moduleName === 'react-native-track-player' || moduleName.startsWith('react-native-track-player/'))
  ) {
    return { type: 'empty' };
  }
  if (defaultResolveRequest) return defaultResolveRequest(context, moduleName, platform);
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
