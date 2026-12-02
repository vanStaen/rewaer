import {
  formatLookDate,
  getLookCategoryLabel,
  getLookItemIds,
  getSeasonLabel,
} from "./lookLabels";

describe("lookLabels", () => {
  it("translates the category code", () => {
    expect(getLookCategoryLabel("L1", "en")).toBe("Smart");
    expect(getLookCategoryLabel(null, "en")).toBeNull();
    expect(getLookCategoryLabel("unknown", "en")).toBeNull();
  });

  it("translates the season code", () => {
    expect(getSeasonLabel("S1", "fr")).toBe("Été");
    expect(getSeasonLabel(undefined, "en")).toBeNull();
  });

  it("returns the ids of the look items", () => {
    expect(getLookItemIds({ items: [1, 2] as never })).toEqual([1, 2]);
    expect(getLookItemIds({ items: [{ id: "3" }] as never })).toEqual([3]);
    expect(getLookItemIds({ items: undefined })).toEqual([]);
  });

  it("formats the creation date", () => {
    const timestamp = new Date(2024, 4, 12).getTime();
    expect(formatLookDate(timestamp, "en")).toBe("May 12, 2024");
    expect(formatLookDate(String(timestamp), "en")).toBe("May 12, 2024");
    expect(formatLookDate(null, "en")).toBeNull();
    expect(formatLookDate("not a date", "en")).toBeNull();
  });
});
