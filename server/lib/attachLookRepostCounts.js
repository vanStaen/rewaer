import { Inspiration } from "../models/Inspiration.js";

/**
 * Adds to each look (Sequelize rows or plain objects) the number of
 * moodboards it was reposted on: `repostCount`, the inspirations saved from
 * it, directly or by reposting an inspiration saved from it.
 */
export async function attachLookRepostCounts(looks) {
  if (!looks) return looks;
  const lookList = (Array.isArray(looks) ? looks : [looks]).filter(Boolean);
  if (lookList.length === 0) return looks;
  const rows = await Inspiration.count({
    where: { savedFromLookId: lookList.map((look) => Number(look.id)) },
    group: ["savedFromLookId"],
  });
  const countById = new Map(
    (Array.isArray(rows) ? rows : []).map(({ savedFromLookId, count }) => [
      Number(savedFromLookId),
      Number(count),
    ]),
  );
  lookList.forEach((look) => {
    const repostCount = countById.get(Number(look.id)) ?? 0;
    if (typeof look.setDataValue === "function") {
      look.setDataValue("repostCount", repostCount);
    } else {
      look.repostCount = repostCount;
    }
  });
  return looks;
}
