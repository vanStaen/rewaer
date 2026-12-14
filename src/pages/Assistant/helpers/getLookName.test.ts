import { Item } from "@type/itemTypes";
import en from "@lib/languages/en/translation.json";
import de from "@lib/languages/de/translation.json";
import fr from "@lib/languages/fr/translation.json";

import { LookProposal } from "./generateLooks";
import {
  COLOR_WORD_CODES,
  NAME_TEMPLATES,
  getNameColor,
  getNameKeys,
  getNameMoods,
  nameProposals,
} from "./getLookName";

const item = (id: number, category: string, colors: string[] = []) =>
  ({ id, title: `Item ${id}`, category, colors }) as unknown as Item;

const proposal = (items: Item[], unusedCount = 0): LookProposal => ({
  key: items
    .map((i) => i.id)
    .sort()
    .join("-"),
  items,
  unusedCount,
  favoriteCount: 0,
});

const tee = item(1, "I3", ["C1"]);
const jeans = item(2, "I5", ["C5"]);
const shoes = item(3, "I1", ["C2"]);
const dress = item(4, "I11", ["C3"]);
const coat = item(5, "I6", ["C9"]);

describe("getNameMoods", () => {
  it("is casual by default, with no season", () => {
    expect(getNameMoods(proposal([tee, jeans, shoes]), "any")).toEqual([
      "casual",
    ]);
  });

  it("follows the season, a dress, a jacket and forgotten items", () => {
    expect(getNameMoods(proposal([tee, jeans, coat]), "S2")).toEqual([
      "winter",
      "layered",
    ]);
    expect(getNameMoods(proposal([dress, shoes], 2), "any")).toEqual([
      "evening",
      "rediscovered",
    ]);
  });
});

describe("getNameColor", () => {
  it("takes the first strong color of the main pieces", () => {
    expect(getNameColor([shoes, tee, jeans])).toBe("C5");
    expect(getNameColor([shoes, dress])).toBe("C3");
  });

  it("falls back on the most frequent neutral, or none", () => {
    expect(
      getNameColor([tee, item(6, "I5", ["C2"]), item(7, "I1", ["C2"])]),
    ).toBe("C2");
    expect(getNameColor([item(8, "I3"), item(9, "I5")])).toBeNull();
  });
});

describe("getNameKeys", () => {
  it("only uses names with a color word when there is a color", () => {
    expect(getNameKeys(["rediscovered"], false)).toEqual([
      "assistant.names.rediscovered.plain.0",
      "assistant.names.rediscovered.plain.1",
    ]);
    expect(getNameKeys(["rediscovered"], true)).toContain(
      "assistant.names.rediscovered.withColor.0",
    );
  });
});

describe("nameProposals", () => {
  const t = (key: string, params?: Record<string, string>) =>
    params ? `${key}|${params.color}` : key;

  it("gives each proposal of a batch its own name", () => {
    const looks = [
      proposal([tee, jeans, shoes]),
      proposal([tee, item(10, "I5", ["C5"]), shoes]),
      proposal([item(11, "I3", ["C5"]), jeans]),
    ];
    const names = nameProposals(looks, "any", t);
    expect(new Set(names.values()).size).toBe(3);
    names.forEach((name) =>
      expect(name).toMatch(/^assistant\.names\.casual\.\w+\.\d\|?/),
    );
    expect(names.get(looks[0].key)).toContain("|assistant.colorWords.C5");
  });

  it("gives a look the same name every time", () => {
    const look = proposal([dress, shoes]);
    expect(nameProposals([look], "S1", t)).toEqual(
      nameProposals([look], "S1", t),
    );
  });
});

describe("look name translations", () => {
  it.each([
    ["en", en],
    ["de", de],
    ["fr", fr],
  ])("has every name and color word in %s", (_, translation) => {
    const assistant = translation.assistant as unknown as {
      names: Record<string, Record<string, string[]>>;
      colorWords: Record<string, string>;
    };
    Object.entries(NAME_TEMPLATES).forEach(([mood, counts]) => {
      expect(assistant.names[mood].withColor).toHaveLength(counts.withColor);
      expect(assistant.names[mood].plain).toHaveLength(counts.plain);
      assistant.names[mood].withColor.forEach((name) =>
        expect(name).toContain("{{color}}"),
      );
      assistant.names[mood].plain.forEach((name) =>
        expect(name).not.toContain("{{color}}"),
      );
    });
    COLOR_WORD_CODES.forEach((code) =>
      expect(assistant.colorWords[code]).toBeTruthy(),
    );
  });
});
