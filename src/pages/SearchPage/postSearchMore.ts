import { apiRequest } from "@helpers/api";
import { SearchResults, normalizeResults } from "./postSearch";

/** Full search: titles, brands and names containing the text anywhere */
export const postSearchMore = async (
  searchText: string,
): Promise<SearchResults> => {
  const response = await apiRequest(`/search/more/`, "POST", { searchText });
  return normalizeResults(await response.json());
};
