import { lookCategory } from "@lib/data/categories";
import { seasons } from "@lib/data/seasons";
import {
  DataOption,
  Language,
  SelectOption,
} from "@pages/Items/ItemDetail/helpers/itemLabels";
import { Look } from "@type/lookTypes";

const findLabel = (
  data: DataOption[],
  code: string | null | undefined,
  language: Language,
): string | null => {
  if (!code) return null;
  const entry = data.find((option) => option.code === code);
  return entry ? (entry[language] ?? entry.en).trim() : null;
};

const toSelectOptions = (
  data: DataOption[],
  language: Language,
): SelectOption[] =>
  data.map((option) => ({
    value: option.code,
    label: (option[language] ?? option.en).trim(),
  }));

export const getLookCategoryLabel = (
  code: string | null | undefined,
  language: Language,
): string | null => findLabel(lookCategory, code, language);

export const getSeasonLabel = (
  code: string | null | undefined,
  language: Language,
): string | null => findLabel(seasons, code, language);

export const lookCategoryOptions = (language: Language) =>
  toSelectOptions(lookCategory, language);
export const seasonOptions = (language: Language) =>
  toSelectOptions(seasons, language);

/** Ids of the wardrobe items of a look (the API returns plain ids) */
export const getLookItemIds = (look: Pick<Look, "items">): number[] =>
  (look.items ?? [])
    .map((item) =>
      typeof item === "object" && item !== null
        ? Number(item.id)
        : Number(item),
    )
    .filter((id) => !Number.isNaN(id));

/** Formats the creation date of a look (a timestamp in ms) */
export const formatLookDate = (
  createdAt: string | number | null | undefined,
  language: Language,
): string | null => {
  if (createdAt === null || createdAt === undefined || createdAt === "") {
    return null;
  }
  const date = new Date(
    typeof createdAt === "string" && /^\d+$/.test(createdAt)
      ? Number(createdAt)
      : createdAt,
  );
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(language, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};
