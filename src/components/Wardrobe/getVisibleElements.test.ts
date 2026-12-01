import {
  getVisibleElements,
  VisibleElementsOptions,
} from "./getVisibleElements";
import { Item } from "@type/itemTypes";

const makeItem = (overrides: Partial<Item>): Item => ({
  id: 1,
  title: "Item",
  brand: "Brand",
  category: "Category",
  colors: ["red"],
  pattern: "solid",
  size: "M",
  active: true,
  favorite: false,
  private: false,
  mediaId: "media",
  originalMediaId: null,
  likes: [],
  dislikes: [],
  createdAt: "2026-01-01T00:00:00.000Z",
  user: { id: 1, userName: "me" } as Item["user"],
  ...overrides,
});

const items: Item[] = [
  makeItem({ id: 1, title: "banana", createdAt: "2026-01-02T00:00:00.000Z" }),
  makeItem({
    id: 2,
    title: "Apple",
    private: true,
    createdAt: "2026-01-03T00:00:00.000Z",
  }),
  makeItem({
    id: 3,
    title: "cherry",
    active: false,
    createdAt: "2026-01-01T00:00:00.000Z",
  }),
];

const defaults: VisibleElementsOptions = {
  showPrivate: true,
  showOnlyPrivate: false,
  displayArchived: true,
  sortOrder: "newest",
};

const ids = (list: Item[]) => list.map((item) => item.id);

describe("getVisibleElements", () => {
  it("sorts newest first by default", () => {
    expect(ids(getVisibleElements(items, defaults))).toEqual([2, 1, 3]);
  });

  it("sorts oldest first", () => {
    expect(
      ids(getVisibleElements(items, { ...defaults, sortOrder: "oldest" })),
    ).toEqual([3, 1, 2]);
  });

  it("sorts by title, case insensitive", () => {
    expect(
      ids(getVisibleElements(items, { ...defaults, sortOrder: "titleAsc" })),
    ).toEqual([2, 1, 3]);
    expect(
      ids(getVisibleElements(items, { ...defaults, sortOrder: "titleDesc" })),
    ).toEqual([3, 1, 2]);
  });

  it("supports timestamp strings as createdAt", () => {
    const list = [
      makeItem({ id: 1, createdAt: "1700000000000" }),
      makeItem({ id: 2, createdAt: "1800000000000" }),
    ];
    expect(ids(getVisibleElements(list, defaults))).toEqual([2, 1]);
  });

  it("hides private items when showPrivate is false", () => {
    expect(
      ids(getVisibleElements(items, { ...defaults, showPrivate: false })),
    ).toEqual([1, 3]);
  });

  it("shows only private items when showOnlyPrivate is true", () => {
    expect(
      ids(getVisibleElements(items, { ...defaults, showOnlyPrivate: true })),
    ).toEqual([2]);
  });

  it("hides archived items unless displayArchived is set", () => {
    expect(
      ids(getVisibleElements(items, { ...defaults, displayArchived: false })),
    ).toEqual([2, 1]);
  });

  it("does not mutate the input array", () => {
    const copy = [...items];
    getVisibleElements(items, { ...defaults, sortOrder: "titleAsc" });
    expect(items).toEqual(copy);
  });
});
