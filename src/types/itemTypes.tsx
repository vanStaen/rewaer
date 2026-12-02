import { User } from "./userTypes";

export interface Item {
  id: number | string;
  title: string;
  brand: string | null;
  material?: string | null;
  category: string | null;
  colors: string[];
  pattern: string | null;
  active: boolean;
  favorite: boolean;
  private: boolean;
  mediaId: string;
  originalMediaId: string | null;
  likes: string[];
  dislikes: string[];
  createdAt: string;
  user: User;
  size: string | null;
  status?: string | null;
  notes?: string | null;
  location?: string | null;
  link?: string | null;
  sharedWith?: number[] | null;
}

export interface getItemsGraphQLResponse {
  data: {
    getItems: Item[];
  };
}

export interface ItemInput {
  title?: string;
  mediaId?: string;
  originalMediaId?: string;
  category?: string;
  notes?: string;
  location?: string;
  link?: string;
  size?: string;
  colors?: string[];
  pattern?: string;
  brand?: string;
  material?: string;
  active?: boolean;
  status?: string;
  favorite?: boolean;
  private?: boolean;
  sharedWith?: number[];
  likes?: number[];
  dislikes?: number[];
}
