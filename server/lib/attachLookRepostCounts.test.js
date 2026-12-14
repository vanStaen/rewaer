import { attachLookRepostCounts } from "./attachLookRepostCounts.js";
import { Inspiration } from "../models/Inspiration.js";

jest.mock("../models/Inspiration.js", () => ({
  Inspiration: { count: jest.fn() },
}));

describe("attachLookRepostCounts", () => {
  beforeEach(() => jest.clearAllMocks());

  it("adds the number of inspirations saved from each look", async () => {
    Inspiration.count.mockResolvedValue([{ savedFromLookId: 1, count: "2" }]);
    const row = { id: 1, setDataValue: jest.fn() };
    const looks = [row, { id: 2 }];
    await attachLookRepostCounts(looks);
    expect(Inspiration.count).toHaveBeenCalledWith({
      where: { savedFromLookId: [1, 2] },
      group: ["savedFromLookId"],
    });
    expect(row.setDataValue).toHaveBeenCalledWith("repostCount", 2);
    expect(looks[1].repostCount).toBe(0);
  });

  it("asks nothing without looks", async () => {
    await attachLookRepostCounts([]);
    expect(Inspiration.count).not.toHaveBeenCalled();
  });
});
