import { graphqlRequest } from "@helpers/api";

export const getUserAvatarFromId = async (id) => {
  const data = await graphqlRequest(
    `query ($id: ID!) {
      getProfileById(id: $id) {
        avatar,
        userName,
      }
    }`,
    { id: String(id) },
  );
  return data.data.getProfileById;
};
