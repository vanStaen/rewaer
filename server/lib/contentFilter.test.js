import {
  assertAcceptableText,
  assertAcceptableUserName,
  isObjectionable,
  isObjectionableUserName,
  normalize,
  ObjectionableTextError,
} from "./contentFilter.js";

describe("contentFilter", () => {
  it("normalizes case, accents, look-alike digits and repeated letters", () => {
    expect(normalize("  Enculé!! ")).toBe("encule");
    expect(normalize("N1GG3R")).toBe("nigger");
    expect(normalize("whoooore")).toBe("whore");
    expect(normalize("Hello, world")).toBe("hello world");
  });

  it.each([
    "you are a slut",
    "Du Schlampe",
    "quelle salope",
    "f4gg0t",
    "SIEG HEIL",
    "just kill yourself",
    "nique ta mère",
  ])("refuses %p", (text) => {
    expect(isObjectionable(text)).toBe(true);
  });

  it.each([
    "",
    "My new blue jacket",
    "Le train avait du retard",
    "une râpe à fromage",
    "un fagot de bois",
    "Scunthorpe United scarf",
    "This is so damn cool, shit!",
    "Size 38, bought in 2021",
    "spice market",
    "a chink in the armour",
  ])("accepts %p", (text) => {
    expect(isObjectionable(text)).toBe(false);
  });

  it("finds blocked words inside usernames", () => {
    expect(isObjectionableUserName("xx_n1gger_xx")).toBe(true);
    expect(isObjectionableUserName("heil.hitler88")).toBe(true);
    expect(isObjectionableUserName("anna_style")).toBe(false);
    expect(isObjectionableUserName("scunthorpe")).toBe(false);
  });

  it("throws a 422 error for objectionable texts only", () => {
    expect(() =>
      assertAcceptableText("Nice look", undefined, null),
    ).not.toThrow();
    let error;
    try {
      assertAcceptableText("Nice look", "you whore");
    } catch (err) {
      error = err;
    }
    expect(error).toBeInstanceOf(ObjectionableTextError);
    expect(error.status).toBe(422);
    expect(() => assertAcceptableUserName("bob")).not.toThrow();
    expect(() => assertAcceptableUserName("faggot_1")).toThrow(
      ObjectionableTextError,
    );
  });
});
