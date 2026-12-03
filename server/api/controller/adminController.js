import { Router } from "express";
import isAdmin from "../../middleware/isAdmin.js";
import { adminService, AdminError } from "../service/adminService.js";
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

// Archive or restore a user account: { archived: true | false }
router.post("/users/:id/archive", isAdmin, async (req, res) => {
  try {
    const result = await adminService.setArchived(
      Number(req.params.id),
      req.body?.archived,
    );
    res.status(200).json(result);
  } catch (err) {
    res.status(err instanceof AdminError ? err.status : 400).json({
      error: err.message,
    });
  }
});

// Delete an archived account and all its data, for good
router.delete("/users/:id", isAdmin, async (req, res) => {
  try {
    const result = await adminService.deleteUser(Number(req.params.id));
    res.status(200).json(result);
  } catch (err) {
    res.status(err instanceof AdminError ? err.status : 400).json({
      error: err.message,
    });
  }
});

export { router };
