/**
 * An error with the HTTP status the API answers with. `code` is an optional
 * stable identifier of the failure (e.g. "fileTooLarge"), sent to the client
 * so that it can tell the user exactly what went wrong, in their language.
 */
export class HttpError extends Error {
  constructor(status, message, code) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    if (code) {
      this.code = code;
    }
  }
}

/**
 * Answers a request that failed: HttpErrors with their status and message,
 * anything else as a 500 without leaking its details.
 */
export const sendError = (res, err) => {
  const status = err instanceof HttpError ? err.status : 500;
  if (status >= 500) {
    console.error(err);
  }
  res.status(status).json({
    error: status >= 500 ? "Server error" : err.message,
    ...(err instanceof HttpError && err.code && { code: err.code }),
  });
};
