import { Item, getItemsGraphQLResponse } from "@type/itemTypes";
import { getGraphqlData, graphqlRequest } from "@helpers/api";

export async function fetchItems(): Promise<Item[]> {
  const data = await graphqlRequest<getItemsGraphQLResponse>(`
      {
        getItems {
          id,
          title,
          notes,
          location,
          link,
          category,
          colors,
          pattern,
          size,
          brand,
          material,
          active,
          favorite,
          private,
          sharedWith,
          likes,
          status,
          dislikes,
          createdAt,
          mediaId,
          originalMediaId,
          user {
              id,
              avatar,
              userName,
          }
        }
      }
      `);
  return getGraphqlData<Item[]>(data, "getItems");
}
