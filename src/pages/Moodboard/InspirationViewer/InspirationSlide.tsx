import React from "react";
import { Spin } from "antd";
import { BulbOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { useMediaUrl } from "@hooks/useMediaUrl";
import { Inspiration, MOODBOARD_BUCKET } from "@type/inspirationTypes";

interface InspirationSlideProps {
  inspiration: Inspiration;
  /** Only load the picture (the next or previous one), not show it */
  preload?: boolean;
  /** The picture is loaded: its width / height */
  onRatio?: (ratio: number) => void;
}

/** The big picture of an inspiration, in the viewer */
export const InspirationSlide: React.FC<InspirationSlideProps> = ({
  inspiration,
  preload = false,
  onRatio,
}) => {
  const { t } = useTranslation();
  const [mediaUrl, isLoading] = useMediaUrl(
    inspiration.mediaId,
    MOODBOARD_BUCKET,
    "b",
  );

  if (preload) return null;
  if (mediaUrl) {
    return (
      <img
        src={mediaUrl}
        alt={inspiration.text?.trim() || t("addInspiration.pictureAlt")}
        className="inspirationViewer__image"
        draggable={false}
        onLoad={(event) => {
          const { naturalWidth, naturalHeight } = event.currentTarget;
          if (naturalWidth && naturalHeight) {
            onRatio?.(naturalWidth / naturalHeight);
          }
        }}
        data-testid="inspiration-slide"
      />
    );
  }
  return (
    <div
      className="inspirationViewer__placeholder"
      data-testid="inspiration-slide"
    >
      {isLoading ? (
        <Spin />
      ) : (
        <BulbOutlined className="inspirationViewer__placeholderIcon" />
      )}
    </div>
  );
};
