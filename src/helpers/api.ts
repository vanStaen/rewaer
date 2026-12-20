import { ApiError, apiErrorFromStatus, toApiError } from "./errors";
import { getTokenStore, isTokenMode } from "./tokenStore";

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
 * Sends one request to the backend API, with the access token of token mode
 * when one is given. Rejects with an ApiError ("offline" or "network") when
 * the server cannot be reached.
 */
const send = async (
  path: string,
  method: HttpMethod,
  body: unknown,
  accessToken?: string | null,
): Promise<Response> => {
  const init = bodyInit(body);
  if (accessToken) {
    init.headers = {
      ...(init.headers as Record<string, string>),
      Authorization: `Bearer ${accessToken}`,
    };
  }
  try {
    return await fetch(process.env.API_URL + path, { method, ...init });
  } catch (error) {
    const apiError = toApiError(error);
    throw apiError.kind === "offline"
      ? apiError
      : new ApiError("network", apiError.message);
  }
};

// Token mode: these requests are sent without the access token (logging in,
// refreshing and logging out must work with an expired one).
const PATHS_WITHOUT_TOKEN = ["/auth/login", "/auth/refresh", "/auth/logout"];

const sendsToken = (path: string): boolean =>
  !PATHS_WITHOUT_TOKEN.some((prefix) => path.startsWith(prefix));

let pendingRefresh: Promise<string | null> | null = null;

/**
 * Token mode: exchanges the refresh token for new tokens and returns the new
 * access token, or null. A refresh token the server refuses logs the user
 * out (tokens forgotten); a network or server error keeps them, to try
 * again later. Concurrent calls share one refresh.
 */
const refreshAccessToken = (): Promise<string | null> => {
  pendingRefresh ??= (async () => {
    const store = getTokenStore();
    const tokens = await store.get();
    if (!tokens) {
      return null;
    }
    let response: Response;
    try {
      response = await send("/auth/refresh", "POST", {
        refreshToken: tokens.refreshToken,
      });
    } catch {
      return null;
    }
    if (response.status === 401) {
      await store.clear();
      return null;
    }
    if (!isOk(response)) {
      return null;
    }
    try {
      const { accessToken, refreshToken } = await response.json();
      await store.set({ accessToken, refreshToken });
      const stored = await store.get();
      return stored?.accessToken === accessToken ? accessToken : null;
    } catch {
      return null;
    }
  })().finally(() => {
    pendingRefresh = null;
  });
  return pendingRefresh;
};

/**
 * Token mode: sends the request with the access token and, when it is
 * refused (401), refreshes the tokens once and tries again. When the
 * refresh token is refused too, the request is sent without a token, as for
 * a visitor.
 */
const sendWithToken = async (
  path: string,
  method: HttpMethod,
  body: unknown,
): Promise<Response> => {
  const store = getTokenStore();
  const accessToken = (await store.get())?.accessToken;
  const response = await send(path, method, body, accessToken);
  if (response.status !== 401 || !accessToken) {
    return response;
  }
  // Another request may have refreshed the tokens in the meantime
  const current = (await store.get())?.accessToken;
  const newToken =
    current && current !== accessToken ? current : await refreshAccessToken();
  if (newToken) {
    return send(path, method, body, newToken);
  }
  if (!(await store.get())) {
    return send(path, method, body);
  }
  return response;
};

/**
 * Calls the backend API with a JSON or FormData body.
 * Reads process.env.API_URL at call time (replaced at build time by webpack).
 * Rejects with an ApiError ("offline" or "network") when the server cannot be
 * reached. In the native app, authenticates with the access token (see
 * tokenStore); on the web, with the session cookie.
 */
export const apiFetch = async (
  path: string,
  method: HttpMethod = "POST",
  body?: unknown,
): Promise<Response> => {
  if (isTokenMode() && sendsToken(path)) {
    return sendWithToken(path, method, body);
  }
  return send(path, method, body);
};

export const isOk = (response: Response): boolean =>
  response.status === 200 || response.status === 201;

/**
 * Builds the ApiError of a response that is not OK, with the message
 * (`{ error }`) and the code of the reason (`{ code }`) the server sent, when
 * there are some.
 */
export const apiErrorFromResponse = async (
  response: Response,
): Promise<ApiError> => {
  const fallback = apiErrorFromStatus(response.status);
  try {
    const body = await response.json();
    const message =
      typeof body?.error === "string" && body.error
        ? body.error
        : fallback.message;
    const code =
      typeof body?.code === "string" && body.code ? body.code : undefined;
    return new ApiError(fallback.kind, message, response.status, code);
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
