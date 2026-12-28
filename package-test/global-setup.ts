import { execFileSync } from "child_process";
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "fs";
import path from "path";
import webpack from "webpack";

const ROOT = path.resolve(__dirname, "..");
/** The installed app. Not committed. */
export const APP = path.resolve(__dirname, ".app");

const npm = (args: string[], cwd: string) =>
  execFileSync("npm", args, {
    cwd,
    stdio: "inherit",
    shell: process.platform === "win32",
  });

/**
 * Installs the packed library in a small app, with the version of React in
 * `REACT_VERSION`, and bundles it. Build the library first.
 */
export default async function globalSetup() {
  const react = process.env.REACT_VERSION ?? "19";

  rmSync(APP, { recursive: true, force: true });
  mkdirSync(APP);
  cpSync(path.resolve(__dirname, "app"), APP, { recursive: true });
  writeFileSync(path.join(APP, "package.json"), '{ "private": true }\n');

  npm(["pack", "--pack-destination", APP], ROOT);
  const tarball = readdirSync(APP).find((file) => file.endsWith(".tgz"))!;
  // Fails if a peer dependency doesn't accept this version of React
  npm(
    [
      "install",
      "--no-audit",
      "--no-fund",
      "--strict-peer-deps",
      `./${tarball}`,
      `react@${react}`,
      `react-dom@${react}`,
    ],
    APP,
  );

  const compiler = webpack({
    mode: "development",
    devtool: false,
    context: APP,
    entry: react.startsWith("17") ? "./index.react17.js" : "./index.js",
    output: { path: path.join(APP, "dist"), filename: "bundle.js" },
    // Only the app's own packages, never those installed for the repo
    resolve: { modules: [path.join(APP, "node_modules")] },
    module: {
      rules: [{ test: /\.css$/, use: ["style-loader", "css-loader"] }],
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
