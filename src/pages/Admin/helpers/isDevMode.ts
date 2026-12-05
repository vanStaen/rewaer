const LOCAL_HOSTNAMES = ["localhost", "127.0.0.1", "[::1]"];

// True when the app runs in development (webpack dev build) on localhost.
// The backend checks it again: the /dev routes only exist with the dev auth
// bypass on, for local requests.
export const isDevMode = (): boolean =>
  !process.env.PROD &&
  typeof window !== "undefined" &&
  LOCAL_HOSTNAMES.includes(window.location.hostname);
