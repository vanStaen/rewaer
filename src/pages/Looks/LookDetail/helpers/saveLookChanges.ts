import { Look, LookInput } from "@type/lookTypes";
import { itemsStore } from "@pages/Items/itemsStore";
import { looksStore } from "../../looksStore";
import { updateLook } from "../../lookApi";

export type LookChanges = LookInput & {
  active?: boolean;
  favorite?: boolean;
};

/**
 * Persist one or several fields of a look, then optimistically update the
 * selected look and flag the look list for a refresh.
 */
export const saveLookChanges = async (
  id: number | string,
  changes: LookChanges,
): Promise<void> => {
  if (Object.keys(changes).length === 0) return;

  await updateLook(id, changes as Record<string, unknown>);

  const selectedLook = looksStore.selectedLook;
  if (selectedLook && selectedLook.id === id) {
    const updatedLook = { ...selectedLook, ...changes } as unknown as Look;
    // Look without photo: refresh its patchwork cover right away
    if (changes.items) {
      updatedLook.itemMediaIds = changes.items
        .map(
          (itemId) =>
            itemsStore.items.find((item) => Number(item.id) === itemId)
              ?.mediaId,
        )
        .filter((mediaId): mediaId is string => Boolean(mediaId));
    }
    looksStore.setSelectedLook(updatedLook);
  }
  looksStore.setIsOutOfDate(true);
};
