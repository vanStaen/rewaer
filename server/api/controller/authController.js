import { Router } from "express";
import { authService } from "../service/authService.js";
import { sendError } from "../../lib/httpError.js";
const router = Router();

// Login
router.post("/login", async (req, res) => {
  try {
    if (!req.body.email && !req.body.username) {
      throw new Error("Please provide at least an 'Email' or a 'Username'");
    }
    if (req.body.remind === undefined) {
      throw new Error("The 'remind me'-flag shoud not be missing!");
    }
    // Token mode (native app only): the tokens are returned in the body
    // instead of being stored in the session cookie. Web logins never ask
    // for it, so their response holds no token.
    const tokenAuth = req.body.tokenAuth === true;
    const loginResult = await authService.login(
      req,
      req.body.email,
      req.body.username,
      req.body.password,
      req.body.remind,
      tokenAuth,
    );
    if (tokenAuth) {
      res.set("Cache-Control", "no-store");
      res.status(200).json({ success: true, ...loginResult });
      return;
    }
    res.status(200).json({
      success: loginResult,
    });
  } catch (err) {
    res.status(403).json({
      success: false,
      error: `${err}`,
    });
  }
});

// Token mode: exchange a refresh token for new tokens
router.post("/refresh", async (req, res) => {
  try {
    const tokens = await authService.refreshTokens(req.body?.refreshToken);
    res.set("Cache-Control", "no-store");
    res.status(200).json({ success: true, ...tokens });
  } catch (err) {
    sendError(res, err);
  }
});

// Logout. Token-mode clients forget their tokens: they are signed, not
// stored, so the server has nothing to delete (the access token expires
// after 15 minutes).
router.delete("/logout", async (req, res) => {
  try {
    const logoutSuccess = await authService.logout(req);
    if (logoutSuccess) {
      res.status(200).json({
        success: logoutSuccess,
      });
    } else {
      throw new Error("Error during Logout!");
    }
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

// Has access?
router.get("/access", async (req, res) => {
  try {
    const hasAccess = await authService.access(req);
    if (hasAccess) {
      res.status(200).json({
        access: hasAccess,
      });
    } else {
      res.status(200).json({
        access: false,
      });
    }
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

export { router };
