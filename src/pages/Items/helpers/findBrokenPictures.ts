import { getPictureUrl } from "@helpers/picture/getPictureUrl";

const LOAD_TIMEOUT_MS = 15000;
const CONCURRENCY = 6;

/** Whether the thumbnail of the picture can be fetched and displayed */
export const loadsPicture = async (
  mediaId: string | null | undefined,
  bucket: string = "items",
): Promise<boolean> => {
  if (!mediaId) return false;
  try {
    const url = await getPictureUrl(mediaId, bucket, "t");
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
  /** Bucket of the pictures, "items" by default */
  bucket?: string;
}

/** Anything with a picture: an item, a look... */
interface WithPicture {
  id: number | string;
  mediaId: string | null | undefined;
}

/**
 * Checks the pictures of the items (or looks), a few at a time, and resolves
 * to the ids of the ones whose picture is missing or cannot be loaded, in the
 * order of the given items.
 */
export const findBrokenPictures = async (
  items: WithPicture[],
  {
    onProgress,
    isCancelled = () => false,
    bucket = "items",
    check = (mediaId) => loadsPicture(mediaId, bucket),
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
