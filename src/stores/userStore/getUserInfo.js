import { graphqlRequest } from "@helpers/api";

export const getUserInfo = async () => {
  const data = await graphqlRequest(`
        {
            getUser {
              id,
              firstName,
              lastName,
              userName,
              email,
              avatar,
              emailSettings,
              profilSettings,
              language,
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
              archived,
              usernameChange,
            }
          }
          `);
  return data.data.getUser;
};
