import { reportedContentService } from "./reportedContentService.js";
import { Userreport } from "../../models/Userreport.js";
import { InspirationComment } from "../../models/InspirationComment.js";
import { findReportedElement } from "../../lib/reportedElements.js";
import { itemService } from "./itemService.js";
import { moodboardService } from "./moodboardService.js";

jest.mock("../../models/Userreport.js", () => ({
  Userreport: { findOne: jest.fn(), update: jest.fn() },
}));
jest.mock("../../models/InspirationComment.js", () => ({
  InspirationComment: { destroy: jest.fn() },
}));
jest.mock("../../models/Message.js", () => ({
  Message: { destroy: jest.fn() },
}));
jest.mock("../../lib/reportedElements.js", () => ({
  findReportedElement: jest.fn(),
}));
jest.mock("./itemService.js", () => ({
  itemService: { deleteItem: jest.fn() },
}));
jest.mock("./lookService.js", () => ({
  lookService: { deleteLook: jest.fn() },
}));
jest.mock("./moodboardService.js", () => ({
  moodboardService: { deleteInspiration: jest.fn() },
}));

beforeEach(() => jest.clearAllMocks());

describe("reportedContentService.deleteReportedContent", () => {
  it("deletes a reported item as its owner and resolves its reports", async () => {
    Userreport.findOne.mockResolvedValue({
      id: 3,
      elementType: "item",
      elementId: 12,
    });
    findReportedElement.mockResolvedValue({ row: { id: 12, userId: 5 } });
    const result = await reportedContentService.deleteReportedContent("3");
    expect(findReportedElement).toHaveBeenCalledWith("item", 12, null, {
      anyReporter: true,
    });
    expect(itemService.deleteItem).toHaveBeenCalledWith(5, 12);
    expect(Userreport.update).toHaveBeenCalledWith(
      { status: "resolved", contentRemovedAt: expect.any(Date) },
      { where: { elementType: "item", elementId: 12 } },
    );
    expect(result).toMatchObject({ id: 3, status: "resolved" });
  });

  it("deletes an inspiration from the moodboard of its owner", async () => {
    Userreport.findOne.mockResolvedValue({
      id: 4,
      elementType: "inspiration",
      elementId: 7,
    });
    findReportedElement.mockResolvedValue({
      row: { id: 7, userId: 2, uploaderId: 9 },
    });
    await reportedContentService.deleteReportedContent(4);
    expect(moodboardService.deleteInspiration).toHaveBeenCalledWith(2, 7);
  });

  it("deletes a comment", async () => {
    Userreport.findOne.mockResolvedValue({
      id: 5,
      elementType: "comment",
      elementId: 8,
    });
    findReportedElement.mockResolvedValue({ row: { id: 8, authorId: 9 } });
    await reportedContentService.deleteReportedContent(5);
    expect(InspirationComment.destroy).toHaveBeenCalledWith({
      where: { id: 8 },
    });
  });

  it("resolves the report when the content is already gone", async () => {
    Userreport.findOne.mockResolvedValue({
      id: 6,
      elementType: "message",
      elementId: 1,
    });
    findReportedElement.mockResolvedValue(null);
    await reportedContentService.deleteReportedContent(6);
    expect(Userreport.update).toHaveBeenCalled();
  });

  it("refuses a report about a user, or an unknown report", async () => {
    Userreport.findOne.mockResolvedValueOnce({ id: 2, elementType: null });
    await expect(
      reportedContentService.deleteReportedContent(2),
    ).rejects.toMatchObject({ status: 400 });
    Userreport.findOne.mockResolvedValueOnce(null);
    await expect(
      reportedContentService.deleteReportedContent(1),
    ).rejects.toMatchObject({ status: 404 });
    expect(Userreport.update).not.toHaveBeenCalled();
  });
});
