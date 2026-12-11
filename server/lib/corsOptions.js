// Origins of the native app (Capacitor): the iOS app serves its page from
// capacitor://localhost, the Android app from http://localhost.
export const NATIVE_APP_ORIGINS = ["capacitor://localhost", "http://localhost"];

export const WEB_ORIGINS = [
  "https://www.rewaer.com",
  "https://rewaer.com",
  "http://rewaer.herokuapp.com",
  "https://rewaer.herokuapp.com",
];

/**
 * The options of the cors middleware for a request. `allowedHeaders` is
 * left unset, so a preflight is answered with the headers it asks for,
 * Authorization (token mode of the native app) included.
 */
export const corsOptionsFor = (req) => {
  if (req.get("host") === "localhost:5001") {
    return {
      origin: ["http://localhost:3003", ...NATIVE_APP_ORIGINS],
      optionsSuccessStatus: 200,
    };
  }
  return {
    origin: [...WEB_ORIGINS, ...NATIVE_APP_ORIGINS],
    credentials: true,
    optionsSuccessStatus: 200,
  };
};
