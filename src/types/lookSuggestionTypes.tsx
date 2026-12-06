import { Item } from "./itemTypes";

/** Where a look created for someone else stands in its moderation */
export type LookSuggestionStatus = "pending" | "accepted" | "declined";

interface UserSummary {
  id: string;
  userName: string;
  avatar: string | null;
}

/**
 * A look a visitor (the stylist) created for a user, out of the items of
 * that user: it waits for the user to validate it.
 */
export interface LookSuggestion {
  id: string;
  title: string;
  category: string | null;
  season: string | null;
  /** A note of the stylist for the user */
  note: string | null;
  status: LookSuggestionStatus;
  /** The look it became, once accepted */
  lookId: string | null;
  createdAt: number;
  stylist: UserSummary | null;
  /** The items of the user it is made of (those still in their wardrobe) */
  items: Item[];
}

export interface LookSuggestionInput {
  /** The user the look is created for */
  userName: string;
  title: string;
  items: number[];
  category?: string | null;
  season?: string | null;
  note?: string | null;
}
