import { isPrivateInspiration } from "./isPrivateInspiration";

describe("isPrivateInspiration", () => {
  it("is always private when posted by a visitor", () => {
    expect(isPrivateInspiration({ source: "visitors", private: true })).toBe(
      true,
    );
    expect(isPrivateInspiration({ source: "visitors", private: false })).toBe(
      true,
    );
  });

  it("follows the private flag for the user's own inspirations", () => {
    expect(isPrivateInspiration({ source: "mine", private: true })).toBe(true);
    expect(isPrivateInspiration({ source: "mine", private: false })).toBe(
      false,
    );
  });
});
