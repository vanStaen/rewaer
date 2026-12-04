import { Inspiration } from "@type/inspirationTypes";

export interface PlaceholderInspiration extends Inspiration {
  /** Height ratio of the picture, to mimic a mix of picture formats */
  ratio: number;
}

// UI placeholder: no backend yet, these stand in for uploaded inspirations
export const PLACEHOLDER_INSPIRATIONS: PlaceholderInspiration[] = [
  {
    id: 1,
    private: false,
    source: "mine",
    ratio: 1.33,
    category: "L5",
    season: "S1",
    text: "Linen shirt tucked in, rolled sleeves.",
    link: "https://www.example.com/summer-linen",
  },
  {
    id: 2,
    private: false,
    source: "visitors",
    ratio: 1,
    category: "L2",
    season: "S2",
  },
  {
    id: 3,
    private: true,
    source: "mine",
    ratio: 1.5,
    category: "L3",
    season: "S4",
    text: "Monochrome, one accent colour.",
  },
  {
    id: 4,
    private: false,
    source: "visitors",
    ratio: 1.25,
    category: "L6",
    season: "S3",
    link: "https://example.com/layering",
  },
  {
    id: 5,
    private: true,
    source: "mine",
    ratio: 1,
    category: "L1",
    season: null,
  },
  {
    id: 6,
    private: true,
    source: "visitors",
    ratio: 1.4,
    category: "L4",
    season: "S2",
    text: "Would look great with your grey coat!",
    link: "https://example.com/coat",
  },
  {
    id: 7,
    private: false,
    source: "mine",
    ratio: 1.2,
    category: null,
    season: "S1",
  },
  {
    id: 8,
    private: false,
    source: "visitors",
    ratio: 1.33,
    category: "L5",
    season: "S3",
    text: "Oversized knit and wide trousers.",
  },
];
