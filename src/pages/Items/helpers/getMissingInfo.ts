import { Item } from "@type/itemTypes";

/** Core information every item should have */
export const CORE_FIELDS = [
  "category",
  "brand",
  "size",
  "colors",
  "pattern",
] as const;

export type CoreField = (typeof CORE_FIELDS)[number];

/** Translation key of the label of each core field */
export const CORE_FIELD_LABEL_KEYS: Record<CoreField, string> = {
  category: "itemDetail.category",
  brand: "itemDetail.brand",
  size: "itemDetail.size",
  colors: "itemDetail.color",
  pattern: "itemDetail.pattern",
};

const isBlank = (value: unknown): boolean =>
  value === null ||
  value === undefined ||
  (typeof value === "string" && value.trim() === "");

/** Returns the core fields the item is missing, in display order */
export const getMissingInfo = (
  item: Partial<Pick<Item, CoreField>>,
): CoreField[] =>
  CORE_FIELDS.filter((field) =>
    field === "colors"
      ? !Array.isArray(item.colors) || item.colors.length === 0
      : isBlank(item[field]),
  );

export const hasMissingInfo = (item: Partial<Pick<Item, CoreField>>): boolean =>
  getMissingInfo(item).length > 0;

interface ItemsMissingInfoOptions {
  /** Id of the logged-in user: items shared by friends are left out */
  userId: number | string | null | undefined;
  /** Whether archived items are included */
  displayArchived: boolean;
}

/** The items of the user that are missing at least one core field */
export const getItemsMissingInfo = (
  items: Item[],
  { userId, displayArchived }: ItemsMissingInfoOptions,
): Item[] =>
  items.filter(
    (item) =>
      !!item &&
      String(item.user?.id) === String(userId) &&
      (item.active || displayArchived) &&
      hasMissingInfo(item),
  );
