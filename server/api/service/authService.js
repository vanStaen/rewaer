import { User } from "../../models/User.js";
import bcrypt from "bcryptjs";
import sequelize from "sequelize";
import { setAuthSession } from "../../lib/authSession.js";

export const authService = {
  async login(req, email, username, password, remindMe) {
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

      // Start a fresh session: tokens and cookie lifetime depend on
      // "Remember me" (persistent cookie, or browser-session cookie)
      req.session = {};
      setAuthSession(req, foundUser.id, remindMe === true);

      // Update lastLogin in user table
      await User.update(
        { lastActive: Date.now() },
        { where: { id: foundUser.id } },
      );

      // Return true if success
      return true;
    }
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
