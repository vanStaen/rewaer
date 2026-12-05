import { Look } from "@type/lookTypes";
import { getLookMissingInfo, getLooksMissingInfo } from "./getLookMissingInfo";

const look = (overrides: Partial<Look>): Look =>
  ({
    id: 1,
    title: "Look",
    category: "L1",
    season: "S1",
    active: true,
    user: { id: 1 },
    ...overrides,
  }) as Look;

describe("getLookMissingInfo", () => {
  it("returns nothing for a complete look", () => {
    expect(getLookMissingInfo(look({}))).toEqual([]);
  });

  it("returns the blank fields in display order", () => {
    expect(getLookMissingInfo(look({ season: " ", category: null }))).toEqual([
      "category",
      "season",
    ]);
    expect(getLookMissingInfo(look({ season: undefined }))).toEqual(["season"]);
  });
});

describe("getLooksMissingInfo", () => {
  const looks = [
    look({ id: 1 }),
    look({ id: 2, category: null }),
    look({ id: 3, season: "", user: { id: 2 } as Look["user"] }),
    look({ id: 4, season: "", active: false }),
  ];

  it("keeps the incomplete looks of the user", () => {
    const ids = (displayArchived: boolean) =>
      getLooksMissingInfo(looks, { userId: 1, displayArchived }).map(
        (l) => l.id,
      );
    expect(ids(false)).toEqual([2]);
    expect(ids(true)).toEqual([2, 4]);
  });
});
