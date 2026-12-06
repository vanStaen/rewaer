import { Router } from "express";
import { userService } from "../service/userService.js";
import requireAuth from "../../middleware/requireAuth.js";
import { sendError } from "../../lib/httpError.js";
const router = Router();

/** The IP of a request, saved when a bot fills the sign up honeypot. */
const clientIp = (req) => {
  const forwarded = req.headers?.["x-forwarded-for"];
  const ip = (Array.isArray(forwarded) ? forwarded[0] : forwarded) || req.ip;
  return ip ? String(ip).split(",")[0].trim() : "unknown";
};

// Sign up
router.post("/", async (req, res) => {
  try {
    res.status(201).json(await userService.addUser(req.body, clientIp(req)));
  } catch (err) {
    sendError(res, err);
  }
});

// The logged-in user
router.get("/me", requireAuth, async (req, res) => {
  try {
    res.status(200).json(await userService.getOwnUser(req.userId));
  } catch (err) {
    sendError(res, err);
  }
});

// Partially update the logged-in user: only the fields in the body change
router.patch("/me", requireAuth, async (req, res) => {
  try {
    res.status(200).json(await userService.updateUser(req.userId, req.body));
  } catch (err) {
    sendError(res, err);
  }
});

// Delete the account of the logged-in user, and log them out
router.delete("/me", requireAuth, async (req, res) => {
  try {
    await userService.deleteUser(req.userId);
    req.session = null;
    res.status(200).json({ success: true });
  } catch (err) {
    sendError(res, err);
  }
});

// The public profile of a user
router.get("/profile/:userName", async (req, res) => {
  try {
    const viewer = { isAuth: !!req.isAuth, userId: req.userId };
    res
      .status(200)
      .json(await userService.getProfileByName(req.params.userName, viewer));
  } catch (err) {
    sendError(res, err);
  }
});

// A page of the looks or items of a profile: ?offset=&limit=
router.get("/profile/:userName/:kind(looks|items)", async (req, res) => {
  try {
    const viewer = { isAuth: !!req.isAuth, userId: req.userId };
    res
      .status(200)
      .json(
        await userService.getProfileElements(
          req.params.userName,
          req.params.kind,
          viewer,
          { offset: req.query.offset, limit: req.query.limit },
        ),
      );
  } catch (err) {
    sendError(res, err);
  }
});

// The user name and avatar of a user
router.get("/:id/summary", async (req, res) => {
  try {
    res.status(200).json(await userService.getUserSummary(req.params.id));
  } catch (err) {
    sendError(res, err);
  }
});

// Username Taken?
router.post("/taken", async (req, res) => {
  try {
    if (!req.body.username) {
      throw new Error("Please provide a 'Username'");
    }
    const username = req.body.username.toLowerCase();
    const usernameTaken = await userService.taken(username);
    res.status(200).json({
      taken: usernameTaken,
    });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

// Email exist?
router.post("/email", async (req, res) => {
  try {
    if (!req.body.email) {
      throw new Error("Please provide an email");
    }
    const email = req.body.email.toLowerCase();
    const emailExist = await userService.email(email);
    res.status(200).json({
      exist: emailExist,
    });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

// token still valid exist?
router.post("/validtoken", async (req, res) => {
  try {
    if (!req.body.token) {
      throw new Error("Please provide a token");
    }
    const token = req.body.token;
    const tokenValid = await userService.validtoken(token);
    res.status(200).json({
      valid: tokenValid,
    });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

// Change password
router.post("/changepassword", async (req, res) => {
  try {
    if (!req.body.token) {
      throw new Error("Please provide a token");
    }
    if (!req.body.password) {
      throw new Error("Please provide a new password");
    }
    const token = req.body.token;
    const password = req.body.password;
    const passwordChanged = await userService.changepassword(token, password);
    res.status(200).json({
      changed: passwordChanged,
    });
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

// Email is verified?
router.post("/emailverified", async (req, res) => {
  try {
    const token = req.body.token;
    const emailIsVerified = await userService.emailverified(token);
    if (emailIsVerified) {
      res.status(200).json({
        emailVerified: emailIsVerified,
      });
    } else {
      res.status(200).json({
        emailVerified: false,
      });
    }
  } catch (err) {
    res.status(400).json({
      error: `${err}`,
    });
  }
});

export { router };
