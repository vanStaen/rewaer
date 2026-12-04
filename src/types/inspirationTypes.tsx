import { User } from "./userTypes";

/** Public card of a user, as the API sends it */
export interface UserSummary extends User {
  avatar?: string | null;
}

export type InspirationSource = "mine" | "visitors";

/** S3 bucket of the inspiration pictures (folders named after the uploader id) */
export const MOODBOARD_BUCKET = "moodboard";

export interface Inspiration {
  id: number | string;
  /** Owner of the moodboard */
  userId?: number | string;
  /** User who added it: the owner ("mine") or a visitor ("visitors") */
  uploaderId?: number | string;
  uploader?: UserSummary | null;
  source: InspirationSource;
  // Private inspirations are only shown to the owner of the moodboard.
  // Visitors can only post private inspirations (see isPrivateInspiration).
  private: boolean;
  /** Path of the picture in the moodboard bucket */
  mediaId?: string;
  // Same tags as looks: codes from lib/data/categories (lookCategory) and seasons
  category: string | null;
  season: string | null;
  // Optional text and link attached to the inspiration
  text?: string | null;
  link?: string | null;
  createdAt?: number;
}

/** What is sent to create an inspiration */
export interface InspirationInput {
  mediaId: string;
  /** Moodboard to add it to: the user's own when missing */
  userId?: number | string;
  category?: string | null;
  season?: string | null;
  text?: string | null;
  link?: string | null;
  private?: boolean;
}
