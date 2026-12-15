// Deixa o Metro enxergar o pacote do núcleo financeiro, que fica fora desta pasta.
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const root = path.resolve(__dirname, '../..');
const config = getDefaultConfig(__dirname);
config.watchFolders = [path.join(root, 'packages/core')];
config.resolver.extraNodeModules = { '@meioameio/core': path.join(root, 'packages/core/src') };
module.exports = config;
