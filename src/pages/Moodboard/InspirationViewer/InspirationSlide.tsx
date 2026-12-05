import React, { useEffect } from "react";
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
  /** The picture could not be fetched (or is fetched again) */
  onBrokenChange?: (isBroken: boolean) => void;
}

/** The big picture of an inspiration, in the viewer */
export const InspirationSlide: React.FC<InspirationSlideProps> = ({
  inspiration,
  preload = false,
  onRatio,
  onBrokenChange,
}) => {
  const { t } = useTranslation();
  // The medium picture (already loaded by the moodboard) is shown at once,
  // then the original, sharp in full screen, once it is loaded
  const [mediumUrl, isMediumLoading, mediumError] = useMediaUrl(
    preload ? null : inspiration.mediaId,
    MOODBOARD_BUCKET,
    "m",
  );
  const [originalUrl, isOriginalLoading, originalError] = useMediaUrl(
    inspiration.mediaId,
    MOODBOARD_BUCKET,
    "o",
  );
  const mediaUrl = originalUrl ?? mediumUrl;
  const isLoading = isMediumLoading || isOriginalLoading;
  // Broken: neither picture could be fetched from the backend
  const isBroken =
    !preload && !mediaUrl && !isLoading && !!(mediumError || originalError);

  useEffect(() => {
    onBrokenChange?.(isBroken);
  }, [isBroken, onBrokenChange]);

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
