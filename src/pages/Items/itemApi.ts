import { apiJson } from "@helpers/api";

/** Partially updates an item: only the fields present in `itemInput` are changed. */
export const updateItem = (
  id: number | string,
  itemInput: Record<string, unknown>,
) => apiJson(`/item/${encodeURIComponent(id)}`, "PATCH", itemInput);

export const deleteItem = (id: number | string) =>
  apiJson(`/item/${encodeURIComponent(id)}`, "DELETE");
