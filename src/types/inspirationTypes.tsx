import { User } from "./userTypes";

/** Public card of a user, as the API sends it */
export interface UserSummary extends User {
  avatar?: string | null;
}

export type InspirationSource = "mine" | "visitors";

/** S3 bucket of the inspiration pictures (folders named after the uploader id) */
export const MOODBOARD_BUCKET = "moodboard";

/** An item an inspiration is linked to, as the API sends it */
export interface LinkedItem {
  id: number | string;
  title?: string | null;
  mediaId?: string | null;
  category?: string | null;
}

/** A look an inspiration is linked to, as the API sends it */
export interface LinkedLook {
  id: number | string;
  title?: string | null;
  /** null for a look made of items: a patchwork of their pictures */
  mediaId?: string | null;
  itemMediaIds?: string[] | null;
}

/** The ids of the items and looks an inspiration is linked to */
export interface LinkedSelection {
  items: number[];
  looks: number[];
}

export interface Inspiration {
  id: number | string;
  /** Owner of the moodboard */
  userId?: number | string;
  /** User who added it: the owner ("mine") or a visitor ("visitors") */
  uploaderId: number | string;
  /** Always sent: only users with an account can add an inspiration */
  uploader: UserSummary;
  source: InspirationSource;
  // Private inspirations are only shown to the owner of the moodboard.
  // Inspirations sent by visitors start private; the owner can make them
  // public, like their own.
  private: boolean;
  /** Path of the picture in the moodboard bucket */
  mediaId?: string;
  /** The picture as first added, while the picture is edited */
  originalMediaId?: string | null;
  // Ids of the items and looks of the owner it is linked to, and their cards
  items?: number[];
  looks?: number[];
  linkedItems?: LinkedItem[];
  linkedLooks?: LinkedLook[];
  // Optional text and link attached to the inspiration
  text?: string | null;
  link?: string | null;
  /** Number of comments on the inspiration */
  commentCount?: number;
  /** A repost: the inspiration of another moodboard it was taken from */
  repostOf?: { id: number | string; user?: UserSummary | null } | null;
  /** Saved from a look of another user: that look and its owner */
  savedFromLook?: { id: number | string; user?: UserSummary | null } | null;
  /** On another user's moodboard: the viewer already reposted it */
  reposted?: boolean;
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

/** An inspiration saved from one's look, on the moodboard of `user` */
export interface LookRepost {
  id: number | string;
  private: boolean;
  user: UserSummary;
}

/** Longest comment the API accepts */
export const COMMENT_MAX_LENGTH = 1000;

/** What is sent to create an inspiration */
export interface InspirationInput {
  mediaId: string;
  /** Moodboard to add it to: the user's own when missing */
  userId?: number | string;
  /** Items and looks of the owner of the moodboard to link it to */
  items?: number[];
  looks?: number[];
  text?: string | null;
  link?: string | null;
  private?: boolean;
  /** On update: the new picture is a replacement, the new original */
  replaceOriginal?: boolean;
}
