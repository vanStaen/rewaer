import { Item } from "@type/itemTypes";

/** Core information every item should have */
export const CORE_FIELDS = [
  "category",
  "brand",
  "size",
  "colors",
  "pattern",
] as const;

/** Optional information users can choose to maintain on the quick edit page */
export const EXTRA_FIELDS = ["material", "link", "location", "notes"] as const;

export type CoreField = (typeof CORE_FIELDS)[number];
export type ExtraField = (typeof EXTRA_FIELDS)[number];
export type InfoField = CoreField | ExtraField;

/** Translation key of the label of each field */
export const FIELD_LABEL_KEYS: Record<InfoField, string> = {
  category: "itemDetail.category",
  brand: "itemDetail.brand",
  size: "itemDetail.size",
  colors: "itemDetail.color",
  pattern: "itemDetail.pattern",
  material: "itemDetail.material",
  link: "itemDetail.link",
  location: "itemDetail.location",
  notes: "itemDetail.notes",
};

export const isExtraField = (value: unknown): value is ExtraField =>
  (EXTRA_FIELDS as readonly unknown[]).includes(value);

/** Valid extra fields of a (possibly outdated or malformed) saved setting */
export const toExtraFields = (value: unknown): ExtraField[] =>
  Array.isArray(value)
    ? EXTRA_FIELDS.filter((field) => value.includes(field))
    : [];

const isBlank = (value: unknown): boolean =>
  value === null ||
  value === undefined ||
  (typeof value === "string" && value.trim() === "");

type InfoValues = Partial<Pick<Item, InfoField>>;

/**
 * Returns the fields the item is missing, in display order: the core fields,
 * plus the given extra fields.
 */
export const getMissingInfo = (
  item: InfoValues,
  extraFields: readonly ExtraField[] = [],
): InfoField[] =>
  [
    ...CORE_FIELDS,
    ...EXTRA_FIELDS.filter((f) => extraFields.includes(f)),
  ].filter((field) =>
    field === "colors"
      ? !Array.isArray(item.colors) || item.colors.length === 0
      : isBlank(item[field]),
  );

export const hasMissingInfo = (
  item: InfoValues,
  extraFields: readonly ExtraField[] = [],
): boolean => getMissingInfo(item, extraFields).length > 0;

interface ItemsMissingInfoOptions {
  /** Id of the logged-in user: items shared by friends are left out */
  userId: number | string | null | undefined;
  /** Whether archived items are included */
  displayArchived: boolean;
  /** Extra fields to check on top of the core fields */
  extraFields?: readonly ExtraField[];
}

/** The items of the user that are missing at least one of the fields */
export const getItemsMissingInfo = (
  items: Item[],
  { userId, displayArchived, extraFields = [] }: ItemsMissingInfoOptions,
): Item[] =>
  items.filter(
    (item) =>
      !!item &&
      String(item.user?.id) === String(userId) &&
      (item.active || displayArchived) &&
      hasMissingInfo(item, extraFields),
  );
