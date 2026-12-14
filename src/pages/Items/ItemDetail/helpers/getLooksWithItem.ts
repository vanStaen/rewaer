import { Look } from "@type/lookTypes";
import { getLookItemIds } from "@pages/Looks/LookDetail/helpers/lookLabels";

/** The looks that include the given wardrobe item, newest first */
export const getLooksWithItem = (
  looks: Look[],
  itemId: number | string,
): Look[] => {
  const id = Number(itemId);
  return looks
    .filter((look) => getLookItemIds(look).includes(id))
    .sort((a, b) => Number(b.createdAt) - Number(a.createdAt));
};
