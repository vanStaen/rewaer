import {
  ApiError,
  apiErrorFromStatus,
  errorKindFromMessage,
  getErrorKind,
  toApiError,
} from "../errors";

describe("errors helpers", () => {
  const setOnline = (onLine: boolean) =>
    Object.defineProperty(window.navigator, "onLine", {
      configurable: true,
      get: () => onLine,
    });

  afterEach(() => setOnline(true));

  it("maps HTTP statuses to error kinds", () => {
    expect(apiErrorFromStatus(401).kind).toBe("unauthorized");
    expect(apiErrorFromStatus(403).kind).toBe("forbidden");
    expect(apiErrorFromStatus(404).kind).toBe("notFound");
    expect(apiErrorFromStatus(422).kind).toBe("objectionable");
    expect(apiErrorFromStatus(500).kind).toBe("server");
    expect(apiErrorFromStatus(502).status).toBe(502);
    expect(apiErrorFromStatus(418).kind).toBe("unknown");
  });

  it("guesses the kind of error from its message", () => {
    expect(errorKindFromMessage("Unauthorized!")).toBe("unauthorized");
    expect(errorKindFromMessage("Unauthenticated!")).toBe("unauthorized");
    expect(errorKindFromMessage("User not found")).toBe("notFound");
    expect(
      errorKindFromMessage(
        "This text contains words that are not accepted on rewaer.",
      ),
    ).toBe("objectionable");
    expect(errorKindFromMessage("Something odd")).toBe("unknown");
  });

  it("keeps ApiErrors as they are", () => {
    const error = new ApiError("forbidden");
    expect(toApiError(error)).toBe(error);
  });

  it("turns a failed fetch into a network error", () => {
    expect(getErrorKind(new TypeError("Failed to fetch"))).toBe("network");
  });

  it("reports offline when the browser has no connection", () => {
    setOnline(false);
    expect(getErrorKind(new TypeError("Failed to fetch"))).toBe("offline");
    expect(getErrorKind(new Error("anything"))).toBe("offline");
  });

  it("handles strings and unknown values", () => {
    expect(getErrorKind("Unauthorized!")).toBe("unauthorized");
    expect(getErrorKind(undefined)).toBe("unknown");
  });
});
