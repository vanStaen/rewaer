import { Item } from "@type/itemTypes";
import {
  getItemsMissingInfo,
  getMissingInfo,
  hasMissingInfo,
  toExtraFields,
} from "./getMissingInfo";

const completeItem = {
  id: 1,
  category: "W1",
  brand: "Acme",
  size: "M",
  colors: ["C1"],
  pattern: "P1",
  active: true,
  user: { id: 7 },
} as unknown as Item;

describe("getMissingInfo", () => {
  it("returns nothing for a complete item", () => {
    expect(getMissingInfo(completeItem)).toEqual([]);
    expect(hasMissingInfo(completeItem)).toBe(false);
  });

  it("treats null, undefined, blank strings and empty colors as missing", () => {
    expect(
      getMissingInfo({
        category: null,
        brand: "  ",
        size: undefined,
        colors: [],
        pattern: "",
      }),
    ).toEqual(["category", "brand", "size", "colors", "pattern"]);
  });

  it("treats null colors as missing", () => {
    expect(
      getMissingInfo({ ...completeItem, colors: null as unknown as string[] }),
    ).toEqual(["colors"]);
  });
});

describe("extra fields", () => {
  it("only checks the extra fields that are asked for", () => {
    const item = { ...completeItem, link: null, notes: "" };
    expect(getMissingInfo(item)).toEqual([]);
    expect(getMissingInfo(item, ["notes", "link"])).toEqual(["link", "notes"]);
  });

  it("keeps the valid extra fields of a saved setting, in display order", () => {
    expect(toExtraFields(["notes", "bogus", "material"])).toEqual([
      "material",
      "notes",
    ]);
    expect(toExtraFields(undefined)).toEqual([]);
    expect(toExtraFields("link")).toEqual([]);
  });
});

describe("getItemsMissingInfo", () => {
  const items = [
    completeItem,
    { ...completeItem, id: 2, brand: null },
    { ...completeItem, id: 3, size: null, active: false },
    { ...completeItem, id: 4, pattern: null, user: { id: 99 } },
  ] as Item[];

  it("keeps the active items of the user missing information", () => {
    expect(
      getItemsMissingInfo(items, { userId: 7, displayArchived: false }).map(
        (item) => item.id,
      ),
    ).toEqual([2]);
  });

  it("includes archived items when they are displayed", () => {
    expect(
      getItemsMissingInfo(items, { userId: "7", displayArchived: true }).map(
        (item) => item.id,
      ),
    ).toEqual([2, 3]);
  });
});
