import { Op } from "sequelize";
import { Item } from "../models/Item.js";

// Attach the mediaIds of the items of each look (in the order of look.items),
// so the client can display a patchwork of the item pictures: as cover for
// looks without a photo, or as an alternative view for looks with a photo.
export async function attachItemMediaIds(looks) {
  if (!looks) return looks;
  const lookList = Array.isArray(looks) ? looks : [looks];
  const looksWithItems = lookList.filter(
    (look) => look && look.items?.length > 0,
  );
  if (looksWithItems.length === 0) return looks;

  const itemIds = [...new Set(looksWithItems.flatMap((look) => look.items))];
  const items = await Item.findAll({
    where: { id: { [Op.in]: itemIds } },
    attributes: ["id", "mediaId"],
  });
  const mediaIdByItemId = new Map(
    items.map((item) => [Number(item.id), item.mediaId]),
  );

  looksWithItems.forEach((look) => {
    look.setDataValue(
      "itemMediaIds",
      look.items
        .map((itemId) => mediaIdByItemId.get(Number(itemId)))
        .filter(Boolean),
    );
  });
  return looks;
}
