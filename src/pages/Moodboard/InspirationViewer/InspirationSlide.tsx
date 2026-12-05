import React, { useEffect, useState } from "react";
import { Spin } from "antd";
import { BulbOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { useMediaUrl } from "@hooks/useMediaUrl";
import { Inspiration, MOODBOARD_BUCKET } from "@type/inspirationTypes";

interface InspirationSlideProps {
  inspiration: Inspiration;
  /** Close to the shown slide: its picture is loaded */
  isNear: boolean;
  /** The picture is shown (and has its size) */
  onLoad?: () => void;
}

/** The picture of an inspiration in the carousel of the viewer */
export const InspirationSlide: React.FC<InspirationSlideProps> = ({
  inspiration,
  isNear,
  onLoad,
}) => {
  const { t } = useTranslation();
  // Once near, the picture stays loaded
  const [shouldLoad, setShouldLoad] = useState(isNear);
  useEffect(() => {
    if (isNear) setShouldLoad(true);
  }, [isNear]);
  const [mediaUrl, isLoading] = useMediaUrl(
    shouldLoad ? inspiration.mediaId : null,
    MOODBOARD_BUCKET,
    "b",
  );

  if (mediaUrl) {
    return (
      <img
        src={mediaUrl}
        alt={inspiration.text?.trim() || t("addInspiration.pictureAlt")}
        className="inspirationViewer__image"
        draggable={false}
        onLoad={onLoad}
      />
    );
  }
  return (
    <div className="inspirationViewer__placeholder">
      {isLoading || !shouldLoad ? (
        <Spin />
      ) : (
        <BulbOutlined className="inspirationViewer__placeholderIcon" />
      )}
    </div>
  );
};
