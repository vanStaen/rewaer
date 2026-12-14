import { Item } from "@type/itemTypes";
import { Look } from "@type/lookTypes";

import {
  AssistantOptions,
  countItemUsage,
  generateLookProposals,
  getItemSlot,
  getLookItemIds,
  getUsableItems,
  harmonyScore,
  isTooSimilar,
  seededRandom,
} from "./generateLooks";

const item = (id: number, category: string | null, extra = {}): Item =>
  ({
    id,
    title: `Item ${id}`,
    brand: null,
    category,
    colors: [],
    pattern: null,
    active: true,
    favorite: false,
    private: false,
    mediaId: `1/${id}`,
    originalMediaId: null,
    likes: [],
    dislikes: [],
    createdAt: "",
    user: { id: 1 },
    size: null,
    status: "S0",
    ...extra,
  }) as unknown as Item;

const look = (id: number, items: number[], extra = {}): Look =>
  ({
    id,
    title: `Look ${id}`,
    active: true,
    items,
    ...extra,
  }) as unknown as Look;

const OPTIONS: AssistantOptions = {
  focus: "balanced",
  season: "any",
  colorMood: "any",
  anchorItemId: null,
  count: 3,
};

// 2 tops, 2 bottoms, 1 pair of shoes, 1 dress, 1 jacket
const WARDROBE = [
  item(1, "I3"),
  item(2, "I2"),
  item(3, "I5"),
  item(4, "I10"),
  item(5, "I1"),
  item(6, "I11"),
  item(7, "I6"),
];

const slotsOf = (items: Item[]) => items.map(getItemSlot);

describe("generateLooks helpers", () => {
  it("maps item categories to outfit slots", () => {
    expect(getItemSlot(item(1, "I3"))).toBe("top");
    expect(getItemSlot(item(1, "I5"))).toBe("bottom");
    expect(getItemSlot(item(1, "I13"))).toBe("outer");
    expect(getItemSlot(item(1, "I12"))).toBeNull();
    expect(getItemSlot(item(1, null))).toBeNull();
  });

  it("only uses available items in the wardrobe, with a category", () => {
    const usable = getUsableItems([
      item(1, "I3"),
      item(2, "I3", { active: false }),
      item(3, "I3", { status: "S2" }),
      item(4, null),
    ]);
    expect(usable.map((i) => i.id)).toEqual([1]);
  });

  it("reads the item ids of a look, as ids or items", () => {
    expect(getLookItemIds(look(1, [3, 4]))).toEqual([3, 4]);
    expect(getLookItemIds({ items: [{ id: "5" }] } as unknown as Look)).toEqual(
      [5],
    );
  });

  it("counts in how many active looks each item is", () => {
    const usage = countItemUsage([
      look(1, [1, 3]),
      look(2, [1, 4]),
      look(3, [1], { active: false }),
    ]);
    expect(usage.get(1)).toBe(2);
    expect(usage.get(3)).toBe(1);
    expect(usage.get(2)).toBeUndefined();
  });

  it("penalises clashing colors and patterns", () => {
    const calm = [
      item(1, "I3", { colors: ["C1"] }),
      item(2, "I5", { colors: ["C5"] }),
    ];
    const loud = [
      item(1, "I3", { colors: ["C3", "C6"], pattern: "P2" }),
      item(2, "I5", { colors: ["C4"], pattern: "P5" }),
    ];
    expect(harmonyScore(calm)).toBe(0);
    expect(harmonyScore(loud)).toBeLessThan(0);
  });
});

describe("isTooSimilar", () => {
  it("flags looks sharing most of their items", () => {
    const [a, b, c, d, e] = [1, 2, 3, 4, 5].map((id) => item(id, "I3"));
    // 3 in common out of 5 different items: different enough
    expect(isTooSimilar([a, b, c, d], [a, b, c, e])).toBe(false);
    // 4 in common out of 5
    expect(isTooSimilar([a, b, c, d], [a, b, c, d, e])).toBe(true);
  });
});

describe("generateLookProposals", () => {
  it("keeps the looks of a batch different from each other", () => {
    const wardrobe = [
      ...WARDROBE,
      item(8, "I3"),
      item(9, "I5"),
      item(10, "I1"),
      item(11, "I6"),
    ];
    for (let seed = 1; seed <= 10; seed += 1) {
      const proposals = generateLookProposals(
        wardrobe,
        [],
        { ...OPTIONS, count: 5 },
        seededRandom(seed),
      );
      proposals.forEach((proposal, i) =>
        proposals
          .slice(i + 1)
          .forEach((other) =>
            expect(isTooSimilar(proposal.items, other.items)).toBe(false),
          ),
      );
    }
  });

  it("proposes complete, distinct looks", () => {
    const proposals = generateLookProposals(
      WARDROBE,
      [],
      { ...OPTIONS, count: 4 },
      seededRandom(1),
    );
    expect(proposals).toHaveLength(4);
    expect(new Set(proposals.map((p) => p.key)).size).toBe(4);
    proposals.forEach((proposal) => {
      const slots = slotsOf(proposal.items);
      expect(
        slots.includes("dress") ||
          (slots.includes("top") && slots.includes("bottom")),
      ).toBe(true);
      expect(slots).toContain("shoes");
    });
  });

  it("is repeatable with the same seed", () => {
    const first = generateLookProposals(WARDROBE, [], OPTIONS, seededRandom(7));
    const second = generateLookProposals(
      WARDROBE,
      [],
      OPTIONS,
      seededRandom(7),
    );
    expect(first.map((p) => p.key)).toEqual(second.map((p) => p.key));
  });

  it("returns nothing when no outfit can be put together", () => {
    expect(
      generateLookProposals(
        [item(1, "I3"), item(5, "I1")],
        [],
        OPTIONS,
        seededRandom(1),
      ),
    ).toEqual([]);
  });

  it("never proposes a look the user already has", () => {
    const wardrobe = [item(1, "I3"), item(3, "I5")];
    expect(
      generateLookProposals(
        wardrobe,
        [look(1, [3, 1])],
        OPTIONS,
        seededRandom(1),
      ),
    ).toEqual([]);
  });

  it("builds every look around the chosen item", () => {
    const proposals = generateLookProposals(
      WARDROBE,
      [],
      { ...OPTIONS, anchorItemId: 7, count: 3 },
      seededRandom(3),
    );
    expect(proposals.length).toBeGreaterThan(0);
    proposals.forEach((proposal) =>
      expect(proposal.items.map((i) => i.id)).toContain(7),
    );
  });

  it("puts forward the items in few or no looks", () => {
    const tops = [item(1, "I3"), item(2, "I3")];
    const wardrobe = [...tops, item(3, "I5"), item(5, "I1")];
    // Top 1 is in many looks, top 2 in none
    const looks = [1, 2, 3, 4, 5].map((id) => look(id, [1]));
    let forgottenPicks = 0;
    for (let seed = 1; seed <= 30; seed += 1) {
      const [proposal] = generateLookProposals(
        wardrobe,
        looks,
        { ...OPTIONS, focus: "forgotten", count: 1 },
        seededRandom(seed),
      );
      if (proposal.items.some((i) => i.id === 2)) forgottenPicks += 1;
    }
    expect(forgottenPicks).toBeGreaterThan(25);
  });

  it("counts the unused and favorite items of a proposal", () => {
    const wardrobe = [
      item(1, "I3", { favorite: true }),
      item(3, "I5"),
      item(5, "I1"),
    ];
    const [proposal] = generateLookProposals(
      wardrobe,
      [look(1, [3])],
      { ...OPTIONS, count: 1 },
      seededRandom(1),
    );
    expect(proposal.unusedCount).toBe(2);
    expect(proposal.favoriteCount).toBe(1);
  });

  it("keeps only neutral items for a neutral mood", () => {
    const wardrobe = [
      item(1, "I3", { colors: ["C3"] }),
      item(2, "I3", { colors: ["C1"] }),
      item(3, "I5", { colors: ["C2"] }),
    ];
    const proposals = generateLookProposals(
      wardrobe,
      [],
      { ...OPTIONS, colorMood: "neutral" },
      seededRandom(2),
    );
    expect(proposals).toHaveLength(1);
    expect(proposals[0].items.map((i) => i.id).sort()).toEqual([2, 3]);
  });

  it("adds no pullover in summer", () => {
    const wardrobe = [...WARDROBE, item(8, "I4")];
    for (let seed = 1; seed <= 10; seed += 1) {
      generateLookProposals(
        wardrobe,
        [],
        { ...OPTIONS, season: "S1" },
        seededRandom(seed),
      ).forEach((proposal) =>
        expect(slotsOf(proposal.items)).not.toContain("layer"),
      );
    }
  });
});
