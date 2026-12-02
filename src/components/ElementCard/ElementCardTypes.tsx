import { Item } from "@type/itemTypes";
import { Look } from "@type/lookTypes";

export interface ElementCardProps {
  element: Item | Look;
  type: "items" | "looks";
  showDetailView: (element: Item | Look) => void;
}

