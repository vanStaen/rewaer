import { Item, ItemInput } from "@type/itemTypes";
import { itemsStore } from "../../itemsStore";
import { updateGenericStringItem } from "../../actions/updateGenericStringItem";
import { updateGenericArrayStringItem } from "../../actions/updateGenericArrayStringItem";
import { updateGenericBooleanItem } from "../../actions/updateGenericBooleanItem";

type ItemFieldValue = ItemInput[keyof ItemInput];

const updateItemField = (
  id: number | string,
  field: string,
  value: ItemFieldValue,
): Promise<void> => {
  if (typeof value === "boolean") {
    return updateGenericBooleanItem(id, field, value);
  }
  if (Array.isArray(value)) {
    return updateGenericArrayStringItem(id, field, value);
  }
  return updateGenericStringItem(id, field, value ?? "");
};

/**
 * Persist one or several fields of an item, then optimistically update the
 * selected item and flag the item list for a refresh.
 */
export const saveItemChanges = async (
  id: number | string,
  changes: ItemInput,
): Promise<void> => {
  const entries = Object.entries(changes) as [string, ItemFieldValue][];
  if (entries.length === 0) return;

  await Promise.all(
    entries.map(([field, value]) => updateItemField(id, field, value)),
  );

  const selectedItem = itemsStore.selectedItem;
  if (selectedItem && selectedItem.id === id) {
    itemsStore.setSelectedItem({ ...selectedItem, ...changes } as Item);
  }
  itemsStore.setIsOutOfDate(true);
};
