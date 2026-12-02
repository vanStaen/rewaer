type HttpMethod = "GET" | "POST" | "DELETE";

/**
 * Calls the backend API with a JSON body.
 * Reads process.env.API_URL at call time (replaced at build time by webpack).
 */
export const apiFetch = (
  path: string,
  method: HttpMethod = "POST",
  body?: unknown,
): Promise<Response> =>
  fetch(process.env.API_URL + path, {
    method,
    headers: {
      "Content-Type": "application/json",
    },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });

export const isOk = (response: Response): boolean =>
  response.status === 200 || response.status === 201;

/**
 * Sends a GraphQL query/mutation and returns the parsed JSON response
 * (`{ data, errors }`). Throws when the HTTP status is not 200/201.
 */
export async function graphqlRequest<T = any>(
  query: string,
  variables?: Record<string, unknown>,
): Promise<T> {
  const response = await apiFetch("/graphql", "POST", { query, variables });
  if (!isOk(response)) {
    throw new Error("Unauthenticated!");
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
    throw new Error(
      response.status === 401
        ? `Error! Unauthorized(401)`
        : `Error! Status ${response.status}`,
    );
  }
  return response;
}
