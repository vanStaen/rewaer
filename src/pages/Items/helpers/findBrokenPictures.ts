import { getPictureUrl } from "@helpers/picture/getPictureUrl";
import { Item } from "@type/itemTypes";

const LOAD_TIMEOUT_MS = 15000;
const CONCURRENCY = 6;

/** Whether the thumbnail of the picture can be fetched and displayed */
export const loadsPicture = async (
  mediaId: string | null | undefined,
): Promise<boolean> => {
  if (!mediaId) return false;
  try {
    const url = await getPictureUrl(mediaId, "items", "t");
    if (!url) return false;
    return await new Promise<boolean>((resolve) => {
      const img = new window.Image();
      const timeout = setTimeout(() => resolve(false), LOAD_TIMEOUT_MS);
      img.onload = () => {
        clearTimeout(timeout);
        resolve(true);
      };
      img.onerror = () => {
        clearTimeout(timeout);
        resolve(false);
      };
      img.src = url;
    });
  } catch {
    return false;
  }
};

interface FindBrokenPicturesOptions {
  /** Called each time a picture has been checked */
  onProgress?: (done: number, total: number) => void;
  /** Stops checking when it returns true (e.g. the page was left) */
  isCancelled?: () => boolean;
  check?: (mediaId: string | null | undefined) => Promise<boolean>;
  concurrency?: number;
}

/**
 * Checks the pictures of the items, a few at a time, and resolves to the ids
 * of the items whose picture is missing or cannot be loaded, in the order of
 * the given items.
 */
export const findBrokenPictures = async (
  items: Item[],
  {
    onProgress,
    isCancelled = () => false,
    check = loadsPicture,
    concurrency = CONCURRENCY,
  }: FindBrokenPicturesOptions = {},
): Promise<string[]> => {
  const broken = new Set<string>();
  let next = 0;
  let done = 0;
  onProgress?.(0, items.length);

  const worker = async () => {
    while (next < items.length && !isCancelled()) {
      const item = items[next];
      next += 1;
      if (!(await check(item.mediaId))) broken.add(String(item.id));
      done += 1;
      if (!isCancelled()) onProgress?.(done, items.length);
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, worker),
  );

  return items.map((item) => String(item.id)).filter((id) => broken.has(id));
};
