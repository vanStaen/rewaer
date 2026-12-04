import { notifyError } from "@helpers/notifyError";
import { apiJson } from "@helpers/api";
import { Item, ItemInput } from "@type/itemTypes";

/** Creates an item and returns it. */
export async function postNewItem(itemInput: ItemInput): Promise<Item> {
  try {
    return await apiJson<Item>("/item", "POST", itemInput);
  } catch (err) {
    notifyError(err);
    throw err;
  }
}
