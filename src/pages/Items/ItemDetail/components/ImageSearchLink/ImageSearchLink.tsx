import React from "react";
import { SearchOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { useMediaUrl } from "@hooks/useMediaUrl";

import { getImageSearchUrl } from "../../helpers/getImageSearchUrl";

import "./ImageSearchLink.less";

interface ImageSearchLinkProps {
  mediaId?: string | null;
}

/** Discreet link to search the web (Google Lens) for the item picture */
export const ImageSearchLink: React.FC<ImageSearchLinkProps> = ({
  mediaId,
}) => {
  const { t } = useTranslation();
  // Same picture as the item photo, so the URL comes from the cache
  const [mediaUrl] = useMediaUrl(mediaId, "items", "m");

  if (!mediaUrl) return null;

  return (
    <div className="imageSearchLink">
      <a
        className="imageSearchLink__link"
        href={getImageSearchUrl(mediaUrl)}
        target="_blank"
        rel="noopener noreferrer nofollow"
      >
        <SearchOutlined aria-hidden="true" />
        {t("itemDetail.searchImageOnGoogle")}
      </a>
    </div>
  );
};
