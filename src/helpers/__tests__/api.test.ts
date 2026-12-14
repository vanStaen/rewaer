import { apiFetch, apiJson, apiRequest, fetchJson } from "../api";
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

  it("apiFetch sends FormData as is, without a JSON Content-Type", async () => {
    mockFetch.mockResolvedValue(response(200));
    const data = new FormData();
    data.append("bucket", "items");
    await apiFetch("/upload", "POST", data);
    expect(mockFetch).toHaveBeenCalledWith("http://api.example.com/upload", {
      method: "POST",
      body: data,
    });
  });

  it("apiFetch rejects with a network ApiError when an upload cannot reach the server", async () => {
    mockFetch.mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(
      apiFetch("/upload", "POST", new FormData()),
    ).rejects.toMatchObject({ kind: "network" });
  });

  it("apiFetch sends no body when none is given", async () => {
    mockFetch.mockResolvedValue(response(200));
    await apiFetch("/auth/access/", "GET");
    expect(mockFetch.mock.calls[0][1]).not.toHaveProperty("body");
  });

  it("apiJson calls the path with the method and returns the JSON", async () => {
    mockFetch.mockResolvedValue(response(200, { id: "1" }));
    await expect(apiJson("/item/1", "PATCH", { title: "t" })).resolves.toEqual({
      id: "1",
    });
    expect(mockFetch).toHaveBeenCalledWith("http://api.example.com/item/1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "t" }),
    });
  });

  it("apiJson uses GET by default", async () => {
    mockFetch.mockResolvedValue(response(200, []));
    await apiJson("/look");
    expect(mockFetch.mock.calls[0][1].method).toBe("GET");
  });

  it("apiJson throws an ApiError with the message of the server", async () => {
    mockFetch.mockResolvedValue(response(403, { error: "Forbidden!" }));
    await expect(apiJson("/item/1", "DELETE")).rejects.toMatchObject({
      kind: "forbidden",
      message: "Forbidden!",
      status: 403,
    });
  });

  it("apiJson falls back to the message of the status", async () => {
    mockFetch.mockResolvedValue({
      status: 500,
      json: jest.fn().mockRejectedValue(new SyntaxError("not JSON")),
    } as unknown as Response);
    await expect(apiJson("/look")).rejects.toMatchObject({
      kind: "server",
      message: "Server error (500)",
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

  it("fetchJson returns the JSON, or null when the request fails", async () => {
    mockFetch.mockResolvedValueOnce(response(200, { success: true }));
    await expect(fetchJson("/x")).resolves.toEqual({ success: true });
    mockFetch.mockRejectedValueOnce(new Error("network"));
    await expect(fetchJson("/x")).resolves.toBeNull();
  });
});
