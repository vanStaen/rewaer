import React from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";

import { consoleGreetings } from "./helpers/dev/consoleGreetings.js";
import { installKeychainTokenStore } from "./helpers/keychainTokenStore.ts";
import App from "./App.tsx";
import { AppErrorBoundary } from "./components/AppErrorBoundary/AppErrorBoundary.tsx";
import { ErrorState } from "./components/ErrorState/ErrorState.tsx";

process.env.PROD && consoleGreetings();

// Native app: keep the login tokens in the iOS Keychain
installKeychainTokenStore();

const rootElement = document.getElementById("root");
if (rootElement) {
  const root = createRoot(rootElement);
  root.render(
    <React.StrictMode>
      {/* Last resort, when the app crashes outside of a page (pages have their
          own boundary). ErrorState needs a router; without onRetry, its
          "Try again" reloads the app. */}
      <AppErrorBoundary
        fallback={(error) => (
          <MemoryRouter>
            <ErrorState error={error} />
          </MemoryRouter>
        )}
      >
        <App />
      </AppErrorBoundary>
    </React.StrictMode>,
  );
}
