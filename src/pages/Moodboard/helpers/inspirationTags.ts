import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import {
  getLookCategoryLabel,
  getSeasonLabel,
} from "@pages/Looks/LookDetail/helpers/lookLabels";
import { MOODBOARD_PATH } from "@helpers/routes";
import { Inspiration } from "@type/inspirationTypes";

export type InspirationTagType = "category" | "season";

export interface InspirationTag {
  type: InspirationTagType;
  code: string;
  /** Hashtag to show, e.g. "#BetweenSeasons" */
  label: string;
  /** Moodboard page filtered on this tag */
  to: string;
}

/** "Between seasons" -> "#BetweenSeasons", "All-year" -> "#AllYear" */
export const toHashtag = (label: string): string =>
  `#${label
    .split(/[\s-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join("")}`;

/** Path of the Moodboard page filtered on a tag */
export const getInspirationTagPath = (
  type: InspirationTagType,
  code: string,
): string =>
  `${MOODBOARD_PATH}?${new URLSearchParams({ [type]: code }).toString()}`;

/** Tags of an inspiration (same as looks: category and season) */
export const getInspirationTags = (
  inspiration: Pick<Inspiration, "category" | "season">,
  language: Language,
): InspirationTag[] => {
  const tags: InspirationTag[] = [];
  const add = (
    type: InspirationTagType,
    code: string | null,
    label: string | null,
  ) => {
    if (code && label) {
      tags.push({
        type,
        code,
        label: toHashtag(label),
        to: getInspirationTagPath(type, code),
      });
    }
  };
  add(
    "category",
    inspiration.category,
    getLookCategoryLabel(inspiration.category, language),
  );
  add(
    "season",
    inspiration.season,
    getSeasonLabel(inspiration.season, language),
  );
  return tags;
};
