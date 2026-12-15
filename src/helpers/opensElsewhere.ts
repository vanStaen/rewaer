import { MouseEvent } from "react";

/**
 * A click that asks for a new tab or window (middle click, or a modifier
 * key): the link should then keep its default behaviour
 */
export const opensElsewhere = (event: MouseEvent) =>
  event.button !== 0 ||
  event.metaKey ||
  event.ctrlKey ||
  event.shiftKey ||
  event.altKey;
