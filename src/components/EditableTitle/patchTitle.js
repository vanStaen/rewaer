import { notification } from "antd";

import { updateItem } from "../../pages/Items/itemApi.ts";
import { updateLook } from "../../pages/Looks/lookApi.ts";

export async function patchTitle(title, id, type) {
  if (type !== "look" && type !== "item") {
    throw new Error("Type missing!");
  }
  const update = type === "look" ? updateLook : updateItem;
  try {
    return await update(id, { title });
  } catch (err) {
    notification.error({
      message: `Unauthenticated!`,
      placement: "bottomRight",
    });
    throw err;
  }
}
