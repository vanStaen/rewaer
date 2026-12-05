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
  // Inspirations sent by visitors start private; the owner can make them
  // public, like their own.
  private: boolean;
  /** Path of the picture in the moodboard bucket */
  mediaId?: string;
  /** The picture as first added, while the picture is edited */
  originalMediaId?: string | null;
  // Same tags as looks: codes from lib/data/categories (lookCategory) and seasons
  category: string | null;
  season: string | null;
  // Optional text and link attached to the inspiration
  text?: string | null;
  link?: string | null;
  /** Number of comments on the inspiration */
  commentCount?: number;
  createdAt?: number;
}

/**
 * A comment on an inspiration, by the owner of the moodboard or by the
 * visitor who sent the inspiration
 */
export interface InspirationComment {
  id: number | string;
  inspirationId: number | string;
  authorId: number | string;
  author?: UserSummary | null;
  text: string;
  createdAt?: number;
}

/** Longest comment the API accepts */
export const COMMENT_MAX_LENGTH = 1000;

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
