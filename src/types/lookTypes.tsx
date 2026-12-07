import { User } from "./userTypes";
import { Item } from "./itemTypes";

export interface Look {
  id: number | string;
  title: string;
  category: string | null;
  season?: string | null;
  active: boolean;
  favorite: boolean;
  private: boolean;
  // null when the look was created from wardrobe items (no photo)
  mediaId: string | null;
  originalMediaId: string | null;
  // mediaIds of the items, provided for looks without photo (patchwork cover)
  itemMediaIds?: string[] | null;
  likes: number[];
  dislikes: number[];
  /** Number of moodboards the look was reposted on */
  repostCount?: number;
  createdAt: string;
  user: User;
  items?: Item[];
  /**
   * The user who created the look for its owner (a suggested look, accepted):
   * null when their account is gone, missing for one's own looks.
   */
  stylist?: { id: string; userName: string; avatar: string | null } | null;
  /** The note the stylist left the owner with the look */
  stylistNote?: string | null;
}

export interface LookInput {
  title?: string;
  category?: string | null;
  season?: string | null;
  mediaId?: string;
  originalMediaId?: string;
  private?: boolean;
  items?: number[];
}
