import { getHasAccess } from "./getHasAccess";
import { apiRequest } from "@helpers/api";

jest.mock("@helpers/api", () => ({ apiRequest: jest.fn() }));

const answer = (access) => ({ json: () => Promise.resolve({ access }) });

describe("getHasAccess", () => {
  beforeEach(() => {
    apiRequest.mockReset();
    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => console.error.mockRestore());

  it("returns the server's answer", async () => {
    apiRequest.mockResolvedValue(answer(true));
    await expect(getHasAccess([])).resolves.toBe(true);
  });

  it("retries after a failed request", async () => {
    apiRequest
      .mockRejectedValueOnce(new Error("Error! Status 503"))
      .mockResolvedValue(answer(true));
    await expect(getHasAccess([0, 0])).resolves.toBe(true);
    expect(apiRequest).toHaveBeenCalledTimes(2);
  });

  it("gives up with no access once the retries are used", async () => {
    apiRequest.mockRejectedValue(new Error("Failed to fetch"));
    await expect(getHasAccess([0, 0])).resolves.toBe(false);
    expect(apiRequest).toHaveBeenCalledTimes(3);
  });
});
