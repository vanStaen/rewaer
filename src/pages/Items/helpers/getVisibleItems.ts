import { Item } from "@type/itemTypes";
import type { ItemsSortOrder } from "../itemsStore";

export interface VisibleItemsOptions {
  showPrivate: boolean;
  showOnlyPrivate: boolean;
  displayArchived: boolean;
  sortOrder: ItemsSortOrder;
}

// createdAt can come back either as an ISO string or as a stringified timestamp
const toTime = (createdAt: string): number => {
  const asDate = new Date(createdAt).getTime();
  if (!Number.isNaN(asDate)) {
    return asDate;
  }
  const asNumber = Number(createdAt);
  return Number.isNaN(asNumber) ? 0 : asNumber;
};

const compareTitles = (a: Item, b: Item): number =>
  (a.title ?? "").localeCompare(b.title ?? "", undefined, {
    sensitivity: "base",
  });

export const getVisibleItems = (
  items: Item[],
  options: VisibleItemsOptions,
): Item[] => {
  const { showPrivate, showOnlyPrivate, displayArchived, sortOrder } = options;

  const filtered = items.filter((item) => {
    if (!item) return false;
    if (showOnlyPrivate && !item.private) return false;
    if (item.private && !showPrivate && !showOnlyPrivate) return false;
    if (!item.active && !displayArchived) return false;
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
