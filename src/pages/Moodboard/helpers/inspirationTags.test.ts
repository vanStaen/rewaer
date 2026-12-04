import {
  getInspirationTagPath,
  getInspirationTags,
  toHashtag,
} from "./inspirationTags";

describe("toHashtag", () => {
  it("writes labels as hashtags", () => {
    expect(toHashtag("Casual")).toBe("#Casual");
    expect(toHashtag("Between seasons")).toBe("#BetweenSeasons");
    expect(toHashtag("All-year")).toBe("#AllYear");
    expect(toHashtag("Été")).toBe("#Été");
  });
});

describe("getInspirationTagPath", () => {
  it("links to the Moodboard page filtered on the tag", () => {
    expect(getInspirationTagPath("category", "L5")).toBe(
      "/moodboard?category=L5",
    );
    expect(getInspirationTagPath("season", "S1")).toBe("/moodboard?season=S1");
  });
});

describe("getInspirationTags", () => {
  it("returns the category and season tags", () => {
    expect(getInspirationTags({ category: "L5", season: "S3" }, "en")).toEqual([
      {
        type: "category",
        code: "L5",
        label: "#Casual",
        to: "/moodboard?category=L5",
      },
      {
        type: "season",
        code: "S3",
        label: "#BetweenSeasons",
        to: "/moodboard?season=S3",
      },
    ]);
  });

  it("skips missing and unknown tags", () => {
    expect(
      getInspirationTags({ category: null, season: "nope" }, "en"),
    ).toEqual([]);
  });
});
