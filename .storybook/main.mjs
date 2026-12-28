import { fileURLToPath } from "node:url";

/** @type {import("@storybook/react-webpack5").StorybookConfig} */
export default {
  stories: ["../stories/**/*.stories.@(js|jsx|ts|tsx)"],

  addons: ["@storybook/addon-webpack5-compiler-swc"],

  storySorts: [{ order: ["Basic", "Advanced"] }],

  framework: {
    name: "@storybook/react-webpack5",
    options: {},
  },

  webpackFinal: async (baseConfig, options) => {
    // Modify or replace config. Mutating the original reference object can cause unexpected bugs.
    const { module = {} } = baseConfig;

    const newConfig = {
      ...baseConfig,
      module: {
        ...module,
        rules: [...(module.rules || [])],
      },
    };

    //
    // CSS Modules
    // Many thanks to https://github.com/storybookjs/storybook/issues/6055#issuecomment-521046352
    //

    // First we prevent webpack from using Storybook CSS rules to process CSS modules
    newConfig.module.rules.find(
      (rule) => rule.test.toString() === "/\\.css$/",
    ).exclude = /\.module\.css$/;

    // Then we tell webpack what to do with CSS modules
    newConfig.module.rules.push({
      test: /\.module\.css$/,
      include: [
        fileURLToPath(new URL("../src/", import.meta.url)),
        fileURLToPath(new URL("../stories/", import.meta.url)),
      ],
      use: [
        "style-loader",
        {
          loader: "css-loader",
          options: {
            importLoaders: 1,
            modules: {
              namedExport: false,
              exportLocalsConvention: "as-is",
            },
          },
        },
      ],
    });

    return newConfig;
  },
};
