import { Look, getLooksGraphQLResponse } from "@type/lookTypes";
import { graphqlRequest } from "@helpers/api";

export async function fetchLooks(): Promise<Look[]> {
  const data = await graphqlRequest<getLooksGraphQLResponse>(`
      {
        getLooks {
          id,
          title,
          category,
          season,
          items,
          active,
          favorite,
          private,
          likes,
          dislikes,
          createdAt,
          mediaId,
          originalMediaId,
          itemMediaIds,
          user {
              id,
          }
        }
      }
      `);
  return data.data.getLooks;
}
