import { Item, ItemInput } from "@type/itemTypes";
import { itemsStore } from "../../itemsStore";
import { updateItem } from "../../itemApi";

/**
 * Persist one or several fields of an item, then optimistically update the
 * selected item and flag the item list for a refresh.
 */
export const saveItemChanges = async (
  id: number | string,
  changes: ItemInput,
): Promise<void> => {
  const entries = Object.entries(changes);
  if (entries.length === 0) return;

  // Cleared text fields are saved as empty strings
  await updateItem(
    id,
    Object.fromEntries(entries.map(([field, value]) => [field, value ?? ""])),
  );

  const selectedItem = itemsStore.selectedItem;
  if (selectedItem && selectedItem.id === id) {
    itemsStore.setSelectedItem({ ...selectedItem, ...changes } as Item);
  }
  itemsStore.setIsOutOfDate(true);
};
