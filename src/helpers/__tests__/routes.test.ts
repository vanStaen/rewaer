import { getProfilePath } from "../routes";

describe("getProfilePath", () => {
  it("puts the profile of a user under /user/", () => {
    expect(getProfilePath("alice")).toBe("/user/alice");
  });

  it("encodes the username", () => {
    expect(getProfilePath("a b/c")).toBe("/user/a%20b%2Fc");
  });
});
