import { useEffect } from "react";
import { useParams } from "react-router-dom";

interface RoutedElementOptions<T> {
  elements: T[];
  isLoading: boolean;
  /** True while the elements are about to be fetched again */
  isOutOfDate?: boolean;
  /** Shows the detail view of the element, or the list when null */
  setSelected: (element: T | null) => void;
}

interface RoutedElement {
  /** The id of the URL, if any */
  id: string | undefined;
  /**
   * True while the element of the URL may still show up: the elements are
   * being (re)loaded, or the element was found but is not selected yet.
   * Pages show a loader instead of a 404 meanwhile, e.g. right after an
   * element was created and the list does not hold it yet.
   */
  isResolving: boolean;
}

/**
 * Keeps the selected element in sync with the URL: on a detail route
 * (e.g. /item/42) the element with that id is selected once the elements
 * are loaded, on the list route (no id) the selection is cleared.
 */
export function useRoutedElement<T extends { id: number | string }>({
  elements,
  isLoading,
  isOutOfDate = false,
  setSelected,
}: RoutedElementOptions<T>): RoutedElement {
  const { id } = useParams();
  const routedElement = id
    ? (elements.find((el) => String(el.id) === id) ?? null)
    : null;

  useEffect(() => {
    if (!id) {
      setSelected(null);
      return;
    }
    if (isLoading) return;
    setSelected(routedElement);
  }, [id, isLoading, routedElement]);

  const isResolving =
    Boolean(id) && (isLoading || isOutOfDate || routedElement !== null);

  return { id, isResolving };
}
