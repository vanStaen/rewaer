import { updateItem } from "../../pages/Items/itemApi";
import { updateLook } from "../../pages/Looks/lookApi";

export async function updateLikeDislike(id, type, isLike, valueArray) {
  const field = isLike ? "likes" : "dislikes";
  if (type === "look") {
    await updateLook(id, { [field]: valueArray });
  } else if (type === "item") {
    await updateItem(id, { [field]: valueArray });
  }
}
