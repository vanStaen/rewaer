import { ApiError } from "../errors";
import { notifyError } from "../notifyError";

const translations: Record<string, string> = {
  "errors.unknown.title": "Something went wrong",
  "errors.unknown.description": "An unexpected error occurred.",
  "errors.codes.fileTooLarge": "The picture is larger than 10 MB.",
};

jest.mock("i18next", () => ({
  t: (key: string) => translations[key] ?? key,
  exists: (key: string) => key in translations,
}));

describe("notifyError", () => {
  const api = { error: jest.fn() };

  beforeEach(() => api.error.mockClear());

  it("tells the precise reason the server gave", () => {
    notifyError(
      new ApiError("unknown", "too big", 413, "fileTooLarge"),
      "File upload failed",
      api,
    );
    expect(api.error).toHaveBeenCalledWith(
      expect.objectContaining({
        message: "File upload failed",
        description: "The picture is larger than 10 MB.",
      }),
    );
  });

  it("falls back to the kind of error for an unknown code", () => {
    notifyError(
      new ApiError("unknown", "?", 400, "somethingNew"),
      "File upload failed",
      api,
    );
    expect(api.error).toHaveBeenCalledWith(
      expect.objectContaining({
        description: "Something went wrong: An unexpected error occurred.",
      }),
    );
  });
});
