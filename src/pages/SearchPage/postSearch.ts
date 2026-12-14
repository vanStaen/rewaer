import { apiRequest } from "@helpers/api";

export interface SearchOwner {
  id: number | string;
  userName: string;
}

export interface SearchUser {
  id: number | string;
  userName: string;
  firstName: string | null;
  lastName: string | null;
  avatar: string | null;
}

export interface SearchItem {
  id: number | string;
  title: string;
  brand?: string | null;
  mediaId: string | null;
  category?: string | null;
  colors: string[] | null;
  pattern?: string | null;
  size?: string | null;
  active?: boolean;
  private?: boolean;
  sharedWith?: Array<number | string> | null;
  user?: SearchOwner | null;
}

export interface SearchLook {
  id: number | string;
  title: string;
  mediaId: string | null;
  itemMediaIds?: string[] | null;
  category?: string | null;
  season?: string | null;
  items: Array<number | string> | null;
  active?: boolean;
  private?: boolean;
  user?: SearchOwner | null;
}

export interface SearchResults {
  count: number;
  users: SearchUser[];
  items: SearchItem[];
  looks: SearchLook[];
}

/** Makes sure every list is defined, whatever the server sent back */
export const normalizeResults = (
  data: Partial<SearchResults>,
): SearchResults => {
  const users = data.users ?? [];
  const items = data.items ?? [];
  const looks = data.looks ?? [];
  return {
    count: users.length + items.length + looks.length,
    users,
    items,
    looks,
  };
};

/** Search as you type: titles, brands and names starting with the text */
export const postSearch = async (
  searchText: string,
): Promise<SearchResults> => {
  const response = await apiRequest(`/search/`, "POST", { searchText });
  return normalizeResults(await response.json());
};
