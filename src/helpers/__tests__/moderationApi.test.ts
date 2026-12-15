import { apiFetch } from "@helpers/api";
import { postReport } from "../moderationApi";

jest.mock("@helpers/api", () => ({
  apiFetch: jest.fn(),
  apiRequest: jest.fn(),
  isOk: (response: Response) => response.status === 201,
}));

describe("postReport", () => {
  beforeEach(() => {
    (apiFetch as jest.Mock).mockResolvedValue({ status: 201 });
  });

  it("reports a user", async () => {
    await postReport(2, "fraud", "a scam account");
    expect(apiFetch).toHaveBeenCalledWith("/social/report", "POST", {
      reportedId: 2,
      reason: "fraud",
      details: "a scam account",
    });
  });

  it("reports a content, with its kind and id", async () => {
    await postReport(undefined, "harassment", "insults me", {
      type: "comment",
      id: "7",
    });
    expect(apiFetch).toHaveBeenCalledWith("/social/report", "POST", {
      reportedId: undefined,
      reason: "harassment",
      details: "insults me",
      element: { type: "comment", id: 7 },
    });
  });

  it("throws with the status when the report is refused", async () => {
    (apiFetch as jest.Mock).mockResolvedValue({
      status: 409,
      json: async () => ({ error: "Already reported" }),
    });
    await expect(
      postReport(2, "fraud", "a scam account"),
    ).rejects.toMatchObject({ status: 409, message: "Already reported" });
  });
});
