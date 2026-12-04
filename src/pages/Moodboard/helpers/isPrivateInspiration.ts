import { Inspiration } from "@type/inspirationTypes";

/**
 * Visitors can only post private inspirations: only the owner of the
 * moodboard sees them. The user's own inspirations follow their private flag.
 */
export const isPrivateInspiration = (
  inspiration: Pick<Inspiration, "source" | "private">,
): boolean => inspiration.source === "visitors" || inspiration.private;
