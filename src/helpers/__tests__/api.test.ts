import { apiFetch, apiRequest, fetchJson, graphqlRequest } from "../api";

const mockFetch = jest.fn();
global.fetch = mockFetch as unknown as typeof fetch;

const response = (status: number, json: unknown = {}) =>
  ({ status, json: jest.fn().mockResolvedValue(json) }) as unknown as Response;

describe("api helpers", () => {
  beforeEach(() => {
    mockFetch.mockReset();
    process.env.API_URL = "http://api.example.com";
  });

  it("apiFetch sends a JSON body to API_URL + path", async () => {
    mockFetch.mockResolvedValue(response(200));
    await apiFetch("/social/follow/", "DELETE", { followed: 3 });
    expect(mockFetch).toHaveBeenCalledWith(
      "http://api.example.com/social/follow/",
      {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ followed: 3 }),
      },
    );
  });

  it("apiFetch sends no body when none is given", async () => {
    mockFetch.mockResolvedValue(response(200));
    await apiFetch("/auth/access/", "GET");
    expect(mockFetch.mock.calls[0][1]).not.toHaveProperty("body");
  });

  it("graphqlRequest posts query and variables and returns the JSON", async () => {
    mockFetch.mockResolvedValue(response(200, { data: { ok: true } }));
    const result = await graphqlRequest("query { ok }", { id: 1 });
    expect(JSON.parse(mockFetch.mock.calls[0][1].body)).toEqual({
      query: "query { ok }",
      variables: { id: 1 },
    });
    expect(result).toEqual({ data: { ok: true } });
  });

  it("graphqlRequest throws on a non 200/201 status", async () => {
    mockFetch.mockResolvedValue(response(500));
    await expect(graphqlRequest("query { ok }")).rejects.toThrow(
      "Unauthenticated!",
    );
  });

  it("apiRequest throws a specific error for 401 and other statuses", async () => {
    mockFetch.mockResolvedValueOnce(response(401));
    await expect(apiRequest("/x")).rejects.toThrow("Error! Unauthorized(401)");
    mockFetch.mockResolvedValueOnce(response(404));
    await expect(apiRequest("/x")).rejects.toThrow("Error! Status 404");
  });

  it("fetchJson returns the JSON, or null when the request fails", async () => {
    mockFetch.mockResolvedValueOnce(response(200, { success: true }));
    await expect(fetchJson("/x")).resolves.toEqual({ success: true });
    mockFetch.mockRejectedValueOnce(new Error("network"));
    await expect(fetchJson("/x")).resolves.toBeNull();
  });
});
