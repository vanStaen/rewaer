import { getLooksWithItem } from "./getLooksWithItem";
import { Look } from "@type/lookTypes";

const makeLook = (id: number, items: unknown[], createdAt: string) =>
  ({ id, title: `Look ${id}`, items, createdAt }) as unknown as Look;

describe("getLooksWithItem", () => {
  const looks = [
    makeLook(1, [3, 4], "1000"),
    makeLook(2, [5], "2000"),
    makeLook(3, [{ id: 3 }], "3000"),
    makeLook(4, [], "4000"),
  ];

  it("returns the looks including the item, newest first", () => {
    expect(getLooksWithItem(looks, 3).map((look) => look.id)).toEqual([3, 1]);
  });

  it("accepts the item id as a string", () => {
    expect(getLooksWithItem(looks, "5").map((look) => look.id)).toEqual([2]);
  });

  it("returns an empty list when no look includes the item", () => {
    expect(getLooksWithItem(looks, 99)).toEqual([]);
  });
});
