const HtmlWebpackPlugin = require("html-webpack-plugin");
const CopyPlugin = require("copy-webpack-plugin");
const webpack = require("webpack");
const path = require("path");
const { devServerProxy } = require("./devProxy.cjs");

// Build targets:
// - web (default): served by the Express server from build/, at the site root.
// - native (BUILD_TARGET=native, `npm run build:native`): bundled into the
//   Capacitor iOS app and served from capacitor://localhost, so it uses the
//   absolute production URLs and relative asset paths, in build-native/.
module.exports = (_env, argv) => {
  const isNative = process.env.BUILD_TARGET === "native";
  const isProd = argv.mode === "production";
  const useProdUrls = isProd || isNative;

  return {
    devtool: "source-map",
    devServer: {
      historyApiFallback: true,
      port: 3003,
      liveReload: true,
      hot: false,
      // The API is served on the same origin (see devProxy.cjs)
      proxy: devServerProxy,
    },
    entry: { index: "./src/index.js" },
    mode: isProd ? "production" : "development",
    output: {
      path: path.resolve(__dirname, isNative ? "build-native" : "build"),
      // "auto": webpack resolves assets next to index.js at runtime, so they
      // load from any origin or sub-path and after client-side navigation to
      // nested routes (a plain "./" would resolve against /looks/… there).
      publicPath: isNative ? "auto" : "/",
    },
    plugins: [
      new HtmlWebpackPlugin({
        template: "./public/index.html",
        // The web app needs <base href="/"> for deep links; the native bundle
        // must resolve its files relative to index.html.
        baseHref: isNative ? null : "/",
      }),
      new webpack.DefinePlugin({
        "process.env.API_URL": JSON.stringify(
          // Development: same origin as the page, the dev server forwards
          // the API requests to the backend (see devProxy.cjs)
          useProdUrls ? "https://rewaer.com" : "",
        ),
        "process.env.HOST_URL": JSON.stringify(
          useProdUrls ? "https://www.rewaer.com" : "http://localhost:3003",
        ),
        "process.env.PROD": isProd,
        "process.env.NATIVE": isNative,
      }),
      new CopyPlugin({
        patterns: [
          { from: "public/rewaer_logo_24.png" },
          { from: "public/rewaer_logo_128.png" },
          { from: "public/rewaer_logo_512.png" },
          // The wordmark in the footer of the emails (mail clients don't show svg)
          { from: "public/rewaer_wordmark_email.png" },
          { from: "public/manifest.webmanifest" },
        ],
      }),
    ],
    resolve: {
      extensions: ["*", ".js", ".jsx", ".tsx", ".ts"],
      alias: {
        "@components": path.resolve(__dirname, "src/components"),
        "@helpers": path.resolve(__dirname, "src/helpers"),
        "@hooks": path.resolve(__dirname, "src/hooks"),
        "@img": path.resolve(__dirname, "src/img"),
        "@lib": path.resolve(__dirname, "src/lib"),
        "@pages": path.resolve(__dirname, "src/pages"),
        "@stores": path.resolve(__dirname, "src/stores"),
        "@type": path.resolve(__dirname, "src/types"),
      },
    },
    module: {
      rules: [
        {
          test: /\.(j|t)sx?$/,
          exclude: /node_modules/,
          loader: require.resolve("babel-loader"),
        },
        {
          test: /\.css$/,
          use: ["style-loader", "css-loader"],
        },
        {
          test: /\.less$/,
          use: ["style-loader", "css-loader", "less-loader"],
        },
        {
          test: /\.(jpe?g|png|gif|svg)$/i,
          use: ["file-loader"],
        },
      ],
    },
  };
};
