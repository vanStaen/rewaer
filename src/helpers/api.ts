import { ApiError, apiErrorFromStatus, toApiError } from "./errors";

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/**
 * The request options for a body: FormData (file uploads) is sent as is, so
 * that the browser sets the multipart Content-Type with its boundary; any
 * other body is sent as JSON.
 */
const bodyInit = (body: unknown): RequestInit => {
  if (body instanceof FormData) {
    return { body };
  }
  return {
    headers: {
      "Content-Type": "application/json",
    },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  };
};

/**
 * Calls the backend API with a JSON or FormData body.
 * Reads process.env.API_URL at call time (replaced at build time by webpack).
 * Rejects with an ApiError ("offline" or "network") when the server cannot be
 * reached.
 */
export const apiFetch = async (
  path: string,
  method: HttpMethod = "POST",
  body?: unknown,
): Promise<Response> => {
  try {
    return await fetch(process.env.API_URL + path, {
      method,
      ...bodyInit(body),
    });
  } catch (error) {
    const apiError = toApiError(error);
    throw apiError.kind === "offline"
      ? apiError
      : new ApiError("network", apiError.message);
  }
};

export const isOk = (response: Response): boolean =>
  response.status === 200 || response.status === 201;

/**
 * Builds the ApiError of a response that is not OK, with the message the
 * server sent (`{ error }`) when there is one.
 */
const apiErrorFromResponse = async (response: Response): Promise<ApiError> => {
  const fallback = apiErrorFromStatus(response.status);
  try {
    const body = await response.json();
    if (typeof body?.error === "string" && body.error) {
      return new ApiError(fallback.kind, body.error, response.status);
    }
  } catch {
    // No JSON body: keep the message matching the status
  }
  return fallback;
};

/**
 * Calls the backend API and returns the parsed JSON response.
 * Throws an ApiError, with the message of the server, when the HTTP status is
 * not 200/201.
 */
export async function apiJson<T = any>(
  path: string,
  method: HttpMethod = "GET",
  body?: unknown,
): Promise<T> {
  const response = await apiFetch(path, method, body);
  if (!isOk(response)) {
    throw await apiErrorFromResponse(response);
  }
  return response.json();
}

/**
 * Calls the backend API and returns the parsed JSON response,
 * or null if the request or the parsing fails.
 */
export async function fetchJson<T = any>(
  path: string,
  method: HttpMethod = "POST",
  body?: unknown,
): Promise<T | null> {
  try {
    const response = await apiFetch(path, method, body);
    return await response.json();
  } catch {
    return null;
  }
}

/**
 * Calls the backend API and returns the response.
 * Throws when the HTTP status is not 200/201.
 */
export async function apiRequest(
  path: string,
  method: HttpMethod = "POST",
  body?: unknown,
): Promise<Response> {
  const response = await apiFetch(path, method, body);
  if (!isOk(response)) {
    throw apiErrorFromStatus(response.status);
  }
  return response;
}
