import { updateItem } from "../../pages/Items/itemApi.ts";
import { updateLook } from "../../pages/Looks/lookApi.ts";

export async function updateLikeDislike(id, type, isLike, valueArray) {
  const field = isLike ? "likes" : "dislikes";
  if (type === "look") {
    await updateLook(id, { [field]: valueArray });
  } else if (type === "item") {
    await updateItem(id, { [field]: valueArray });
  }
}
