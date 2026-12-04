export type InspirationSource = "mine" | "visitors";

export interface Inspiration {
  id: number | string;
  source: InspirationSource;
  // Private inspirations are only shown to the owner of the moodboard.
  // Visitors can only post private inspirations (see isPrivateInspiration).
  private: boolean;
  // Same tags as looks: codes from lib/data/categories (lookCategory) and seasons
  category: string | null;
  season: string | null;
  // Optional text and link attached to the inspiration
  text?: string | null;
  link?: string | null;
}
