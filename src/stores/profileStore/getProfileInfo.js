import { getGraphqlData, graphqlRequest } from "@helpers/api";

export const getProfileInfo = async (username) => {
  const data = await graphqlRequest(
    `
        query ($userName: String) {
            getProfileByName(userName: $userName) {
              id,
              firstName,
              lastName,
              avatar,
              gender,
              friends {
                id,
                userName,
                avatar,
              },
              followers {
                id,
                userName,
                avatar,
              },
              followed {
                id,
                userName,
                avatar,
              },
              lastActive,
              profilSettings,
              items {
                id,
                title,
                mediaId,
                likes, 
                dislikes,
              },
              looks {
                id,
                title,
                mediaId,
                itemMediaIds,
                likes, 
                dislikes,
              }
            }
          }
          `,
    { userName: username },
  );
  return getGraphqlData(data, "getProfileByName");
};
