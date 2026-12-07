/**
 * @jest-environment node
 */
import {
  clearLinkPreviewCache,
  decodeEntities,
  fetchLinkPreview,
  getLinkPreview,
  isPrivateAddress,
  LinkPreviewError,
  normalizeUrl,
  parseLinkPreview,
} from "./linkPreview.js";

const html = `<!doctype html><html><head>
  <title>Fallback title</title>
  <meta property="og:title" content="Green &amp; vintage coat">
  <meta name="description" content="A coat   from the 70s">
  <meta property='og:image' content='/img/coat.jpg'>
  <meta property="og:site_name" content="Shop">
</head><body><meta property="og:title" content="Not in head"></body></html>`;

describe("normalizeUrl", () => {
  it("accepts http(s) links and drops the hash", () => {
    expect(normalizeUrl("https://example.com/a#b").href).toBe(
      "https://example.com/a",
    );
  });

  it.each([
    "ftp://example.com",
    "javascript:alert(1)",
    "not a url",
    "https://user:pw@example.com",
    undefined,
    `https://example.com/${"a".repeat(3000)}`,
  ])("refuses %s", (value) => {
    expect(normalizeUrl(value)).toBeNull();
  });
});

describe("isPrivateAddress", () => {
  it.each([
    "127.0.0.1",
    "10.1.2.3",
    "172.20.0.1",
    "192.168.1.1",
    "169.254.169.254",
    "0.0.0.0",
    "::1",
    "::",
    "fd00::1",
    "fe80::1",
    "::ffff:127.0.0.1",
    "[::1]",
    "localhost",
  ])("blocks %s", (address) => {
    expect(isPrivateAddress(address)).toBe(true);
  });

  it.each(["93.184.216.34", "8.8.8.8", "2606:4700::1111"])(
    "allows %s",
    (address) => {
      expect(isPrivateAddress(address)).toBe(false);
    },
  );
});

describe("parseLinkPreview", () => {
  it("reads the Open Graph tags of the head", () => {
    expect(parseLinkPreview(html, new URL("https://shop.com/items/1"))).toEqual(
      {
        url: "https://shop.com/items/1",
        title: "Green & vintage coat",
        description: "A coat from the 70s",
        image: "https://shop.com/img/coat.jpg",
        siteName: "Shop",
      },
    );
  });

  it("falls back on the title tag, and refuses odd picture urls", () => {
    const preview = parseLinkPreview(
      `<head><title> Hi </title><meta property="og:image" content="javascript:x"></head>`,
      new URL("https://a.com"),
    );
    expect(preview.title).toBe("Hi");
    expect(preview.image).toBeNull();
    expect(preview.description).toBeNull();
  });

  it("decodes entities", () => {
    expect(decodeEntities("&lt;b&gt; &#39;x&#x27; &unknown;")).toBe(
      "<b> 'x' &unknown;",
    );
  });
});

describe("fetchLinkPreview", () => {
  it("follows redirects to the page", async () => {
    const request = jest
      .fn()
      .mockResolvedValueOnce({ status: 301, headers: { location: "/new" } })
      .mockResolvedValueOnce({ status: 200, headers: {}, body: html });
    const preview = await fetchLinkPreview("https://shop.com/old", request);
    expect(request.mock.calls[1][0].href).toBe("https://shop.com/new");
    expect(preview.title).toBe("Green & vintage coat");
  });

  it("refuses a redirect to another scheme", async () => {
    const request = jest
      .fn()
      .mockResolvedValue({ status: 302, headers: { location: "file:///x" } });
    await expect(
      fetchLinkPreview("https://shop.com", request),
    ).rejects.toBeInstanceOf(LinkPreviewError);
  });

  it("stops after a few redirects", async () => {
    const request = jest
      .fn()
      .mockResolvedValue({ status: 302, headers: { location: "/again" } });
    await expect(fetchLinkPreview("https://shop.com", request)).rejects.toThrow(
      "Too many redirects",
    );
    expect(request).toHaveBeenCalledTimes(4);
  });

  it("has no preview for a page without tags", async () => {
    const request = jest
      .fn()
      .mockResolvedValue({ status: 200, headers: {}, body: "<p>hi</p>" });
    await expect(fetchLinkPreview("https://a.com", request)).rejects.toThrow(
      "No preview",
    );
  });

  it("refuses a private address without fetching it", async () => {
    await expect(fetchLinkPreview("http://127.0.0.1:5001/")).rejects.toThrow(
      "can't be previewed",
    );
    await expect(fetchLinkPreview("http://[::1]/")).rejects.toThrow(
      "can't be previewed",
    );
  });
});

describe("getLinkPreview", () => {
  beforeEach(clearLinkPreviewCache);

  it("fetches a link once", async () => {
    const request = jest
      .fn()
      .mockResolvedValue({ status: 200, headers: {}, body: html });
    await getLinkPreview("https://shop.com/a", request);
    const preview = await getLinkPreview("https://shop.com/a#top", request);
    expect(preview.siteName).toBe("Shop");
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("is null when the page can't be read, and tries again later", async () => {
    jest.spyOn(console, "warn").mockImplementation(() => {});
    const now = jest.spyOn(Date, "now").mockReturnValue(0);
    const request = jest.fn().mockRejectedValue(new Error("ECONNREFUSED"));
    expect(await getLinkPreview("https://down.com", request)).toBeNull();
    await getLinkPreview("https://down.com", request);
    expect(request).toHaveBeenCalledTimes(1);
    now.mockReturnValue(11 * 60 * 1000);
    await getLinkPreview("https://down.com", request);
    expect(request).toHaveBeenCalledTimes(2);
    now.mockRestore();
  });

  it("throws on an invalid url", async () => {
    await expect(getLinkPreview("nope")).rejects.toThrow("Invalid url");
  });
});
