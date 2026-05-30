// Metro config for BookNest (Android-only)
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Metro doesn't know how to handle .wasm imports — the expo-sqlite web
// worker imports a .wasm file, but during SSR / web bundling Metro tries
// to resolve it as a JS/TS source module (appending .js/.ts etc).
// Adding 'wasm' to assetExts tells Metro this is a binary asset.
config.resolver.assetExts.push('wasm');

module.exports = config;