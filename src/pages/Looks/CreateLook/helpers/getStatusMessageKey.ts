export type CreateLookMode = "photo" | "items";

interface StatusInput {
  mode: CreateLookMode;
  hasPhoto: boolean;
  hasItems: boolean;
  hasTitle: boolean;
}

/** Translation key of the hint shown next to the "Create look" button */
export const getStatusMessageKey = ({
  mode,
  hasPhoto,
  hasItems,
  hasTitle,
}: StatusInput): string => {
  const hasVisual = mode === "photo" ? hasPhoto : hasItems;
  if (hasVisual && hasTitle) return "createLook.statusReady";
  if (hasVisual) return "createLook.statusMissingTitle";
  if (mode === "photo") {
    return hasTitle
      ? "createLook.statusMissingPhoto"
      : "createLook.statusMissingPhotoAndTitle";
  }
  return hasTitle
    ? "createLook.statusMissingItems"
    : "createLook.statusMissingItemsAndTitle";
};

export const canCreateLook = (input: StatusInput): boolean =>
  getStatusMessageKey(input) === "createLook.statusReady";
