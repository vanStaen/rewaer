import { getSafeInspirationLink } from "../../helpers/inspirationLink";

export interface AddInspirationStatusInput {
  /** The picture is uploaded */
  hasPicture: boolean;
  link: string;
  /** The picture is being uploaded */
  isUploading?: boolean;
}

/** Whether the link field holds something that is not a valid web link */
export const isInvalidInspirationLink = (link: string): boolean =>
  link.trim().length > 0 && getSafeInspirationLink(link) === null;

/** An inspiration needs a picture; its link is optional but must be valid */
export const canAddInspiration = ({
  hasPicture,
  link,
  isUploading = false,
}: AddInspirationStatusInput): boolean =>
  hasPicture && !isUploading && !isInvalidInspirationLink(link);

/** Translation key of the message shown next to the submit button */
export const getAddInspirationStatusKey = (
  input: AddInspirationStatusInput,
): string => {
  if (input.isUploading) return "addInspiration.uploading";
  if (!input.hasPicture) return "addInspiration.needPicture";
  if (isInvalidInspirationLink(input.link)) return "addInspiration.invalidLink";
  return "addInspiration.ready";
};
