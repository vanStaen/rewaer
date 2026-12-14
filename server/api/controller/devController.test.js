/**
 * @jest-environment node
 */
import express from "express";

jest.mock("../../models/User.js", () => ({
  User: { findAll: jest.fn(), findOne: jest.fn(), update: jest.fn() },
}));
jest.mock("../../lib/devUser.js", () => ({
  getDevUserId: jest.fn(() => "1"),
  setDevUserId: jest.fn(),
}));

const loadRouter = (bypass) => {
  let router;
  jest.isolateModules(() => {
    process.env.DEV_AUTH_BYPASS = bypass ? "true" : "false";
    jest.spyOn(console, "warn").mockImplementation(() => {});
    router = require("./devController.js").router;
    console.warn.mockRestore();
  });
  return router;
};

const startApp = (router) => {
  const app = express();
  app.use(express.json());
  app.use("/dev", router);
  return new Promise((resolve) => {
    const server = app.listen(0, "127.0.0.1", () => resolve(server));
  });
};

const withApp = async (bypass, run) => {
  const server = await startApp(loadRouter(bypass));
  try {
    await run(`http://127.0.0.1:${server.address().port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
};

const { User } = require("../../models/User.js");
const { setDevUserId } = require("../../lib/devUser.js");

afterAll(() => {
  delete process.env.DEV_AUTH_BYPASS;
});

beforeEach(() => {
  User.findAll.mockReset();
  User.findOne.mockReset();
  setDevUserId.mockReset();
});

describe("dev routes", () => {
  it("don't exist without the dev auth bypass", () =>
    withApp(false, async (url) => {
      expect((await fetch(`${url}/dev/users`)).status).toBe(404);
      const res = await fetch(`${url}/dev/user`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: 2 }),
      });
      expect(res.status).toBe(404);
      expect(setDevUserId).not.toHaveBeenCalled();
    }));

  it("list the users and the current one", () =>
    withApp(true, async (url) => {
      User.findAll.mockResolvedValue([{ id: 1, userName: "admin" }]);
      const res = await fetch(`${url}/dev/users`);
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({
        currentUserId: 1,
        users: [{ id: 1, userName: "admin" }],
      });
    }));

  it("change the user", () =>
    withApp(true, async (url) => {
      User.findOne.mockResolvedValue({ id: 2 });
      const res = await fetch(`${url}/dev/user`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: 2 }),
      });
      expect(res.status).toBe(200);
      expect(setDevUserId).toHaveBeenCalledWith(2);
    }));

  it("refuse an unknown user", () =>
    withApp(true, async (url) => {
      User.findOne.mockResolvedValue(null);
      const res = await fetch(`${url}/dev/user`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: 99 }),
      });
      expect(res.status).toBe(404);
      expect(setDevUserId).not.toHaveBeenCalled();
    }));
});
