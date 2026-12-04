import {
  ApiError,
  apiErrorFromStatus,
  errorKindFromMessage,
  toApiError,
} from "./errors";

type HttpMethod = "GET" | "POST" | "DELETE";

/**
 * Calls the backend API with a JSON body.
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
      headers: {
        "Content-Type": "application/json",
      },
      ...(body !== undefined && { body: JSON.stringify(body) }),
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
 * Sends a GraphQL query/mutation and returns the parsed JSON response
 * (`{ data, errors }`). Throws an ApiError when the server cannot be reached
 * or the HTTP status is not 200/201.
 */
export async function graphqlRequest<T = any>(
  query: string,
  variables?: Record<string, unknown>,
): Promise<T> {
  const response = await apiFetch("/graphql", "POST", { query, variables });
  if (!isOk(response)) {
    throw apiErrorFromStatus(response.status);
  }
  return response.json();
}

interface GraphqlResponse {
  data?: object | null;
  errors?: Array<{ message: string; status?: number }>;
}

/**
 * Returns `data[field]` of a GraphQL response, or throws an ApiError built
 * from the GraphQL errors when the field is missing.
 */
export function getGraphqlData<T>(response: GraphqlResponse, field: string): T {
  const value = (response?.data as Record<string, T | null> | undefined)?.[
    field
  ];
  if (value !== undefined && value !== null) {
    return value;
  }
  const error = response?.errors?.[0];
  if (error?.status && error.status !== 500) {
    throw new ApiError(
      apiErrorFromStatus(error.status).kind,
      error.message,
      error.status,
    );
  }
  if (error?.message) {
    const kind = errorKindFromMessage(error.message);
    throw new ApiError(kind === "unknown" ? "server" : kind, error.message);
  }
  // The query went through but returned nothing: the element does not exist
  if (response?.data) {
    throw new ApiError("notFound", `No ${field} found`);
  }
  throw new ApiError("server", `No data returned for ${field}`);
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
