import { Item } from "@type/itemTypes";
import { Look } from "@type/lookTypes";

export type WardrobePage = "items" | "looks";

export type WardrobeElement = Item | Look;

export type WardrobeSortOrder = "newest" | "oldest" | "titleAsc" | "titleDesc";

export type WardrobeVisibility = "all" | "public" | "private";

/** Page-specific actions used by the shared card */
export interface WardrobeCardActions {
  updateFavorite: (id: number | string, value: boolean) => unknown;
  updatePrivate: (id: number | string, value: boolean) => unknown;
  /** restore = true to restore an archived element, false to archive it */
  archive: (id: number | string, restore: boolean) => Promise<unknown>;
  remove: (id: number | string) => Promise<unknown>;
  /** Called with +1 / -1 when an element is made private / public */
  onPrivateCountChange: (delta: number) => void;
  /** Called after archive, restore or delete so the list can reload */
  onChanged: () => void;
}
