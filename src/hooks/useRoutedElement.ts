import { useEffect } from "react";
import { useParams } from "react-router-dom";

interface RoutedElementOptions<T> {
  elements: T[];
  isLoading: boolean;
  /** Shows the detail view of the element, or the list when null */
  setSelected: (element: T | null) => void;
}

/**
 * Keeps the selected element in sync with the URL: on a detail route
 * (e.g. /item/42) the element with that id is selected once the elements
 * are loaded, on the list route (no id) the selection is cleared.
 * Returns the id of the URL, if any.
 */
export function useRoutedElement<T extends { id: number | string }>({
  elements,
  isLoading,
  setSelected,
}: RoutedElementOptions<T>): string | undefined {
  const { id } = useParams();

  useEffect(() => {
    if (!id) {
      setSelected(null);
      return;
    }
    if (isLoading) return;
    setSelected(elements.find((el) => String(el.id) === id) ?? null);
  }, [id, isLoading, elements]);

  return id;
}
