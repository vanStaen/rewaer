/**
 * @jest-environment node
 */
import fs from "fs";
import path from "path";

const {
  API_PREFIXES,
  devServerProxy,
  isApiRequest,
} = require("./devProxy.cjs");

const request = ({
  method = "GET",
  accept = "*/*",
  remoteAddress = "127.0.0.1",
} = {}) => ({ method, headers: { accept }, socket: { remoteAddress } });

const PAGE_LOAD = "text/html,application/xhtml+xml,*/*;q=0.8";

describe("dev server proxy", () => {
  it("knows every router mounted in server/index.js", () => {
    const source = fs.readFileSync(
      path.join(__dirname, "server/index.js"),
      "utf8",
    );
    const mounted = [...source.matchAll(/app\.use\("\/([a-z]+)",/g)].map(
      (match) => match[1],
    );
    expect(mounted.length).toBeGreaterThan(0);
    expect([...API_PREFIXES].sort()).toEqual([...mounted].sort());
  });

  it.each([
    ["/auth/login/", "POST"],
    ["/auth/access/", "GET"],
    ["/look", "GET"],
    ["/user/me", "PATCH"],
    ["/upload", "POST"],
    ["/picture/url", "GET"],
    ["/healthcheck", "GET"],
  ])("forwards the API request %s %s", (pathname, method) => {
    expect(isApiRequest(pathname, request({ method }))).toBe(true);
  });

  it("forwards images and other non-HTML GETs", () => {
    expect(
      isApiRequest("/picture/x.jpg", request({ accept: "image/avif,*/*" })),
    ).toBe(true);
  });

  it.each(["/user/alice", "/look/12", "/item/3", "/admin", "/search"])(
    "lets the dev server render the page %s",
    (pathname) => {
      expect(isApiRequest(pathname, request({ accept: PAGE_LOAD }))).toBe(
        false,
      );
    },
  );

  it.each(["/looks", "/items/add", "/moodboard", "/users", "/index.js", "/"])(
    "does not forward %s, which only starts like an API path",
    (pathname) => {
      expect(isApiRequest(pathname, request())).toBe(false);
    },
  );

  it("only forwards requests from this machine", () => {
    expect(isApiRequest("/look", request({ remoteAddress: "::1" }))).toBe(true);
    expect(
      isApiRequest("/look", request({ remoteAddress: "192.168.1.20" })),
    ).toBe(false);
  });

  it("targets the local backend", () => {
    expect(devServerProxy).toEqual([
      expect.objectContaining({
        target: "http://localhost:5001",
        changeOrigin: true,
      }),
    ]);
  });
});
