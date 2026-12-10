import {
  createEmailPreferencesToken,
  isValidEmailPreferencesToken,
  userIdOfToken,
} from "./emailPreferencesToken.js";

process.env.AUTH_SECRET_KEY = "test-secret";

describe("email preferences token", () => {
  const token = createEmailPreferencesToken(7, "bob@example.com");

  it("holds the user id and a signature", () => {
    expect(token).toMatch(/^7-[\w-]{43}$/);
    expect(userIdOfToken(token)).toBe(7);
  });

  it("is valid for its user and email only", () => {
    expect(isValidEmailPreferencesToken(token, 7, "bob@example.com")).toBe(
      true,
    );
    expect(isValidEmailPreferencesToken(token, 7, "Bob@Example.com ")).toBe(
      true,
    );
    expect(isValidEmailPreferencesToken(token, 8, "bob@example.com")).toBe(
      false,
    );
    // The email of the account changed: the old links stop working
    expect(isValidEmailPreferencesToken(token, 7, "new@example.com")).toBe(
      false,
    );
  });

  it("can't be forged by changing the id or the signature", () => {
    const sig = token.slice(2);
    expect(isValidEmailPreferencesToken(`8-${sig}`, 8, "bob@example.com")).toBe(
      false,
    );
    const tampered = `7-${sig.slice(0, -1)}${sig.endsWith("A") ? "B" : "A"}`;
    expect(isValidEmailPreferencesToken(tampered, 7, "bob@example.com")).toBe(
      false,
    );
  });

  it("depends on the secret", () => {
    process.env.AUTH_SECRET_KEY = "another-secret";
    expect(isValidEmailPreferencesToken(token, 7, "bob@example.com")).toBe(
      false,
    );
    process.env.AUTH_SECRET_KEY = "test-secret";
  });

  it("rejects malformed tokens", () => {
    for (const bad of [
      undefined,
      null,
      "",
      "7",
      "abc-def",
      `7.${"a".repeat(43)}`,
      `x-${"a".repeat(43)}`,
    ]) {
      expect(userIdOfToken(bad)).toBeNull();
      expect(isValidEmailPreferencesToken(bad, 7, "bob@example.com")).toBe(
        false,
      );
    }
  });
});
