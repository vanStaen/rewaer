import { apiRequest } from "@helpers/api";
import { SearchResults } from "./postSearch";

export const postSearchMore = async (
  searchText: string,
): Promise<SearchResults | null> => {
  const response = await apiRequest(`/search/more/`, "POST", { searchText });
  return response.json();
};
