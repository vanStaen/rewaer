import { apiRequest } from "@helpers/api";

export interface SearchResults {
  count: number;
  users: Array<{
    id: string;
    userName: string;
    firstName: string;
    lastName: string;
    avatar: string;
  }>;
  items: Array<{
    id: string;
    title: string;
    brand?: string;
    mediaId: string;
    colors: string[];
    pattern?: string;
  }>;
  looks: Array<{
    id: string;
    title: string;
    mediaId: string;
    category?: string;
    season?: string;
    items: any[];
  }>;
}

export const postSearch = async (
  searchText: string,
): Promise<SearchResults | null> => {
  const response = await apiRequest(`/search/`, "POST", { searchText });
  return response.json();
};
