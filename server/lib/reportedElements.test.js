import {
  findReportedElement,
  findReportedElements,
} from "./reportedElements.js";
import { Item } from "../models/Item.js";
import { Inspiration } from "../models/Inspiration.js";
import { Message } from "../models/Message.js";

const model = () => ({ findOne: jest.fn(), findAll: jest.fn() });
jest.mock("../models/Item.js", () => ({ Item: model() }));
jest.mock("../models/Look.js", () => ({ Look: model() }));
jest.mock("../models/Inspiration.js", () => ({ Inspiration: model() }));
jest.mock("../models/InspirationComment.js", () => ({
  InspirationComment: model(),
}));
jest.mock("../models/Message.js", () => ({ Message: model() }));

describe("findReportedElement", () => {
  it("credits an inspiration to the visitor who sent it", async () => {
    Inspiration.findOne.mockResolvedValue({
      id: 3,
      userId: 1,
      uploaderId: 2,
      text: "  look at this  ",
    });
    await expect(findReportedElement("inspiration", 3, 5)).resolves.toEqual(
      expect.objectContaining({
        type: "inspiration",
        id: 3,
        authorId: 2,
        text: "look at this",
      }),
    );
  });

  it("lets only the recipient report a message", async () => {
    Message.findOne.mockResolvedValue({
      id: 4,
      senderId: 2,
      recipientId: 1,
      text: "hi",
    });
    await expect(findReportedElement("message", 4, 1)).resolves.toMatchObject({
      authorId: 2,
    });
    await expect(findReportedElement("message", 4, 7)).resolves.toBeNull();
    await expect(
      findReportedElement("message", 4, null, { anyReporter: true }),
    ).resolves.toMatchObject({ id: 4 });
  });

  it("finds nothing for an unknown kind or a missing content", async () => {
    await expect(findReportedElement("user", 1, 1)).resolves.toBeNull();
    Message.findOne.mockResolvedValue(null);
    await expect(findReportedElement("message", 9, 1)).resolves.toBeNull();
  });
});

describe("findReportedElements", () => {
  it("finds the contents that still exist, with their picture", async () => {
    Item.findAll.mockResolvedValue([
      { id: 7, userId: 1, title: " Red coat ", mediaId: "abc" },
      { id: 8, userId: 1, title: "", mediaId: null },
    ]);
    const found = await findReportedElements("item", [7, "8", 7, 9]);
    expect(Item.findAll).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: [7, 8, 9] } }),
    );
    expect(found.get(7)).toEqual({ mediaId: "abc", text: "Red coat" });
    expect(found.get(8)).toEqual({ mediaId: null, text: null });
    expect(found.has(9)).toBe(false);
  });

  it("looks nothing up without ids or for an unknown kind", async () => {
    Item.findAll.mockClear();
    expect((await findReportedElements("item", [])).size).toBe(0);
    expect((await findReportedElements("user", [1])).size).toBe(0);
    expect(Item.findAll).not.toHaveBeenCalled();
  });
});
