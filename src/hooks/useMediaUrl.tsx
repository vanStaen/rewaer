import { useState, useEffect } from "react";
import { getPictureUrl } from "../helpers/picture/getPictureUrl";

export function useMediaUrl(
  mediaUrl: string | null | undefined,
  bucket: string,
  /** t: thumbnail, m: medium, b: blurred thumbnail, o: original */
  size: "t" | "m" | "b" | "o",
): [string | null, boolean, Error | boolean] {
  const [mediaS3Url, setMediaS3Url] = useState<string | null>(null);
  const [mediaLoading, setMediaLoading] = useState<boolean>(false);
  const [mediaError, setMediaError] = useState<Error | boolean>(false);

  useEffect(() => {
    let isMounted = true;
    async function fetchMedia(): Promise<void> {
      setMediaLoading(true);
      setMediaError(false);
      setMediaS3Url(null);
      try {
        if (mediaUrl) {
          const url = await getPictureUrl(mediaUrl, bucket, size);
          await new Promise<void>((resolve, reject) => {
            const img = new window.Image();
            img.src = url;
            img.onload = () => resolve();
            img.onerror = reject;
          });
          if (isMounted) setMediaS3Url(url);
        }
      } catch (e) {
        console.error(e);
        if (isMounted) setMediaError(e as Error);
      }
      if (isMounted) setMediaLoading(false);
    }
    fetchMedia();
    return () => {
      isMounted = false;
    };
  }, [mediaUrl, bucket, size]);

  return [mediaS3Url, mediaLoading, mediaError];
}
