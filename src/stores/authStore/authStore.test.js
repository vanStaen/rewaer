import { AuthStore } from "./authStore";
import { getHasAccess } from "./getHasAccess.js";
import { ApiError } from "@helpers/errors";

jest.mock("./getHasAccess.js", () => ({ getHasAccess: jest.fn() }));
jest.mock("./deleteLogout.ts", () => ({ deleteLogout: jest.fn() }));
jest.mock("./postLogin.ts", () => ({ postLogin: jest.fn() }));
jest.mock("../userStore/userStore.js", () => ({ userStore: {} }));

describe("AuthStore.checkAccess", () => {
  beforeEach(() => getHasAccess.mockReset());

  it("stores the server's answer", async () => {
    const store = new AuthStore();
    getHasAccess.mockResolvedValue(true);
    await store.checkAccess();
    expect(store.hasAccess).toBe(true);
    expect(store.accessError).toBeNull();
    expect(store.isCheckingAccess).toBe(false);
  });

  it("keeps the user logged in when the server can't be reached", async () => {
    const store = new AuthStore();
    store.setHasAccess(true);
    const error = new ApiError("offline");
    getHasAccess.mockRejectedValue(error);
    await store.checkAccess();
    expect(store.hasAccess).toBe(true);
    expect(store.accessError).toBe(error);
    expect(store.isCheckingAccess).toBe(false);
  });

  it("forgets the error once the server answers again", async () => {
    const store = new AuthStore();
    getHasAccess.mockRejectedValueOnce(new ApiError("network"));
    await store.checkAccess();
    getHasAccess.mockResolvedValue(false);
    await store.checkAccess();
    expect(store.accessError).toBeNull();
    expect(store.hasAccess).toBe(false);
  });
});
