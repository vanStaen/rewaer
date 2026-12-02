const HtmlWebpackPlugin = require("html-webpack-plugin");
const CopyPlugin = require("copy-webpack-plugin");
const webpack = require("webpack");
const path = require("path");

module.exports = (_env, argv) => {
  const isProd = argv.mode === "production";

  return {
    devtool: "source-map",
    devServer: {
      historyApiFallback: true,
      port: 3003,
      liveReload: true,
      hot: false,
    },
    entry: { index: "./src/index.js" },
    mode: isProd ? "production" : "development",
    output: {
      path: path.resolve(__dirname, "build"),
      publicPath: "/",
    },
    plugins: [
      new HtmlWebpackPlugin({
        template: "./public/index.html",
      }),
      new webpack.DefinePlugin({
        "process.env.API_URL": JSON.stringify(
          isProd ? "https://rewaer.com" : "http://localhost:5001",
        ),
        "process.env.HOST_URL": JSON.stringify(
          isProd ? "https://www.rewaer.com" : "http://localhost:3003",
        ),
        "process.env.PROD": isProd,
      }),
      new CopyPlugin({
        patterns: [
          { from: "public/rewaer_logo_24.png" },
          { from: "public/rewaer_logo_128.png" },
          { from: "public/rewaer_logo_512.png" },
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
