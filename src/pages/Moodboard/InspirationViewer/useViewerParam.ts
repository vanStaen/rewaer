import { useCallback, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { Inspiration } from "@type/inspirationTypes";

const PARAM = "inspiration";

/**
 * The inspiration open in the full screen viewer, kept in the URL
 * (?inspiration=<id>): shareable, and the back button closes it.
 */
export const useViewerParam = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const openId = searchParams.get(PARAM);

  // The viewer was opened from this page (not from a link): closing it
  // goes back in the history, so the back button does not open it again
  const openedHere = useRef(false);
  useEffect(() => {
    if (!openId) openedHere.current = false;
  }, [openId]);

  const open = useCallback(
    (inspiration: Inspiration) => {
      openedHere.current = true;
      setSearchParams((prev) => {
        const params = new URLSearchParams(prev);
        params.set(PARAM, String(inspiration.id));
        return params;
      });
    },
    [setSearchParams],
  );

  /** Shows another inspiration in the open viewer */
  const show = useCallback(
    (id: Inspiration["id"]) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          params.set(PARAM, String(id));
          return params;
        },
        { replace: true },
      );
    },
    [setSearchParams],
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
        params.delete(PARAM);
        return params;
      },
      { replace: true },
    );
  }, [navigate, setSearchParams]);

  return { openId, open, show, close };
};
