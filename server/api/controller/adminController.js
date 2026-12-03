import { Router } from "express";
import isAdmin from "../../middleware/isAdmin.js";
import { adminService } from "../service/adminService.js";
const router = Router();

// Statistics about the users and the usage of the app.
// The guard is set per route (not with router.use), so that a GET on the
// /admin page itself still falls through to the React app.
router.get("/stats", isAdmin, async (req, res) => {
  try {
    const stats = await adminService.getStats();
    res.status(200).json(stats);
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

export { router };
