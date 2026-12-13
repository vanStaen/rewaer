import React from "react";
import { createRoot } from "react-dom/client";

import { consoleGreetings } from "./helpers/dev/consoleGreetings.js";
import { installKeychainTokenStore } from "./helpers/keychainTokenStore.ts";
import App from "./App.tsx";

process.env.PROD && consoleGreetings();

// Native app: keep the login tokens in the iOS Keychain
installKeychainTokenStore();

const rootElement = document.getElementById("root");
if (rootElement) {
  const root = createRoot(rootElement);
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
}
