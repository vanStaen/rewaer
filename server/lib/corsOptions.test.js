import {
  corsOptionsFor,
  NATIVE_APP_ORIGINS,
  WEB_ORIGINS,
} from "./corsOptions.js";

const request = (host) => ({ get: (name) => (name === "host" ? host : "") });

describe("corsOptionsFor", () => {
  it("allows the web and native origins with credentials in production", () => {
    expect(corsOptionsFor(request("rewaer.com"))).toEqual({
      origin: [
        "https://www.rewaer.com",
        "https://rewaer.com",
        "http://rewaer.herokuapp.com",
        "https://rewaer.herokuapp.com",
        "capacitor://localhost",
        "http://localhost",
      ],
      credentials: true,
      optionsSuccessStatus: 200,
    });
  });

  it("allows the dev server and the native app on the local API", () => {
    expect(corsOptionsFor(request("localhost:5001"))).toEqual({
      origin: ["http://localhost:3003", ...NATIVE_APP_ORIGINS],
      optionsSuccessStatus: 200,
    });
  });

  it("leaves the allowed headers to the preflight (Authorization included)", () => {
    expect(corsOptionsFor(request("rewaer.com"))).not.toHaveProperty(
      "allowedHeaders",
    );
    expect(WEB_ORIGINS).not.toContain("*");
  });
});
