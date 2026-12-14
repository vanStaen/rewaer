import { useCallback, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

type ViewerId = number | string;

/**
 * The element open in the full screen viewer, kept in the URL
 * (?inspiration=<id> by default, or ?look=<id>, ?item=<id>…): shareable,
 * and the back button closes it.
 */
export const useViewerParam = (param = "inspiration") => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const openId = searchParams.get(param);

  // The viewer was opened from this page (not from a link): closing it
  // goes back in the history, so the back button does not open it again
  const openedHere = useRef(false);
  useEffect(() => {
    if (!openId) openedHere.current = false;
  }, [openId]);

  const open = useCallback(
    (element: { id: ViewerId }) => {
      openedHere.current = true;
      setSearchParams((prev) => {
        const params = new URLSearchParams(prev);
        params.set(param, String(element.id));
        return params;
      });
    },
    [param, setSearchParams],
  );

  /** Shows another element in the open viewer */
  const show = useCallback(
    (id: ViewerId) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          params.set(param, String(id));
          return params;
        },
        { replace: true },
      );
    },
    [param, setSearchParams],
  );

  const close = useCallback(() => {
    if (openedHere.current) {
      openedHere.current = false;
      navigate(-1);
      return;
    }
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev);
        params.delete(param);
        return params;
      },
      { replace: true },
    );
  }, [navigate, param, setSearchParams]);

  return { openId, open, show, close };
};
