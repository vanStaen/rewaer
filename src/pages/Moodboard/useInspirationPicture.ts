import { usePendingPicture } from "@helpers/picture/usePendingPicture";
import { MOODBOARD_BUCKET } from "@type/inspirationTypes";

/**
 * Picture of an inspiration being added, uploaded to the moodboard bucket
 * (in the folder of the uploader). See usePendingPicture.
 */
export const useInspirationPicture = () => usePendingPicture(MOODBOARD_BUCKET);
