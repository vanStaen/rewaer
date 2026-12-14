import { apiJson } from "@helpers/api";
import { Item, ItemInput } from "@type/itemTypes";

/** Partially updates an item: only the fields present in `itemInput` are changed. */
export const updateItem = (
  id: number | string,
  itemInput: Record<string, unknown>,
) => apiJson(`/item/${encodeURIComponent(id)}`, "PATCH", itemInput);

export const deleteItem = (id: number | string) =>
  apiJson(`/item/${encodeURIComponent(id)}`, "DELETE");

/** Creates an item and returns it. */
export const createItem = (itemInput: ItemInput) =>
  apiJson<Item>("/item", "POST", itemInput);

/** Gives an item to a friend (`userId`), who becomes its owner. */
export const transferItem = (id: number | string, userId: number) =>
  apiJson<Item>(`/item/${encodeURIComponent(id)}/transfer`, "POST", {
    userId,
  });
