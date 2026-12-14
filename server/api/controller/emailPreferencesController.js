import { Router } from "express";
import { emailPreferencesService } from "../service/emailPreferencesService.js";
import { HttpError, sendError } from "../../lib/httpError.js";
import { clientIp } from "../../lib/clientIp.js";
import { createRateLimit } from "../../lib/rateLimit.js";
const router = Router();

// The email preferences of an account, from the link in its emails: no
// login, the signed token of the link is the access. Not behind the
// maintenance guard, so that unsubscribing always works.

const limit = createRateLimit({ max: 60, windowMs: 60 * 1000 });

router.use((req, res, next) => {
  if (!limit(clientIp(req))) {
    return sendError(
      res,
      new HttpError(429, "Too many requests, please try again later"),
    );
  }
  next();
});

// The username and the email settings of the account
router.get("/:token", async (req, res) => {
  try {
    res.status(200).json(await emailPreferencesService.get(req.params.token));
  } catch (err) {
    sendError(res, err);
  }
});

// Change some settings: { settings: { sendEmailNewMessage: false, … } }
router.patch("/:token", async (req, res) => {
  try {
    res
      .status(200)
      .json(
        await emailPreferencesService.update(
          req.params.token,
          req.body?.settings,
        ),
      );
  } catch (err) {
    sendError(res, err);
  }
});

// Turn every email off. Also the one-click unsubscribe of the mail
// clients (List-Unsubscribe-Post header, RFC 8058)
router.post("/:token/unsubscribe", async (req, res) => {
  try {
    res
      .status(200)
      .json(await emailPreferencesService.unsubscribeAll(req.params.token));
  } catch (err) {
    sendError(res, err);
  }
});

export { router };
