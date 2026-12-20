const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

/*
 * O Expo detecta o monorepo (workspaces do npm) e resolve os pacotes de
 * packages/ (@rainbound/core, só a parte fora de server/) direto do código-fonte.
 */
const config = getDefaultConfig(__dirname);

module.exports = withNativeWind(config, { input: "./global.css" });
