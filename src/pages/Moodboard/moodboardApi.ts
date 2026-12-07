import { apiJson } from "@helpers/api";
import {
  Inspiration,
  InspirationComment,
  InspirationInput,
  LookRepost,
} from "@type/inspirationTypes";

/** The moodboard of the user: theirs and the ones visitors sent them */
export const fetchMoodboard = () => apiJson<Inspiration[]>("/inspiration");

/**
 * The moodboard of another user, as the user may see it: its public
 * inspirations
 */
export const fetchUserMoodboard = (userName: string) =>
  apiJson<Inspiration[]>(`/inspiration/user/${encodeURIComponent(userName)}`);

/**
 * Reposts an inspiration of another user's moodboard on the user's own,
 * with a reference to the original
 */
export const repostInspiration = (id: number | string) =>
  apiJson<Inspiration>(`/inspiration/${encodeURIComponent(id)}/repost`, "POST");

/**
 * Saves a look of another user on the user's own moodboard: a new
 * inspiration with a copy of its picture, with a reference to the look
 */
export const saveLookToMoodboard = (lookId: number | string) =>
  apiJson<Inspiration>(
    `/inspiration/look/${encodeURIComponent(lookId)}`,
    "POST",
  );

/** Who reposted a look of the user on their moodboard, newest first */
export const fetchLookReposts = (lookId: number | string) =>
  apiJson<LookRepost[]>(
    `/inspiration/look/${encodeURIComponent(lookId)}/reposts`,
  );

/** Ids of the looks of other users the user saved on their moodboard */
export const fetchSavedLookIds = () =>
  apiJson<string[]>("/inspiration/saved-looks");

/**
 * Adds an inspiration: to the user's own moodboard, or to the moodboard of
 * `input.userId` (then private at first, the user is notified).
 */
export const addInspiration = (input: InspirationInput) =>
  apiJson<Inspiration>("/inspiration", "POST", input);

/**
 * Partially updates an inspiration: only the fields given change. A new
 * `mediaId` is an edit of its picture (or the original back)
 */
export const updateInspiration = (
  id: number | string,
  changes: Partial<Omit<InspirationInput, "userId">>,
) =>
  apiJson<Inspiration>(
    `/inspiration/${encodeURIComponent(id)}`,
    "PATCH",
    changes,
  );

/** Deletes an inspiration and its picture */
export const deleteInspiration = (id: number | string) =>
  apiJson(`/inspiration/${encodeURIComponent(id)}`, "DELETE");

const commentsPath = (id: number | string) =>
  `/inspiration/${encodeURIComponent(id)}/comment`;

/** The comments of an inspiration, oldest first */
export const fetchComments = (inspirationId: number | string) =>
  apiJson<InspirationComment[]>(commentsPath(inspirationId));

/** Comments an inspiration */
export const addComment = (inspirationId: number | string, text: string) =>
  apiJson<InspirationComment>(commentsPath(inspirationId), "POST", { text });

/** Deletes a comment (its author, or the owner of the moodboard) */
export const deleteComment = (
  inspirationId: number | string,
  commentId: number | string,
) =>
  apiJson(
    `${commentsPath(inspirationId)}/${encodeURIComponent(commentId)}`,
    "DELETE",
  );
