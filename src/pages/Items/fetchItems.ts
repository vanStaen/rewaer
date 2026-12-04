import { Item } from "@type/itemTypes";
import { apiJson } from "@helpers/api";

/** The items of the logged-in user, and the ones shared with them. */
export const fetchItems = (): Promise<Item[]> => apiJson<Item[]>("/item");
