import { Item } from "@type/itemTypes";

import { getDefaultLookTitle } from "./getDefaultLookTitle";

const item = (id: number, title: string, category: string) =>
  ({ id, title, category }) as unknown as Item;

const tee = item(1, "Striped tee", "I3");
const jeans = item(2, "Blue jeans", "I5");
const shoes = item(3, "Sneakers", "I1");
const dress = item(4, "Black dress", "I11");

describe("getDefaultLookTitle", () => {
  it("names the look after its main pieces", () => {
    expect(getDefaultLookTitle([tee, jeans, shoes], null, "?")).toBe(
      "Striped tee & Blue jeans",
    );
    expect(getDefaultLookTitle([dress, shoes], null, "?")).toBe("Black dress");
  });

  it("starts with the item the look is built around", () => {
    expect(getDefaultLookTitle([tee, jeans, shoes], 3, "?")).toBe(
      "Sneakers & Striped tee & Blue jeans",
    );
    expect(getDefaultLookTitle([tee, jeans, shoes], 2, "?")).toBe(
      "Blue jeans & Striped tee",
    );
  });

  it("falls back for untitled items, and stays short", () => {
    expect(
      getDefaultLookTitle([item(1, "", "I3"), jeans], null, "Untitled"),
    ).toBe("Untitled & Blue jeans");
    const long = item(5, "x".repeat(200), "I11");
    expect(getDefaultLookTitle([long], null, "?")).toHaveLength(120);
  });
});
