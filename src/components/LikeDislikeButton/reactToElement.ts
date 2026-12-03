import { graphqlRequest } from "@helpers/api";

export type Reaction = "like" | "dislike" | null;

export interface Reactions {
  likes: number[];
  dislikes: number[];
}

/**
 * Sets the reaction of the logged-in user on a look or item (null removes
 * it). The server only adds or removes the id of the user, and returns the
 * up to date likes and dislikes.
 */
export const reactToElement = async (
  type: "look" | "item",
  id: number | string,
  reaction: Reaction,
): Promise<Reactions> => {
  const mutation = type === "look" ? "reactLook" : "reactItem";
  const idName = type === "look" ? "lookId" : "itemId";
  const response = await graphqlRequest(
    `mutation ($id: ID!, $reaction: String) {
      ${mutation}(${idName}: $id, reaction: $reaction) { likes, dislikes }
    }`,
    { id, reaction },
  );
  const reactions = response?.data?.[mutation];
  if (!reactions) {
    throw new Error(response?.errors?.[0]?.message ?? "Reaction failed");
  }
  return reactions;
};
