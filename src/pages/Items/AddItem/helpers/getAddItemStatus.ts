import { normalizeLink } from "@helpers/normalizeLink";

export interface AddItemStatusInput {
  /** The picture is uploaded */
  hasPicture: boolean;
  /** The picture is being uploaded */
  isUploading?: boolean;
  title: string;
  category: string | null;
  link: string;
}

/** Whether the link field holds something that is not a valid web link */
export const isInvalidItemLink = (link: string): boolean =>
  link.trim().length > 0 && normalizeLink(link) === null;

/** Translation key of the message shown next to the submit button */
export const getAddItemStatusKey = ({
  hasPicture,
  isUploading = false,
  title,
  category,
  link,
}: AddItemStatusInput): string => {
  if (isUploading) return "addItem.uploading";
  const missing = [
    !hasPicture && "Picture",
    !title.trim() && "Title",
    !category && "Category",
  ].filter(Boolean);
  if (missing.length === 3) return "addItem.needEverything";
  if (missing.length > 1) return "addItem.needDetails";
  if (missing.length === 1) return `addItem.need${missing[0]}`;
  if (isInvalidItemLink(link)) return "addItem.invalidLink";
  return "addItem.ready";
};

/** An item needs a picture, a title and a category; its link must be valid */
export const canAddItem = (input: AddItemStatusInput): boolean =>
  getAddItemStatusKey(input) === "addItem.ready";
