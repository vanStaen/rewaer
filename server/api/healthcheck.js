import { Router } from "express";
const router = Router();

// healthCheck
router.get("/", (req, res) => {
  res.status(200).json({
    uptime: process.uptime(),
    message: "OK",
    timestamp: Date.now(),
  });
});

export { router };
