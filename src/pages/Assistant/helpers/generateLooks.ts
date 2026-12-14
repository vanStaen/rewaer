import { Item } from "@type/itemTypes";
import { Look } from "@type/lookTypes";

/** Which items the assistant puts forward */
export type AssistantFocus = "forgotten" | "favorites" | "balanced";
/** Season codes of the looks (see lib/data/seasons), or any season */
export type AssistantSeason = "any" | "S1" | "S2" | "S3";
export type AssistantColorMood = "any" | "neutral" | "colorful";

export interface AssistantOptions {
  focus: AssistantFocus;
  season: AssistantSeason;
  colorMood: AssistantColorMood;
  /** An item every look must be built around, if any */
  anchorItemId: number | null;
  /** How many looks to propose */
  count: number;
}

/** The part of an outfit an item category fills */
export type Slot =
  | "top"
  | "layer"
  | "bottom"
  | "dress"
  | "outer"
  | "shoes"
  | "accessory";

export interface LookProposal {
  /** Stable key of the proposal: its sorted item ids */
  key: string;
  items: Item[];
  /** Items of the proposal that are in no look yet */
  unusedCount: number;
  /** Items of the proposal that are favorites */
  favoriteCount: number;
}

/** Item category codes (see lib/data/categories) and the slot they fill */
const CATEGORY_SLOTS: Record<string, Slot> = {
  I1: "shoes",
  I2: "top",
  I3: "top",
  I9: "top",
  I4: "layer",
  I5: "bottom",
  I10: "bottom",
  I11: "dress",
  I6: "outer",
  I13: "outer",
  I7: "accessory",
};

/** Colors that go with anything: white, black, brown, grey */
const NEUTRAL_COLORS = new Set(["C1", "C2", "C9", "C10"]);
const MULTICOLOR = "C12";
const PLAIN_PATTERN = "P1";

/** Chance to add a pullover / a jacket to a look, per season */
const LAYER_CHANCE: Record<AssistantSeason, { layer: number; outer: number }> =
  {
    any: { layer: 0.3, outer: 0.35 },
    S1: { layer: 0, outer: 0.1 },
    S2: { layer: 0.75, outer: 0.85 },
    S3: { layer: 0.4, outer: 0.6 },
  };
const ACCESSORY_CHANCE = 0.4;

/** Random looks drawn for each proposal: the best of them is kept */
const CANDIDATES_PER_PROPOSAL = 40;
/** Weight of an item for each other proposal of the batch it is in already */
const REUSE_PENALTY = 0.15;
/**
 * Above this share of items in common (over all the items of both), a look is
 * too close to another proposal of the batch
 */
const MAX_SIMILARITY = 0.6;

export type Random = () => number;

/** A small seeded random generator (mulberry32), for repeatable batches */
export const seededRandom = (seed: number): Random => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const getItemSlot = (item: Item): Slot | null =>
  (item.category && CATEGORY_SLOTS[item.category]) || null;

/** The ids of the items of a look (the API sends ids, older code items) */
export const getLookItemIds = (look: Look): number[] =>
  ((look.items ?? []) as unknown[])
    .map((entry) =>
      Number(
        typeof entry === "object" && entry !== null
          ? (entry as { id: unknown }).id
          : entry,
      ),
    )
    .filter((id) => Number.isInteger(id) && id > 0);

/** In how many (active) looks each item is used */
export const countItemUsage = (looks: Look[]): Map<number, number> => {
  const usage = new Map<number, number>();
  looks
    .filter((look) => look.active !== false)
    .forEach((look) =>
      new Set(getLookItemIds(look)).forEach((id) =>
        usage.set(id, (usage.get(id) ?? 0) + 1),
      ),
    );
  return usage;
};

/** Items the assistant may use: in the wardrobe, available, with a slot */
export const getUsableItems = (items: Item[]): Item[] =>
  items.filter(
    (item) =>
      item.active &&
      (!item.status || item.status === "S0") &&
      getItemSlot(item) !== null,
  );

const isNeutral = (item: Item) =>
  (item.colors ?? []).length > 0 &&
  (item.colors ?? []).every((color) => NEUTRAL_COLORS.has(color));

const isPatterned = (item: Item) =>
  Boolean(item.pattern) && item.pattern !== PLAIN_PATTERN;

/** Does the item fit the color mood asked for? Untagged items always do. */
const fitsColorMood = (item: Item, mood: AssistantColorMood) => {
  if (mood === "any" || (item.colors ?? []).length === 0) return true;
  return mood === "neutral" ? isNeutral(item) : !isNeutral(item);
};

/** How much the assistant wants to use an item, for the focus asked for */
const focusWeight = (
  item: Item,
  usage: Map<number, number>,
  focus: AssistantFocus,
) => {
  const used = usage.get(Number(item.id)) ?? 0;
  switch (focus) {
    case "forgotten":
      return 1 / (1 + used) ** 2;
    case "favorites":
      return item.favorite ? 4 : 1;
    default:
      return 1;
  }
};

/**
 * How well the items go together: neutrals go with anything, more than two
 * other colors or more than one pattern clash.
 */
export const harmonyScore = (items: Item[]): number => {
  const colors = new Set<string>();
  let patterns = 0;
  items.forEach((item) => {
    (item.colors ?? []).forEach((color) => {
      if (color === MULTICOLOR) {
        colors.add(`${MULTICOLOR}-${item.id}`);
        colors.add(`${MULTICOLOR}-${item.id}-bis`);
      } else if (!NEUTRAL_COLORS.has(color)) {
        colors.add(color);
      }
    });
    if (isPatterned(item)) patterns += 1;
  });
  const clashes =
    Math.max(0, colors.size - 2) * 1.5 + Math.max(0, patterns - 1) * 2;
  return clashes === 0 ? 0 : -clashes;
};

/** Picks one item, with a chance proportional to its weight */
const pickWeighted = (
  items: Item[],
  weight: (item: Item) => number,
  random: Random,
): Item | null => {
  const weights = items.map(weight);
  const total = weights.reduce((sum, value) => sum + value, 0);
  if (total <= 0) return null;
  let target = random() * total;
  for (let i = 0; i < items.length; i += 1) {
    target -= weights[i];
    if (target < 0) return items[i];
  }
  return items[items.length - 1];
};

/** Do two looks have most of their items in common? */
export const isTooSimilar = (a: Item[], b: Item[]): boolean => {
  const ids = new Set(a.map((item) => Number(item.id)));
  const shared = b.filter((item) => ids.has(Number(item.id))).length;
  const union = ids.size + b.length - shared;
  return union > 0 && shared / union > MAX_SIMILARITY;
};

const proposalKey = (items: Item[]) =>
  items
    .map((item) => Number(item.id))
    .sort((a, b) => a - b)
    .join("-");

const toProposal = (
  items: Item[],
  usage: Map<number, number>,
): LookProposal => ({
  key: proposalKey(items),
  items,
  unusedCount: items.filter((item) => !usage.get(Number(item.id))).length,
  favoriteCount: items.filter((item) => item.favorite).length,
});

/**
 * Proposes looks made of the user's items: a top and a bottom, or a dress,
 * with shoes, and depending on the season a pullover and a jacket, sometimes
 * an accessory. Items are drawn by the focus asked for (e.g. those in few or
 * no looks), the colors of the look should go together, and a proposal is
 * never a look the user already has.
 */
export const generateLookProposals = (
  allItems: Item[],
  looks: Look[],
  options: AssistantOptions,
  random: Random = Math.random,
): LookProposal[] => {
  const usage = countItemUsage(looks);
  const anchor =
    options.anchorItemId === null
      ? null
      : (getUsableItems(allItems).find(
          (item) => Number(item.id) === options.anchorItemId,
        ) ?? null);
  const items = getUsableItems(allItems).filter(
    (item) => item === anchor || fitsColorMood(item, options.colorMood),
  );
  const bySlot = new Map<Slot, Item[]>();
  items.forEach((item) => {
    const slot = getItemSlot(item) as Slot;
    bySlot.set(slot, [...(bySlot.get(slot) ?? []), item]);
  });
  const anchorSlot = anchor ? getItemSlot(anchor) : null;
  const hasSeparates =
    (bySlot.get("top")?.length ?? 0) > 0 &&
    (bySlot.get("bottom")?.length ?? 0) > 0;
  const hasDresses = (bySlot.get("dress")?.length ?? 0) > 0;
  if (!hasSeparates && !hasDresses) return [];

  const existing = new Set(
    looks.map((look) =>
      [...new Set(getLookItemIds(look))].sort((a, b) => a - b).join("-"),
    ),
  );
  const usedInBatch = new Map<number, number>();
  const weight = (item: Item) =>
    focusWeight(item, usage, options.focus) *
    REUSE_PENALTY ** (usedInBatch.get(Number(item.id)) ?? 0);
  const chances = LAYER_CHANCE[options.season];

  const draw = (): Item[] | null => {
    const look: Item[] = [];
    const fill = (slot: Slot, chance = 1) => {
      if (anchorSlot === slot) {
        look.push(anchor as Item);
        return;
      }
      const candidates = bySlot.get(slot) ?? [];
      if (candidates.length === 0 || random() >= chance) return;
      const item = pickWeighted(candidates, weight, random);
      if (item) look.push(item);
    };
    // A dress, or a top and a bottom: forced by the anchor if there is one
    const useDress =
      anchorSlot === "dress" ||
      (anchorSlot !== "top" &&
        anchorSlot !== "bottom" &&
        hasDresses &&
        (!hasSeparates || random() < 0.3));
    if (useDress) {
      fill("dress");
    } else {
      fill("top");
      fill("bottom");
    }
    fill("layer", useDress ? chances.layer / 2 : chances.layer);
    fill("outer", chances.outer);
    fill("shoes");
    fill("accessory", ACCESSORY_CHANCE);
    if (anchor && !look.includes(anchor)) return null;
    // A look must dress the whole body
    const slots = new Set(look.map(getItemSlot));
    if (!slots.has("dress") && !(slots.has("top") && slots.has("bottom"))) {
      return null;
    }
    return look;
  };

  const score = (look: Item[]) =>
    look.reduce((sum, item) => sum + Math.log(weight(item)), 0) / look.length +
    harmonyScore(look) +
    // A bit of randomness, so that the best look is not always the same
    random() * 0.5;

  const proposals: LookProposal[] = [];
  const keys = new Set<string>();
  for (let n = 0; n < options.count; n += 1) {
    let best: Item[] | null = null;
    let bestScore = -Infinity;
    for (let i = 0; i < CANDIDATES_PER_PROPOSAL; i += 1) {
      const look = draw();
      if (!look) continue;
      const key = proposalKey(look);
      if (keys.has(key) || existing.has(key)) continue;
      if (proposals.some((proposal) => isTooSimilar(proposal.items, look))) {
        continue;
      }
      const value = score(look);
      if (value > bestScore) {
        best = look;
        bestScore = value;
      }
    }
    if (!best) break;
    const proposal = toProposal(best, usage);
    keys.add(proposal.key);
    best.forEach((item) =>
      usedInBatch.set(
        Number(item.id),
        (usedInBatch.get(Number(item.id)) ?? 0) + 1,
      ),
    );
    proposals.push(proposal);
  }
  return proposals;
};
