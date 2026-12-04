import { getSafeInspirationLink } from "../../helpers/inspirationLink";

export interface AddInspirationStatusInput {
  hasPicture: boolean;
  link: string;
}

/** Whether the link field holds something that is not a valid web link */
export const isInvalidInspirationLink = (link: string): boolean =>
  link.trim().length > 0 && getSafeInspirationLink(link) === null;

/** An inspiration needs a picture or a valid link */
export const canAddInspiration = ({
  hasPicture,
  link,
}: AddInspirationStatusInput): boolean =>
  !isInvalidInspirationLink(link) &&
  (hasPicture || getSafeInspirationLink(link) !== null);

/** Translation key of the message shown next to the submit button */
export const getAddInspirationStatusKey = (
  input: AddInspirationStatusInput,
): string => {
  if (isInvalidInspirationLink(input.link)) return "addInspiration.invalidLink";
  if (canAddInspiration(input)) return "addInspiration.ready";
  return "addInspiration.needPictureOrLink";
};
