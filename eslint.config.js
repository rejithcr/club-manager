// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  {
    ignores: [
      ".github/**/*",
      "dist/**/*",
      "backend/**/*",
      "firebase/**/*",
      "scheduled-jobs/**/*",
      "node_modules/**/*",
      "ios/**/*",
      "android/**/*",
      "src/helpers/tbd/**/*",
      "src/hooks/use-http-replacedwith-rtk.tsx"
    ],
    rules: {
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/refs": "off",
      "react-hooks/immutability": "off"
    }
  },
  {
    rules: {
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/refs": "off",
      "react-hooks/immutability": "off"
    }
  }
]);
