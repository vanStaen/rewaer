import { Item } from "@type/itemTypes";
import { findBrokenPictures } from "./findBrokenPictures";

const items = [
  { id: 1, mediaId: "ok-1" },
  { id: 2, mediaId: "broken" },
  { id: 3, mediaId: "" },
  { id: 4, mediaId: "ok-2" },
] as Item[];

const check = jest.fn(async (mediaId: string | null | undefined) =>
  Boolean(mediaId && mediaId.startsWith("ok")),
);

describe("findBrokenPictures", () => {
  it("returns the items whose picture cannot be loaded, in order", async () => {
    const onProgress = jest.fn();
    const ids = await findBrokenPictures(items, {
      check,
      onProgress,
      concurrency: 2,
    });
    expect(ids).toEqual(["2", "3"]);
    expect(check).toHaveBeenCalledTimes(4);
    expect(onProgress).toHaveBeenLastCalledWith(4, 4);
  });

  it("stops checking once cancelled", async () => {
    check.mockClear();
    let cancelled = false;
    await findBrokenPictures(items, {
      concurrency: 1,
      check: async (mediaId) => {
        cancelled = true;
        return check(mediaId);
      },
      isCancelled: () => cancelled,
    });
    expect(check).toHaveBeenCalledTimes(1);
  });
});
