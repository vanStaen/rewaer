import { displayHost, extractUrls } from "./messageLinks";

describe("extractUrls", () => {
  it("finds the links of a message, without the punctuation after them", () => {
    expect(
      extractUrls("See https://example.com/a, and (http://foo.org/b)."),
    ).toEqual(["https://example.com/a", "http://foo.org/b"]);
  });

  it("keeps the parenthesis that belongs to the link", () => {
    expect(
      extractUrls("https://en.wikipedia.org/wiki/Coat_(clothing) is nice"),
    ).toEqual(["https://en.wikipedia.org/wiki/Coat_(clothing)"]);
  });

  it("lists a link once, and at most a few links", () => {
    const text =
      "https://a.com https://a.com https://b.com https://c.com https://d.com";
    expect(extractUrls(text)).toEqual([
      "https://a.com",
      "https://b.com",
      "https://c.com",
    ]);
  });

  it("ignores text that is not a web link", () => {
    expect(extractUrls("no link, ftp://a.com, http://nohost")).toEqual([]);
  });
});

describe("displayHost", () => {
  it("is the host without www", () => {
    expect(displayHost("https://www.example.com/x")).toBe("example.com");
  });
});
