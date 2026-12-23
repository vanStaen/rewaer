import { Router } from "express";
import { searchService } from "../service/searchService.js";
const router = Router();

const search = (contains) => async (req, res) => {
  if (!req.isAuth) {
    return res.status(401).json({ error: "Unauthorized!" });
  }
  const searchText =
    typeof req.body?.searchText === "string" ? req.body.searchText.trim() : "";
  if (!searchText) {
    return res
      .status(200)
      .json({ count: 0, users: [], items: [], looks: [], inspirations: [] });
  }
  try {
    const [users, items, looks, inspirations] = contains
      ? await Promise.all([
          searchService.searchUsersAll(searchText, req.userId),
          searchService.searchItemsAll(searchText, req.userId),
          searchService.searchLooksAll(searchText, req.userId),
          searchService.searchInspirationsAll(searchText, req.userId),
        ])
      : await Promise.all([
          searchService.searchUsersStartingWith(searchText, req.userId),
          searchService.searchItemsStartingWith(searchText, req.userId),
          searchService.searchLooksStartingWith(searchText, req.userId),
          searchService.searchInspirationsStartingWith(searchText, req.userId),
        ]);
    res.status(200).json({
      count: users.length + items.length + looks.length + inspirations.length,
      users,
      items,
      looks,
      inspirations,
    });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
};

// Search as you type: words starting with the search text
router.post("/", search(false));

// Full search: the search text anywhere
router.post("/more", search(true));

export { router };
