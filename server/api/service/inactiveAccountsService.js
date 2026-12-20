import { Op } from "sequelize";
import { User } from "../../models/User.js";
import { mailService } from "./mailService.js";
import { ADMIN_USER_ID } from "../../middleware/isAdmin.js";
import { HttpError } from "../../lib/httpError.js";
import { MAIN_DOMAIN } from "../../lib/emailTemplates.js";

// The durations the admin can choose from, in months
export const INACTIVE_PERIODS = [1, 3, 6, 12, 18, 24];
// What the email announces: the inactive accounts are deleted within this
export const DELETION_NOTICE_DAYS = 30;
// Emails sent at the same time, to stay under the request timeout without
// flooding SendGrid
const SEND_CONCURRENCY = 10;

const DAY_MS = 24 * 60 * 60 * 1000;

/** The date `months` months before `now` */
export const cutoffDate = (months, now = new Date()) => {
  const date = new Date(now);
  date.setMonth(date.getMonth() - months);
  return date;
};

const checkMonths = (months) => {
  const value = Number(months);
  if (!INACTIVE_PERIODS.includes(value)) {
    throw new HttpError(400, "Unknown inactivity period");
  }
  return value;
};

// Accounts that can get the email: not the admin, not archived (those are
// deleted on their own already)
const candidatesWhere = {
  id: { [Op.ne]: ADMIN_USER_ID },
  archived: { [Op.not]: true },
};

const formatDate = (date) =>
  new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

/** Runs `task` on every element, `limit` at a time */
const mapLimit = async (list, limit, task) => {
  const results = new Array(list.length);
  let next = 0;
  const worker = async () => {
    while (next < list.length) {
      const index = next++;
      results[index] = await task(list[index]);
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(limit, list.length) }, worker),
  );
  return results;
};

let sending = false;

export const inactiveAccountsService = {
  /**
   * How many accounts have not been active for each period, and how many
   * accounts could get the email in all.
   */
  async getCounts(now = new Date()) {
    const users = await User.findAll({
      where: candidatesWhere,
      attributes: ["id", "lastActive"],
      raw: true,
    });
    const periods = INACTIVE_PERIODS.map((months) => {
      const cutoff = cutoffDate(months, now);
      return {
        months,
        count: users.filter(
          (u) => u.lastActive && new Date(u.lastActive) < cutoff,
        ).length,
      };
    });
    return { total: users.length, periods };
  },

  /**
   * Sends the "inactiveReminder" email to every account not active for
   * `months` months. Answers how many were sent, and how many failed.
   * Logs only counts, never user details.
   */
  async sendReminders(months, now = new Date()) {
    const value = checkMonths(months);
    if (sending) {
      throw new HttpError(409, "The emails are already being sent");
    }
    sending = true;
    try {
      const users = await User.findAll({
        where: {
          ...candidatesWhere,
          lastActive: { [Op.lt]: cutoffDate(value, now) },
        },
        attributes: ["id", "firstName", "userName", "email", "lastActive"],
        raw: true,
      });
      const deletionDate = formatDate(
        new Date(now.getTime() + DELETION_NOTICE_DAYS * DAY_MS),
      );
      const results = await mapLimit(users, SEND_CONCURRENCY, async (user) => {
        if (!user.email) return false;
        try {
          return await mailService.sendTemplate(
            "inactiveReminder",
            user.email,
            {
              firstName: user.firstName,
              userName: user.userName,
              lastActive: formatDate(user.lastActive),
              deletionDate,
              link: `https://${MAIN_DOMAIN}`,
            },
          );
        } catch (err) {
          console.error("Could not send an inactive reminder:", err.message);
          return false;
        }
      });
      const sent = results.filter(Boolean).length;
      const result = {
        months: value,
        total: users.length,
        sent,
        failed: users.length - sent,
        deletionDate,
      };
      console.log(
        `Inactive reminder (${value} months): ${sent}/${users.length} sent`,
      );
      return result;
    } finally {
      sending = false;
    }
  },
};
