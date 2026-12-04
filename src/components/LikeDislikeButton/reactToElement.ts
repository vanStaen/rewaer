import { apiJson } from "@helpers/api";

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
export const reactToElement = (
  type: "look" | "item",
  id: number | string,
  reaction: Reaction,
): Promise<Reactions> =>
  apiJson<Reactions>(`/${type}/${encodeURIComponent(id)}/reaction`, "PUT", {
    reaction,
  });
