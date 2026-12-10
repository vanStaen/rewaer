const GOOGLE_LENS_URL = "https://lens.google.com/uploadbyurl";

/** Google Lens reverse image search for a publicly reachable picture URL */
export const getImageSearchUrl = (pictureUrl: string): string =>
  `${GOOGLE_LENS_URL}?url=${encodeURIComponent(pictureUrl)}`;
