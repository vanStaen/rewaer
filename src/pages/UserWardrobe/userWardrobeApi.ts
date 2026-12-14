import { apiJson } from "@helpers/api";
import { ProfileElement } from "@pages/Profile/ProfileGallery/ProfileGallery";

/** The kinds of elements a user shows on their public pages */
export type WardrobeKind = "items" | "looks";

/** API path of each kind */
const API_PATH: Record<WardrobeKind, string> = {
  items: "/item",
  looks: "/look",
};

/**
 * The public items or looks of another user, as the user may see them.
 * Not found if one of the two users blocked the other.
 */
export const fetchUserWardrobe = (kind: WardrobeKind, userName: string) =>
  apiJson<ProfileElement[]>(
    `${API_PATH[kind]}/user/${encodeURIComponent(userName)}`,
  );

/**
 * The other side of a look or item of another user, as the user may see
 * it: the items of a look, or the looks an item belongs to.
 */
export const fetchWardrobeLinks = (
  kind: WardrobeKind,
  userName: string,
  id: ProfileElement["id"],
) =>
  apiJson<ProfileElement[]>(
    `${API_PATH[kind]}/user/${encodeURIComponent(userName)}/${encodeURIComponent(
      String(id),
    )}/${kind === "looks" ? "items" : "looks"}`,
  );
