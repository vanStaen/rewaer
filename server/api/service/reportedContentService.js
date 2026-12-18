import { Userreport } from "../../models/Userreport.js";
import { InspirationComment } from "../../models/InspirationComment.js";
import { Message } from "../../models/Message.js";
import { HttpError } from "../../lib/httpError.js";
import { findReportedElement } from "../../lib/reportedElements.js";
import { itemService } from "./itemService.js";
import { lookService } from "./lookService.js";
import { moodboardService } from "./moodboardService.js";

/**
 * Deletes the content a report is about (admin), as its owner would, with
 * its pictures; the report is resolved. Every open report on the same
 * content is resolved too.
 */
export const reportedContentService = {
  async deleteReportedContent(reportId) {
    const id = Number(reportId);
    if (!Number.isInteger(id) || id <= 0) {
      throw new HttpError(400, "Invalid report id");
    }
    const report = await Userreport.findOne({ where: { id } });
    if (!report) {
      throw new HttpError(404, "Report not found");
    }
    const { elementType, elementId } = report;
    if (!elementType || !elementId) {
      throw new HttpError(400, "This report is about a user, not a content");
    }
    // No reporter check: the admin may delete any reported content
    const element = await findReportedElement(elementType, elementId, null, {
      anyReporter: true,
    });
    if (element) {
      const { row } = element;
      switch (elementType) {
        case "item":
          await itemService.deleteItem(row.userId, row.id);
          break;
        case "look":
          await lookService.deleteLook(row.userId, row.id);
          break;
        case "inspiration":
          await moodboardService.deleteInspiration(row.userId, row.id);
          break;
        case "comment":
          await InspirationComment.destroy({ where: { id: row.id } });
          break;
        case "message":
          await Message.destroy({ where: { id: row.id } });
          break;
        default:
          throw new HttpError(400, "Invalid content");
      }
    }
    const contentRemovedAt = new Date();
    await Userreport.update(
      { status: "resolved", contentRemovedAt },
      { where: { elementType, elementId } },
    );
    return { id, status: "resolved", contentRemovedAt };
  },
};
