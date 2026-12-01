import { Look } from "@type/lookTypes";
import type { LooksSortOrder } from "../looksStore";

export interface VisibleLooksOptions {
  showPrivate: boolean;
  showOnlyPrivate: boolean;
  displayArchived: boolean;
  sortOrder: LooksSortOrder;
}

const toTime = (createdAt: string | Date): number => {
  const date = createdAt instanceof Date ? createdAt : new Date(createdAt);
  const asTime = date.getTime();
  return !Number.isNaN(asTime) ? asTime : 0;
};

const compareTitles = (a: Look, b: Look): number =>
  (a.title ?? "").localeCompare(b.title ?? "", undefined, {
    sensitivity: "base",
  });

export const getVisibleLooks = (
  looks: Look[],
  options: VisibleLooksOptions,
): Look[] => {
  const { showPrivate, showOnlyPrivate, displayArchived, sortOrder } = options;

  const filtered = looks.filter((look) => {
    if (!look) return false;
    if (showOnlyPrivate && !look.private) return false;
    if (look.private && !showPrivate && !showOnlyPrivate) return false;
    if (!look.active && !displayArchived) return false;
    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (sortOrder) {
      case "oldest":
        return toTime(a.createdAt) - toTime(b.createdAt);
      case "titleAsc":
        return compareTitles(a, b);
      case "titleDesc":
        return compareTitles(b, a);
      case "newest":
      default:
        return toTime(b.createdAt) - toTime(a.createdAt);
    }
  });
};
