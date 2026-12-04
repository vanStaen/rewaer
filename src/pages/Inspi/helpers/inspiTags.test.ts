import { getInspiTagPath, getInspiTags, toHashtag } from "./inspiTags";

describe("toHashtag", () => {
  it("writes labels as hashtags", () => {
    expect(toHashtag("Casual")).toBe("#Casual");
    expect(toHashtag("Between seasons")).toBe("#BetweenSeasons");
    expect(toHashtag("All-year")).toBe("#AllYear");
    expect(toHashtag("Été")).toBe("#Été");
  });
});

describe("getInspiTagPath", () => {
  it("links to the Inspi page filtered on the tag", () => {
    expect(getInspiTagPath("category", "L5")).toBe("/inspi?category=L5");
    expect(getInspiTagPath("season", "S1")).toBe("/inspi?season=S1");
  });
});

describe("getInspiTags", () => {
  it("returns the category and season tags", () => {
    expect(getInspiTags({ category: "L5", season: "S3" }, "en")).toEqual([
      {
        type: "category",
        code: "L5",
        label: "#Casual",
        to: "/inspi?category=L5",
      },
      {
        type: "season",
        code: "S3",
        label: "#BetweenSeasons",
        to: "/inspi?season=S3",
      },
    ]);
  });

  it("skips missing and unknown tags", () => {
    expect(getInspiTags({ category: null, season: "nope" }, "en")).toEqual([]);
  });
});
