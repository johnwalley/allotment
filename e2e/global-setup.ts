import path from "path";
import webpack from "webpack";

/** Bundles the fixture page, so that the tests run against the code in `src`. */
export default async function globalSetup() {
  const compiler = webpack({
    mode: "development",
    devtool: "inline-source-map",
    entry: path.resolve(__dirname, "fixture/index.tsx"),
    output: {
      path: path.resolve(__dirname, "fixture/dist"),
      filename: "bundle.js",
    },
    resolve: { extensions: [".tsx", ".ts", ".js"] },
    module: {
      rules: [
        {
          test: /\.tsx?$/,
          exclude: /node_modules/,
          loader: "babel-loader",
          options: {
            configFile: false,
            presets: [
              ["@babel/preset-react", { runtime: "automatic" }],
              "@babel/preset-typescript",
            ],
          },
        },
        {
          test: /\.css$/,
          use: [
            "style-loader",
            {
              loader: "css-loader",
              options: {
                modules: {
                  namedExport: false,
                  exportLocalsConvention: "as-is",
                },
              },
            },
          ],
        },
      ],
    },
  });

  await new Promise<void>((resolve, reject) => {
    compiler.run((error, stats) => {
      if (error) {
        reject(error);
      } else if (stats?.hasErrors()) {
        reject(new Error(stats.toString("errors-only")));
      } else {
        compiler.close((error) => (error ? reject(error) : resolve()));
      }
    });
  });
}
