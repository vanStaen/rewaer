import { Item } from "@type/itemTypes";

import { AssistantSeason, LookProposal, getItemSlot } from "./generateLooks";

/**
 * The moods a look name is chosen from, and how many names each has, with
 * a color word ("Midnight Stroll") and without ("Easy Sunday"). The names
 * are in the translations: assistant.names.<mood>.withColor.<n> / .plain.<n>
 */
export const NAME_TEMPLATES = {
  casual: { withColor: 4, plain: 4 },
  evening: { withColor: 3, plain: 3 },
  layered: { withColor: 3, plain: 3 },
  summer: { withColor: 3, plain: 3 },
  winter: { withColor: 3, plain: 3 },
  between: { withColor: 3, plain: 3 },
  rediscovered: { withColor: 1, plain: 2 },
} as const;

export type NameMood = keyof typeof NAME_TEMPLATES;

/** Colors that a color word names (assistant.colorWords.<code>) */
export const COLOR_WORD_CODES = [
  "C1",
  "C2",
  "C3",
  "C4",
  "C5",
  "C6",
  "C7",
  "C8",
  "C9",
  "C10",
  "C11",
  "C12",
];
const NEUTRAL_COLORS = new Set(["C1", "C2", "C9", "C10"]);

const SEASON_MOODS: Partial<Record<AssistantSeason, NameMood>> = {
  S1: "summer",
  S2: "winter",
  S3: "between",
};

/** The moods of a look: its season, a dress, a jacket, forgotten items */
export const getNameMoods = (
  proposal: LookProposal,
  season: AssistantSeason,
): NameMood[] => {
  const slots = new Set(proposal.items.map(getItemSlot));
  const moods: NameMood[] = [];
  const seasonMood = SEASON_MOODS[season];
  if (seasonMood) moods.push(seasonMood);
  if (slots.has("dress")) moods.push("evening");
  if (slots.has("outer")) moods.push("layered");
  if (proposal.unusedCount === proposal.items.length) {
    moods.push("rediscovered");
  }
  if (!seasonMood && !slots.has("dress")) moods.push("casual");
  return moods;
};

/**
 * The color that gives the look its name: the first strong color of its
 * main pieces (or of the other items), else its most frequent neutral
 */
export const getNameColor = (items: Item[]): string | null => {
  const isMain = (item: Item) =>
    ["dress", "top", "bottom"].includes(getItemSlot(item) ?? "");
  const ordered = [...items.filter(isMain), ...items.filter((i) => !isMain(i))];
  const colors = ordered
    .flatMap((item) => item.colors ?? [])
    .filter((code) => COLOR_WORD_CODES.includes(code));
  const strong = colors.find((code) => !NEUTRAL_COLORS.has(code));
  if (strong) return strong;
  const counts = new Map<string, number>();
  colors.forEach((code) => counts.set(code, (counts.get(code) ?? 0) + 1));
  let best: string | null = null;
  counts.forEach((count, code) => {
    if (best === null || count > (counts.get(best) ?? 0)) best = code;
  });
  return best;
};

/** The translation keys of the names that suit the look */
export const getNameKeys = (moods: NameMood[], hasColor: boolean): string[] =>
  moods.flatMap((mood) => {
    const { withColor, plain } = NAME_TEMPLATES[mood];
    const keys = (kind: string, count: number) =>
      Array.from(
        { length: count },
        (_, n) => `assistant.names.${mood}.${kind}.${n}`,
      );
    return [
      ...(hasColor ? keys("withColor", withColor) : []),
      ...keys("plain", plain),
    ];
  });

/** A stable number for a string, to pick the same name for the same look */
const hash = (value: string) =>
  [...value].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7);

export type Translate = (
  key: string,
  params?: Record<string, string>,
) => string;

/**
 * Names the proposals of a batch: each gets a name suiting its colors and
 * moods, the same as long as the batch is on screen, and no two the same
 * (as far as there are names enough).
 */
export const nameProposals = (
  proposals: LookProposal[],
  season: AssistantSeason,
  t: Translate,
): Map<string, string> => {
  const names = new Map<string, string>();
  const used = new Set<string>();
  proposals.forEach((proposal) => {
    const color = getNameColor(proposal.items);
    const keys = getNameKeys(getNameMoods(proposal, season), color !== null);
    const params = color
      ? { color: t(`assistant.colorWords.${color}`) }
      : undefined;
    const start = hash(proposal.key) % keys.length;
    const candidates = keys.map((_, n) =>
      t(keys[(start + n) % keys.length], params),
    );
    const name = candidates.find((value) => !used.has(value)) ?? candidates[0];
    used.add(name);
    names.set(proposal.key, name);
  });
  return names;
};
