import {
  apiFetch,
  apiRequest,
  fetchJson,
  getGraphqlData,
  graphqlRequest,
} from "../api";
import { ApiError } from "../errors";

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

  it("graphqlRequest throws an ApiError on a non 200/201 status", async () => {
    mockFetch.mockResolvedValue(response(500));
    await expect(graphqlRequest("query { ok }")).rejects.toMatchObject({
      kind: "server",
      status: 500,
    });
  });

  it("apiFetch throws a network ApiError when the server is unreachable", async () => {
    mockFetch.mockRejectedValue(new TypeError("Failed to fetch"));
    const error = await apiFetch("/x").catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.kind).toBe("network");
  });

  it("apiRequest throws an ApiError matching the status", async () => {
    mockFetch.mockResolvedValueOnce(response(401));
    await expect(apiRequest("/x")).rejects.toMatchObject({
      kind: "unauthorized",
      message: "Unauthorized (401)",
    });
    mockFetch.mockResolvedValueOnce(response(404));
    await expect(apiRequest("/x")).rejects.toMatchObject({ kind: "notFound" });
    mockFetch.mockResolvedValueOnce(response(503));
    await expect(apiRequest("/x")).rejects.toMatchObject({ kind: "server" });
  });

  it("getGraphqlData returns the field, or throws from the GraphQL errors", () => {
    expect(getGraphqlData({ data: { getLooks: [1] } }, "getLooks")).toEqual([
      1,
    ]);
    expect(() =>
      getGraphqlData(
        { data: null, errors: [{ message: "Unauthorized!", status: 500 }] },
        "getLooks",
      ),
    ).toThrow(expect.objectContaining({ kind: "unauthorized" }));
    expect(() =>
      getGraphqlData({ errors: [{ message: "Boom" }] }, "getLooks"),
    ).toThrow(expect.objectContaining({ kind: "server", message: "Boom" }));
    expect(() =>
      getGraphqlData({ data: { getProfileByName: null } }, "getProfileByName"),
    ).toThrow(expect.objectContaining({ kind: "notFound" }));
  });

  it("fetchJson returns the JSON, or null when the request fails", async () => {
    mockFetch.mockResolvedValueOnce(response(200, { success: true }));
    await expect(fetchJson("/x")).resolves.toEqual({ success: true });
    mockFetch.mockRejectedValueOnce(new Error("network"));
    await expect(fetchJson("/x")).resolves.toBeNull();
  });
});
