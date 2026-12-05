import { Router } from "express";
import {
  devBypassEnabled,
  isLoopbackRequest,
} from "../../middleware/isAuth.js";
import { getDevUserId, setDevUserId } from "../../lib/devUser.js";
import { User } from "../../models/User.js";

const router = Router();

// Only in development (dev auth bypass on) and for local requests: anywhere
// else, these routes don't exist.
export const devOnly = (req, res, next) => {
  if (!devBypassEnabled || !isLoopbackRequest(req)) {
    return res.status(404).json({ error: "Not found" });
  }
  next();
};

// The users to choose from, and the one local requests are authenticated as
router.get("/users", devOnly, async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: ["id", "userName", "firstName", "lastName", "archived"],
      order: [["id", "ASC"]],
    });
    res.status(200).json({ currentUserId: Number(getDevUserId()), users });
  } catch (err) {
    res.status(400).json({ error: `${err}` });
  }
});

// Be another user: { userId }
router.post("/user", devOnly, async (req, res) => {
  try {
    const userId = Number(req.body?.userId);
    const user = Number.isInteger(userId)
      ? await User.findOne({ where: { id: userId }, attributes: ["id"] })
      : null;
    if (!user) {
      return res.status(404).json({ error: `No user with the id ${userId}` });
    }
    setDevUserId(userId);
    res.status(200).json({ currentUserId: userId });
  } catch (err) {
    res.status(400).json({ error: `${err}` });
  }
});

export { router };
