import { getSpaStatus } from "./spaStatus.js";

describe("getSpaStatus", () => {
  it.each(["/items/123", "/looks/123", "/items/123/", "/looks/abc"])(
    "is 404 for %s",
    (path) => {
      expect(getSpaStatus(path)).toBe(404);
    },
  );

  it.each([
    "/",
    "/items",
    "/items/",
    "/looks",
    "/looks/",
    "/looks/create",
    "/item/123",
    "/look/123",
    "/someuser",
  ])("is 200 for %s", (path) => {
    expect(getSpaStatus(path)).toBe(200);
  });
});
