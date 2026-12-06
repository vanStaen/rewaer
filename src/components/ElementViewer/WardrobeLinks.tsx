import React, { useEffect, useState } from "react";
import { Spin } from "antd";
import { useTranslation } from "react-i18next";
import { Link, To } from "react-router-dom";

import { LinkedElementThumb } from "@pages/Moodboard/LinkedElements/LinkedElementThumb";
import type {
  ElementTab,
  ProfileElement,
} from "@pages/Profile/ProfileGallery/ProfileGallery";
import { fetchWardrobeLinks } from "@pages/UserWardrobe/userWardrobeApi";

import "@pages/Moodboard/LinkedElements/LinkedElements.less";

interface WardrobeLinksProps {
  /** The look (its items are shown) or the item (its looks are shown) */
  element: ProfileElement;
  bucket: ElementTab;
  /** Owner of the look or item */
  userName: string;
  /** Where a tile of the other kind leads */
  linkTo: (bucket: ElementTab, id: ProfileElement["id"]) => To;
}

/**
 * In the viewer of a look or item of another user: the items the look is
 * made of, or the looks the item belongs to, as a strip of tiles.
 */
export const WardrobeLinks: React.FC<WardrobeLinksProps> = ({
  element,
  bucket,
  userName,
  linkTo,
}) => {
  const { t } = useTranslation();
  const [links, setLinks] = useState<ProfileElement[] | null>(null);
  const isLook = bucket === "looks";
  const otherBucket: ElementTab = isLook ? "items" : "looks";
  useEffect(() => {
    let isCurrent = true;
    setLinks(null);
    fetchWardrobeLinks(bucket, userName, element.id)
      .then((result) => {
        if (isCurrent) setLinks(result);
      })
      .catch((err) => {
        console.error(err);
        if (isCurrent) setLinks([]);
      });
    return () => {
      isCurrent = false;
    };
  }, [bucket, userName, element.id]);

  if (links && links.length === 0) return null;

  const heading = t(
    isLook ? "elementViewer.itemsOfLook" : "elementViewer.looksOfItem",
  );
  return (
    <section
      className="linkedElements__panel"
      aria-label={heading}
      data-testid="element-viewer-links"
    >
      <h3 className="linkedElements__heading">
        {heading}
        {links && (
          <span className="linkedElements__headingCount">{links.length}</span>
        )}
      </h3>
      {links === null ? (
        <Spin size="small" />
      ) : (
        <ul className="linkedElements__strip">
          {links.map((link) => {
            const title =
              link.title ||
              t(
                isLook
                  ? "inspirationLinks.untitledItem"
                  : "inspirationLinks.untitledLook",
              );
            return (
              <li key={link.id}>
                <Link
                  to={linkTo(otherBucket, link.id)}
                  className="linkedElements__tile"
                  aria-label={title}
                >
                  <LinkedElementThumb
                    kind={isLook ? "item" : "look"}
                    element={link}
                    className={`linkedElements__picture--${
                      isLook ? "item" : "look"
                    }`}
                  />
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
