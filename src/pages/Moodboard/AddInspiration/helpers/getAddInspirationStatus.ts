import { getSafeInspirationLink } from "../../helpers/inspirationLink";

export interface AddInspirationStatusInput {
  hasPicture: boolean;
  link: string;
}

/** Whether the link field holds something that is not a valid web link */
export const isInvalidInspirationLink = (link: string): boolean =>
  link.trim().length > 0 && getSafeInspirationLink(link) === null;

/** An inspiration needs a picture; its link is optional but must be valid */
export const canAddInspiration = ({
  hasPicture,
  link,
}: AddInspirationStatusInput): boolean =>
  hasPicture && !isInvalidInspirationLink(link);

/** Translation key of the message shown next to the submit button */
export const getAddInspirationStatusKey = (
  input: AddInspirationStatusInput,
): string => {
  if (!input.hasPicture) return "addInspiration.needPicture";
  if (isInvalidInspirationLink(input.link)) return "addInspiration.invalidLink";
  return "addInspiration.ready";
};
