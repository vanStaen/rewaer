import { apiJson } from "@helpers/api";
import { Look } from "@type/lookTypes";
import { LookSuggestion, LookSuggestionInput } from "@type/lookSuggestionTypes";

/** The looks visitors created for the user, waiting for their validation */
export const fetchPendingSuggestions = () =>
  apiJson<LookSuggestion[]>("/look/suggestion");

/** The looks the user created for another user, and their status */
export const fetchSentSuggestions = (userName: string) =>
  apiJson<LookSuggestion[]>(
    `/look/suggestion/sent/${encodeURIComponent(userName)}`,
  );

/** Creates a look for another user: it waits for their validation */
export const postSuggestion = (input: LookSuggestionInput) =>
  apiJson<LookSuggestion>("/look/suggestion", "POST", input);

/**
 * Accepts a look created for the user: it becomes one of their looks,
 * public or private.
 */
export const acceptSuggestion = (id: string, isPrivate: boolean) =>
  apiJson<Look>(`/look/suggestion/${encodeURIComponent(id)}/accept`, "POST", {
    private: isPrivate,
  });

/** Hides, for good, an accepted look the user created for another user */
export const hideSentSuggestion = (id: string) =>
  apiJson(`/look/suggestion/${encodeURIComponent(id)}/hide`, "POST");

/** Declines a look created for the user */
export const declineSuggestion = (id: string) =>
  apiJson(`/look/suggestion/${encodeURIComponent(id)}/decline`, "POST");
