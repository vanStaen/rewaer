import React, { useEffect, useState } from "react";
import { Spin } from "antd";
import { BulbOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { useMediaUrl } from "@hooks/useMediaUrl";
import { getUserMoodboardPath } from "@helpers/routes";
import { fetchUserMoodboard } from "@pages/Moodboard/moodboardApi";
import type { ProfileElement } from "@pages/Profile/ProfileGallery/ProfileGallery";
import { Inspiration, MOODBOARD_BUCKET } from "@type/inspirationTypes";

import "@pages/Moodboard/LinkedElements/LinkedElements.less";

/**
 * The moodboard of a user, as the logged-in user may see it: loaded once
 * per user, while `enabled`. null while it loads.
 */
export const useVisibleMoodboard = (userName: string, enabled: boolean) => {
  const [inspirations, setInspirations] = useState<Inspiration[] | null>(null);
  useEffect(() => {
    if (!enabled || !userName) return undefined;
    let isCurrent = true;
    setInspirations(null);
    fetchUserMoodboard(userName)
      .then((result) => {
        if (isCurrent) setInspirations(result ?? []);
      })
      .catch((err) => {
        console.error(err);
        if (isCurrent) setInspirations([]);
      });
    return () => {
      isCurrent = false;
    };
  }, [userName, enabled]);
  return inspirations;
};

/** The inspirations of a moodboard linked to an item */
export const getInspirationsOfItem = (
  inspirations: Inspiration[],
  itemId: ProfileElement["id"],
) =>
  inspirations.filter((inspiration) =>
    // Only the items the viewer may see are sent as linked
    (inspiration.linkedItems ?? []).some(
      (item) => String(item.id) === String(itemId),
    ),
  );

const InspirationThumb: React.FC<{ inspiration: Inspiration }> = ({
  inspiration,
}) => {
  const [mediaUrl, isLoading, error] = useMediaUrl(
    inspiration.mediaId,
    MOODBOARD_BUCKET,
    // The size of the moodboard cards: already loaded most of the time
    "m",
  );
  return (
    <span className="linkedElements__picture">
      {isLoading ? (
        <Spin size="small" />
      ) : error || !mediaUrl ? (
        <BulbOutlined className="linkedElements__fallback" />
      ) : (
        <img
          src={mediaUrl}
          alt=""
          loading="lazy"
          draggable={false}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      )}
    </span>
  );
};

interface InspirationLinksProps {
  /** The inspirations of the moodboard of the owner; null while loading */
  inspirations: Inspiration[] | null;
  itemId: ProfileElement["id"];
  /** Owner of the item and of the moodboard */
  userName: string;
}

/**
 * In the viewer of an item of another user: the inspirations of their
 * moodboard the item is linked to, as a strip of tiles that open them on
 * the moodboard. Nothing is shown when there is none.
 */
export const InspirationLinks: React.FC<InspirationLinksProps> = ({
  inspirations,
  itemId,
  userName,
}) => {
  const { t } = useTranslation();
  const linked = inspirations && getInspirationsOfItem(inspirations, itemId);
  if (linked && linked.length === 0) return null;

  const heading = t("elementViewer.inspirationsOfItem");
  return (
    <section
      className="linkedElements__panel"
      aria-label={heading}
      data-testid="element-viewer-inspirations"
    >
      <h3 className="linkedElements__heading">
        {heading}
        {linked && (
          <span className="linkedElements__headingCount">{linked.length}</span>
        )}
      </h3>
      {linked === null ? (
        <Spin size="small" />
      ) : (
        <ul className="linkedElements__strip">
          {linked.map((inspiration) => {
            const title =
              inspiration.text?.trim() ||
              t("elementViewer.untitledInspiration");
            return (
              <li key={inspiration.id}>
                <Link
                  to={{
                    pathname: getUserMoodboardPath(userName),
                    search: `?inspiration=${encodeURIComponent(
                      String(inspiration.id),
                    )}`,
                  }}
                  className="linkedElements__tile"
                  aria-label={title}
                >
                  <InspirationThumb inspiration={inspiration} />
                  <span
                    className="linkedElements__tileTitle"
                    aria-hidden="true"
                  >
                    {title}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};
