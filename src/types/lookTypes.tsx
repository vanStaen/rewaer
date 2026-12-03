import { User } from "./userTypes";
import { Item } from "./itemTypes";

export interface Look {
  id: number | string;
  title: string;
  category: string | null;
  season?: string;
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
  createdAt: string;
  user: User;
  items?: Item[];
}

export interface LookInput {
  title?: string;
  category?: string | null;
  season?: string;
  mediaId?: string;
  originalMediaId?: string;
  private?: boolean;
  items?: number[];
}

export interface getLooksGraphQLResponse {
  data: {
    getLooks: Look[];
  };
}
