import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import {
  getLookCategoryLabel,
  getSeasonLabel,
} from "@pages/Looks/LookDetail/helpers/lookLabels";
import { INSPI_PATH } from "@helpers/routes";
import { Inspi } from "@type/inspiTypes";

export type InspiTagType = "category" | "season";

export interface InspiTag {
  type: InspiTagType;
  code: string;
  /** Hashtag to show, e.g. "#BetweenSeasons" */
  label: string;
  /** Inspi page filtered on this tag */
  to: string;
}

/** "Between seasons" -> "#BetweenSeasons", "All-year" -> "#AllYear" */
export const toHashtag = (label: string): string =>
  `#${label
    .split(/[\s-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join("")}`;

/** Path of the Inspi page filtered on a tag */
export const getInspiTagPath = (type: InspiTagType, code: string): string =>
  `${INSPI_PATH}?${new URLSearchParams({ [type]: code }).toString()}`;

/** Tags of an inspiration (same as looks: category and season) */
export const getInspiTags = (
  inspi: Pick<Inspi, "category" | "season">,
  language: Language,
): InspiTag[] => {
  const tags: InspiTag[] = [];
  const add = (
    type: InspiTagType,
    code: string | null,
    label: string | null,
  ) => {
    if (code && label) {
      tags.push({
        type,
        code,
        label: toHashtag(label),
        to: getInspiTagPath(type, code),
      });
    }
  };
  add(
    "category",
    inspi.category,
    getLookCategoryLabel(inspi.category, language),
  );
  add("season", inspi.season, getSeasonLabel(inspi.season, language));
  return tags;
};
