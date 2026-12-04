export type InspirationSource = "mine" | "visitors";

export interface Inspiration {
  id: number | string;
  source: InspirationSource;
  // Same tags as looks: codes from lib/data/categories (lookCategory) and seasons
  category: string | null;
  season: string | null;
  // Optional text and link attached to the inspiration
  text?: string | null;
  link?: string | null;
}
