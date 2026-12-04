import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";

interface DeepLinkOptions<T> {
  elements: T[];
  isLoading: boolean;
  /** Opens the detail view of the element */
  select: (element: T) => void;
  /** Path of the list page, the URL is replaced with it once handled */
  basePath: string;
}

/**
 * Opens the detail view of the element whose id is in the URL
 * (e.g. /looks/42), once the elements are loaded. The URL is then
 * replaced with the list path, as the detail view is driven by the store.
 */
export function useDeepLinkedElement<T extends { id: number | string }>({
  elements,
  isLoading,
  select,
  basePath,
}: DeepLinkOptions<T>): void {
  const { id } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    if (!id || isLoading) return;
    const element = elements.find((el) => String(el.id) === id);
    if (element) select(element);
    navigate(basePath, { replace: true });
  }, [id, isLoading, elements]);
}
