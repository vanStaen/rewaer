import { User } from "../../models/User.js";
import bcrypt from "bcryptjs";
import sequelize from "sequelize";
import {
  readTokenModeRefreshToken,
  setAuthSession,
  signTokenModeTokens,
} from "../../lib/authSession.js";
import { HttpError } from "../../lib/httpError.js";

export const authService = {
  /**
   * Checks the credentials and opens a session. With `tokenAuth` (native
   * app only), no cookie is set: the tokens are returned instead. Otherwise
   * returns true.
   */
  async login(req, email, username, password, remindMe, tokenAuth = false) {
    let foundUser;
    if (username) {
      foundUser = await User.findOne({
        where: sequelize.where(
          sequelize.fn("lower", sequelize.col("userName")),
          sequelize.fn("lower", username),
        ),
      });
    } else {
      foundUser = await User.findOne({
        where: { email },
      });
    }

    if (!foundUser) {
      console.log("User does not exist!");
      throw new Error("User does not exist!");
    } else {
      const isValid = await bcrypt.compare(password, foundUser.password);
      if (!isValid) {
        console.log("Password is incorrect!");
        throw new Error("Password is incorrect!");
      }

      // check if user has validated his email (before opening a session)
      if (foundUser.verifiedEmail === false) {
        console.log("Email is not verified!");
        throw new Error("Email is not verified!");
      }

      // Token mode: the session cookie is left untouched
      const tokens = tokenAuth
        ? signTokenModeTokens(foundUser.id, remindMe === true)
        : null;
      if (!tokenAuth) {
        // Start a fresh session: tokens and cookie lifetime depend on
        // "Remember me" (persistent cookie, or browser-session cookie)
        req.session = {};
        setAuthSession(req, foundUser.id, remindMe === true);
      }

      // Update lastLogin in user table
      await User.update(
        { lastActive: Date.now() },
        { where: { id: foundUser.id } },
      );

      // Return true (or the tokens) if success
      return tokens ?? true;
    }
  },

  /**
   * Token mode: exchanges a valid refresh token for a new access token and a
   * new refresh token (rotation), with the "Remember me" lifetime of login.
   * Throws a 401 for an invalid, expired or tampered token, a refresh token
   * from a session cookie, or a user that no longer exists.
   */
  async refreshTokens(refreshToken) {
    const session = readTokenModeRefreshToken(refreshToken);
    if (!session) {
      throw new HttpError(401, "Unauthorized!");
    }
    const user = await User.findByPk(session.userId, { attributes: ["id"] });
    if (!user) {
      throw new HttpError(401, "Unauthorized!");
    }
    return signTokenModeTokens(user.id, session.remember);
  },

  async logout(req) {
    // delete all session cookie
    req.session = null;
    // Return true if success
    return true;
  },

  async access(req) {
    if (req.isAuth === true) {
      // Return true if has access
      return true;
    } else {
      return false;
    }
  },
};
