/** An error with the HTTP status the API answers with. */
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "HttpError";
    this.status = status;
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
  });
};
