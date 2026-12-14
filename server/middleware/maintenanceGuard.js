import { isAdminRequest } from "./isAdmin.js";
import { maintenanceService } from "../api/service/maintenanceService.js";

// Mounted on the API routes the users need (not on /auth, so that the admin
// can still log in, nor on /admin). Must run after the isAuth middleware.

// A page loaded by the browser (e.g. /look/12): the app is served, and shows
// the maintenance page itself
const isPageRequest = (req) =>
  req.method === "GET" && /text\/html/.test(req.get?.("accept") || "");

export default async (req, res, next) => {
  if (isAdminRequest(req) || isPageRequest(req)) {
    return next();
  }
  const maintenance = await maintenanceService.get();
  if (!maintenance.enabled) {
    return next();
  }
  res.status(503).json({
    error: "Rewaer is offline for maintenance",
    maintenance: true,
  });
};
