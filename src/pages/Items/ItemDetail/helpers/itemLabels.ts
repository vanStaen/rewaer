import {
  itemCategoryMen,
  itemCategoryNB,
  itemCategoryWomen,
} from "@lib/data/categories";
import { colors } from "@lib/data/colors";
import { pattern } from "@lib/data/pattern";
import { itemStatus } from "@lib/data/itemStatus";

export type Language = "en" | "de" | "fr";

export interface DataOption {
  code: string;
  en: string;
  de: string;
  fr: string;
}

export interface SelectOption {
  value: string;
  label: string;
}

export const DEFAULT_STATUS = "S0";

/** Categories depend on the gender set in the user profile */
export const getCategoryData = (gender?: number | null): DataOption[] => {
  if (gender === 1) return itemCategoryMen;
  if (gender === 2) return itemCategoryWomen;
  return itemCategoryNB;
};

const findLabel = (
  data: DataOption[],
  code: string | null | undefined,
  language: Language,
): string | null => {
  if (!code) return null;
  const entry = data.find((option) => option.code === code);
  return entry ? (entry[language] ?? entry.en) : null;
};

export const toSelectOptions = (
  data: DataOption[],
  language: Language,
): SelectOption[] =>
  data.map((option) => ({
    value: option.code,
    label: option[language] ?? option.en,
  }));

export const getCategoryLabel = (
  code: string | null | undefined,
  gender: number | null | undefined,
  language: Language,
): string | null =>
  // An item may have been tagged with a category of another gender list
  findLabel(getCategoryData(gender), code, language) ??
  findLabel(
    [...itemCategoryMen, ...itemCategoryWomen, ...itemCategoryNB],
    code,
    language,
  );

export const getColorsLabel = (
  codes: string[] | null | undefined,
  language: Language,
): string | null => {
  const labels = (codes ?? [])
    .map((code) => findLabel(colors, code, language))
    .filter(Boolean);
  return labels.length ? labels.join(", ") : null;
};

export const getPatternLabel = (
  code: string | null | undefined,
  language: Language,
): string | null => findLabel(pattern, code, language);

export const itemStatusCodes: string[] = itemStatus.map(
  (status: DataOption) => status.code,
);

export const colorOptions = (language: Language) =>
  toSelectOptions(colors, language);
export const patternOptions = (language: Language) =>
  toSelectOptions(pattern, language);
