import { Op } from "sequelize";
import { Item } from "../models/Item.js";

// Looks created from wardrobe items have no picture of their own (no mediaId).
// For those, attach the mediaIds of their items (in the order of look.items),
// so the client can display a patchwork of the item pictures as cover.
export async function attachItemMediaIds(looks) {
  if (!looks) return looks;
  const lookList = Array.isArray(looks) ? looks : [looks];
  const looksWithoutPicture = lookList.filter(
    (look) => look && !look.mediaId && look.items?.length > 0,
  );
  if (looksWithoutPicture.length === 0) return looks;

  const itemIds = [
    ...new Set(looksWithoutPicture.flatMap((look) => look.items)),
  ];
  const items = await Item.findAll({
    where: { id: { [Op.in]: itemIds } },
    attributes: ["id", "mediaId"],
  });
  const mediaIdByItemId = new Map(
    items.map((item) => [Number(item.id), item.mediaId]),
  );

  looksWithoutPicture.forEach((look) => {
    look.setDataValue(
      "itemMediaIds",
      look.items
        .map((itemId) => mediaIdByItemId.get(Number(itemId)))
        .filter(Boolean),
    );
  });
  return looks;
}
