import { getSuggestions } from "./getSuggestions";

describe("getSuggestions", () => {
  it("returns used values, most used first, without blanks", () => {
    expect(
      getSuggestions(["Zara", "Levis", null, " ", "Levis", undefined, "Cos"]),
    ).toEqual(["Levis", "Cos", "Zara"]);
  });

  it("groups values case-insensitively and keeps the most used spelling", () => {
    expect(getSuggestions(["levis", "Levis ", "Levis", "LEVIS"])).toEqual([
      "Levis",
    ]);
  });

  it("keeps only values containing the query", () => {
    expect(getSuggestions(["Levis", "Zara", "Cos"], "a")).toEqual(["Zara"]);
    expect(getSuggestions(["Levis", "Zara", "Cos"], " EV")).toEqual(["Levis"]);
  });

  it("leaves out the value once it is typed in full", () => {
    expect(getSuggestions(["Levis", "Levis Strauss"], "levis")).toEqual([
      "Levis Strauss",
    ]);
  });

  it("returns at most the given number of suggestions", () => {
    expect(getSuggestions(["a", "b", "c"], "", 2)).toEqual(["a", "b"]);
  });
});
