import { Op } from "sequelize";
import { User } from "../../models/User.js";
import { Usersblock } from "../../models/Usersblock.js";
import { Userreport } from "../../models/Userreport.js";
import { Usersfriend } from "../../models/Usersfriend.js";
import { Usersfollower } from "../../models/Usersfollower.js";
import {
  REPORT_REASONS,
  REPORT_STATUSES,
  REPORT_DETAILS_MIN_LENGTH,
  REPORT_DETAILS_MAX_LENGTH,
} from "../../lib/reportReasons.js";
import {
  REPORT_ELEMENT_TYPES,
  REPORTED_MEDIA_TYPES,
  findReportedElement,
  findReportedElements,
} from "../../lib/reportedElements.js";
import { mailService } from "./mailService.js";

const MAIN_DOMAIN = "rewaer.com";

/**
 * Tells the team about a new report, so that it is handled within a day
 * (Apple guideline 1.2). Only the reason and the kind of content are in the
 * mail, not who reported whom: they are on the admin page.
 */
const notifyAdminOfReport = async (reason, elementType) => {
  if (!process.env.ADMIN_EMAIL) return;
  try {
    await mailService.mail(
      process.env.ADMIN_EMAIL,
      "Rewaer | New report",
      `<p>A ${elementType ?? "user"} was reported (${reason}).</p><p><a href="https://${MAIN_DOMAIN}/admin?tab=reports">Review it on the admin page</a></p>`,
    );
  } catch (err) {
    // The report is saved anyway, and shown on the admin page
    console.error("The report mail could not be sent", err);
  }
};

/** The reported content `{ type, id }`, checked, or null for a user report */
const parseElement = (element) => {
  if (element === undefined || element === null) return null;
  const type = element?.type;
  const id = Number(element?.id);
  if (
    !REPORT_ELEMENT_TYPES.includes(type) ||
    !Number.isInteger(id) ||
    id <= 0
  ) {
    throw new ModerationError("Invalid content");
  }
  return { type, id };
};

/**
 * A summary per reported item, look or inspiration, the most reported
 * first, from the reports (most recent first). `exists` is false once the
 * content is deleted, by the admin or its owner.
 */
const summariseReportedContent = async (reports) => {
  const byContent = new Map();
  for (const report of reports) {
    if (!REPORTED_MEDIA_TYPES.includes(report.elementType)) continue;
    const key = `${report.elementType}-${report.elementId}`;
    if (!byContent.has(key)) {
      byContent.set(key, {
        key,
        type: report.elementType,
        id: report.elementId,
        author: report.reported,
        // A copy of its text, from the latest report
        text: report.elementText,
        total: 0,
        open: 0,
        reporters: new Set(),
        reasons: {},
        lastReportAt: report.createdAt,
        lastReportId: report.id,
        lastOpenReportId: null,
        contentRemovedAt: report.contentRemovedAt,
      });
    }
    const entry = byContent.get(key);
    entry.total += 1;
    if (report.status === "open") {
      entry.open += 1;
      entry.lastOpenReportId ??= report.id;
    }
    entry.reporters.add(report.reporter.id);
    entry.reasons[report.reason] = (entry.reasons[report.reason] ?? 0) + 1;
    entry.contentRemovedAt ??= report.contentRemovedAt;
  }

  const entries = [...byContent.values()];
  const existing = new Map(
    await Promise.all(
      REPORTED_MEDIA_TYPES.map(async (type) => [
        type,
        await findReportedElements(
          type,
          entries.filter((e) => e.type === type).map((e) => e.id),
        ),
      ]),
    ),
  );
  return entries
    .map(({ reporters, ...entry }) => {
      const element = existing.get(entry.type)?.get(Number(entry.id));
      return {
        ...entry,
        reporters: reporters.size,
        exists: !!element,
        mediaId: element?.mediaId ?? null,
        text: element?.text ?? entry.text ?? null,
      };
    })
    .sort((a, b) => b.open - a.open || b.total - a.total);
};

export class ModerationError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

const USER_ATTRIBUTES = [
  "id",
  "userName",
  "firstName",
  "lastName",
  "avatar",
  "archived",
];

const toId = (value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ModerationError("Invalid user id");
  }
  return id;
};

// Checks both ids and that the other user exists
const checkPair = async (userId, otherId) => {
  const me = toId(userId);
  const other = toId(otherId);
  if (me === other) {
    throw new ModerationError("You can't do this to yourself");
  }
  const found = await User.findOne({
    where: { id: other },
    attributes: ["id"],
  });
  if (!found) {
    throw new ModerationError("User not found", 404);
  }
  return [me, other];
};

const findUsers = async (ids) => {
  if (ids.length === 0) return new Map();
  const users = await User.findAll({
    where: { id: [...new Set(ids)] },
    attributes: USER_ATTRIBUTES,
  });
  return new Map(users.map((u) => [Number(u.id), u]));
};

const userSummary = (user, id) =>
  user
    ? {
        id: Number(user.id),
        userName: user.userName,
        firstName: user.firstName,
        lastName: user.lastName,
        avatar: user.avatar,
        archived: !!user.archived,
      }
    : // The account has been deleted in the meantime
      {
        id,
        userName: null,
        firstName: null,
        lastName: null,
        avatar: null,
        archived: false,
      };

export const moderationService = {
  /** Whether `blockerId` blocked `blockedId` */
  async hasBlocked(blockerId, blockedId) {
    if (!blockerId || !blockedId) return false;
    const block = await Usersblock.findOne({
      where: { blockerId: Number(blockerId), blockedId: Number(blockedId) },
    });
    return !!block;
  },

  /** Whether one of the two users blocked the other */
  async isBlockedBetween(userA, userB) {
    if (!userA || !userB) return false;
    const a = Number(userA);
    const b = Number(userB);
    const block = await Usersblock.findOne({
      where: {
        [Op.or]: [
          { blockerId: a, blockedId: b },
          { blockerId: b, blockedId: a },
        ],
      },
    });
    return !!block;
  },

  /**
   * Blocks a user: friendships (and friend requests) and follows between
   * both users are removed, and none can be created anymore.
   */
  async blockUser(userId, blockedId) {
    const [me, other] = await checkPair(userId, blockedId);
    const existing = await Usersblock.findOne({
      where: { blockerId: me, blockedId: other },
    });
    if (!existing) {
      await Usersblock.create({ blockerId: me, blockedId: other });
    }
    await Usersfriend.destroy({
      where: {
        [Op.or]: [
          { userId: me, friendId: other },
          { userId: other, friendId: me },
        ],
      },
    });
    await Usersfollower.destroy({
      where: {
        [Op.or]: [
          { followerId: me, followedId: other },
          { followerId: other, followedId: me },
        ],
      },
    });
    return true;
  },

  async unblockUser(userId, blockedId) {
    const me = toId(userId);
    const other = toId(blockedId);
    await Usersblock.destroy({ where: { blockerId: me, blockedId: other } });
    return true;
  },

  /** Ids of the users `userId` blocked or was blocked by */
  async getBlockedBetweenIds(userId) {
    const me = toId(userId);
    const blocks = await Usersblock.findAll({
      attributes: ["blockerId", "blockedId"],
      where: { [Op.or]: [{ blockerId: me }, { blockedId: me }] },
    });
    return [
      ...new Set(
        blocks.map((b) =>
          Number(b.blockerId) === me
            ? Number(b.blockedId)
            : Number(b.blockerId),
        ),
      ),
    ];
  },

  /** Users blocked by `userId`, most recent first */
  async getBlockedUsers(userId) {
    const blocks = await Usersblock.findAll({
      where: { blockerId: toId(userId) },
      order: [["createdAt", "DESC"]],
    });
    const users = await findUsers(blocks.map((b) => Number(b.blockedId)));
    return blocks.map((b) => ({
      ...userSummary(users.get(Number(b.blockedId)), Number(b.blockedId)),
      blockedAt: b.createdAt,
    }));
  },

  /**
   * Reports a user, with a reason (REPORT_REASONS) and an explanation; or
   * one of their contents (`element`: `{ type, id }`, see
   * REPORT_ELEMENT_TYPES), of which a copy of the text is kept. For a
   * content, `reportedId` may be left out: the author of the content is
   * reported.
   */
  async reportUser(userId, reportedId, reason, details, element = null) {
    if (!REPORT_REASONS.includes(reason)) {
      throw new ModerationError("Invalid reason");
    }
    const text = typeof details === "string" ? details.trim() : "";
    if (text.length < REPORT_DETAILS_MIN_LENGTH) {
      throw new ModerationError(
        `Please explain the reason in at least ${REPORT_DETAILS_MIN_LENGTH} characters`,
      );
    }
    if (text.length > REPORT_DETAILS_MAX_LENGTH) {
      throw new ModerationError(
        `The explanation can't be longer than ${REPORT_DETAILS_MAX_LENGTH} characters`,
      );
    }
    const target = parseElement(element);
    let reported = null;
    if (target) {
      reported = await findReportedElement(
        target.type,
        target.id,
        toId(userId),
      );
      const isOtherAuthor =
        reportedId !== undefined &&
        reportedId !== null &&
        Number(reportedId) !== reported?.authorId;
      if (!reported || isOtherAuthor) {
        throw new ModerationError("Content not found", 404);
      }
    }
    const [me, other] = await checkPair(
      userId,
      reported ? reported.authorId : reportedId,
    );
    const open = await Userreport.findOne({
      where: {
        reporterId: me,
        reportedId: other,
        status: "open",
        elementType: reported?.type ?? null,
        elementId: reported?.id ?? null,
      },
    });
    if (open) {
      throw new ModerationError(
        "You already reported this user, the report is being reviewed",
        409,
      );
    }
    const report = await Userreport.create({
      reporterId: me,
      reportedId: other,
      reason,
      details: text,
      ...(reported && {
        elementType: reported.type,
        elementId: reported.id,
        elementText: reported.text,
      }),
    });
    await notifyAdminOfReport(reason, reported?.type);
    return { id: report.id };
  },

  /**
   * Every report (admin), most recent first, and a summary per reported
   * user and per reported item, look or inspiration, the most reported
   * first.
   */
  async getReports() {
    const reports = await Userreport.findAll({
      order: [["createdAt", "DESC"]],
    });
    const users = await findUsers(
      reports.flatMap((r) => [Number(r.reporterId), Number(r.reportedId)]),
    );

    const list = reports.map((r) => ({
      id: r.id,
      reason: r.reason,
      details: r.details,
      status: r.status,
      elementType: r.elementType ?? null,
      elementId: r.elementId ?? null,
      elementText: r.elementText ?? null,
      contentRemovedAt: r.contentRemovedAt ?? null,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
      reporter: userSummary(
        users.get(Number(r.reporterId)),
        Number(r.reporterId),
      ),
      reported: userSummary(
        users.get(Number(r.reportedId)),
        Number(r.reportedId),
      ),
    }));

    const byUser = new Map();
    for (const report of list) {
      const id = report.reported.id;
      if (!byUser.has(id)) {
        byUser.set(id, {
          user: report.reported,
          total: 0,
          open: 0,
          reporters: new Set(),
          reasons: {},
          lastReportAt: report.createdAt,
        });
      }
      const entry = byUser.get(id);
      entry.total += 1;
      if (report.status === "open") entry.open += 1;
      entry.reporters.add(report.reporter.id);
      entry.reasons[report.reason] = (entry.reasons[report.reason] ?? 0) + 1;
    }
    const reportedUsers = [...byUser.values()]
      .map(({ reporters, ...entry }) => ({
        ...entry,
        reporters: reporters.size,
      }))
      .sort((a, b) => b.open - a.open || b.total - a.total);

    return {
      reports: list,
      reportedUsers,
      reportedContent: await summariseReportedContent(list),
      openCount: list.filter((r) => r.status === "open").length,
    };
  },

  /** Marks a report as open, resolved or dismissed (admin) */
  async setReportStatus(reportId, status) {
    const id = Number(reportId);
    if (!Number.isInteger(id) || id <= 0) {
      throw new ModerationError("Invalid report id");
    }
    if (!REPORT_STATUSES.includes(status)) {
      throw new ModerationError("Invalid status");
    }
    const [updated] = await Userreport.update({ status }, { where: { id } });
    if (!updated) {
      throw new ModerationError("Report not found", 404);
    }
    return { id, status };
  },
};
