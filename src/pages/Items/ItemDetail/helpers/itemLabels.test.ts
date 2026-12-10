import {
  getCategoryLabel,
  getColorsLabel,
  getPatternLabel,
} from "./itemLabels";

describe("itemLabels", () => {
  it("translates the category code", () => {
    expect(getCategoryLabel("I3", 1, "en")).toBe("T-shirt");
    expect(getCategoryLabel("I13", 1, "en")).toBe("Jacket&Coat");
    expect(getCategoryLabel("I13", 2, "fr")).toBe("Veste&Manteau");
    expect(getCategoryLabel(null, 1, "en")).toBeNull();
    expect(getCategoryLabel("unknown", 1, "en")).toBeNull();
  });

  it("joins the color labels", () => {
    expect(getColorsLabel(["C1", "C2"], "en")).toBe("White, Black");
    expect(getColorsLabel(["C1"], "fr")).toBe("Blanc");
    expect(getColorsLabel([], "en")).toBeNull();
    expect(getColorsLabel(null, "en")).toBeNull();
  });

  it("translates the pattern code", () => {
    expect(getPatternLabel("P3", "en")).toBe("Print");
    expect(getPatternLabel(undefined, "en")).toBeNull();
  });
});
