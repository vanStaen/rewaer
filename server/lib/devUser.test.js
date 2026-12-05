/**
 * @jest-environment node
 */
import fs from "fs";
import {
  DEFAULT_DEV_USER_ID,
  DEV_USER_FILE,
  getDevUserId,
  resetDevUserId,
  setDevUserId,
} from "./devUser.js";

let saved = null;

beforeAll(() => {
  if (fs.existsSync(DEV_USER_FILE)) saved = fs.readFileSync(DEV_USER_FILE);
});

afterAll(() => {
  if (saved !== null) fs.writeFileSync(DEV_USER_FILE, saved);
  else fs.rmSync(DEV_USER_FILE, { force: true });
});

beforeEach(() => {
  fs.rmSync(DEV_USER_FILE, { force: true });
  resetDevUserId();
});

describe("dev user", () => {
  it("is the user 1 by default", () => {
    expect(getDevUserId()).toBe(DEFAULT_DEV_USER_ID);
  });

  it("can be changed, and is kept across restarts", () => {
    expect(setDevUserId(7)).toBe("7");
    expect(getDevUserId()).toBe("7");
    resetDevUserId(); // as after a restart
    expect(getDevUserId()).toBe("7");
  });

  it("refuses an invalid id", () => {
    expect(() => setDevUserId("abc")).toThrow();
    expect(() => setDevUserId(0)).toThrow();
    expect(getDevUserId()).toBe(DEFAULT_DEV_USER_ID);
  });
});
