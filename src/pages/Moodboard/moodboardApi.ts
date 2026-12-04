import { apiJson } from "@helpers/api";
import { Inspiration, InspirationInput } from "@type/inspirationTypes";

/** The moodboard of the user: theirs and the ones visitors sent them */
export const fetchMoodboard = () => apiJson<Inspiration[]>("/inspiration");

/**
 * Adds an inspiration: to the user's own moodboard, or to the moodboard of
 * `input.userId` (then always private, the user is notified).
 */
export const addInspiration = (input: InspirationInput) =>
  apiJson<Inspiration>("/inspiration", "POST", input);

/** Partially updates an inspiration: only the fields given change */
export const updateInspiration = (
  id: number | string,
  changes: Partial<Omit<InspirationInput, "mediaId" | "userId">>,
) =>
  apiJson<Inspiration>(
    `/inspiration/${encodeURIComponent(id)}`,
    "PATCH",
    changes,
  );

/** Deletes an inspiration and its picture */
export const deleteInspiration = (id: number | string) =>
  apiJson(`/inspiration/${encodeURIComponent(id)}`, "DELETE");
