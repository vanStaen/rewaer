import { getHasAccess } from "./getHasAccess";
import { apiRequest } from "@helpers/api";
import { ApiError } from "@helpers/errors";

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

  it("rejects when the server still can't be reached after the retries", async () => {
    apiRequest.mockRejectedValue(new ApiError("network"));
    await expect(getHasAccess([0, 0])).rejects.toMatchObject({
      kind: "network",
    });
    expect(apiRequest).toHaveBeenCalledTimes(3);
  });

  it("rejects at once as offline when the device has no connection", async () => {
    apiRequest.mockRejectedValue(new ApiError("offline"));
    await expect(getHasAccess([0, 0])).rejects.toMatchObject({
      kind: "offline",
    });
    expect(apiRequest).toHaveBeenCalledTimes(1);
  });

  it("gives up with no access on any other failure", async () => {
    apiRequest.mockRejectedValue(new ApiError("unauthorized"));
    await expect(getHasAccess([0, 0])).resolves.toBe(false);
    expect(apiRequest).toHaveBeenCalledTimes(3);
  });
});
