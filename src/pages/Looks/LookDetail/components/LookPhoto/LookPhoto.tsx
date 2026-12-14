import React, { useState } from "react";
import { Spin } from "antd";
import {
  CameraOutlined,
  CheckOutlined,
  PictureOutlined,
  SlidersOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { ImageEditBar } from "@components/ImageEditBar/ImageEditBar";
import { LookPatchwork } from "@components/LookPatchwork/LookPatchwork";
import { useMediaUrl } from "@hooks/useMediaUrl";
import { Look } from "@type/lookTypes";

import "./LookPhoto.less";

interface LookPhotoProps {
  look: Look;
  badgeLabel: string;
  badgeVariant: "available" | "neutral" | "archived";
  canEdit: boolean;
}

export const LookPhoto: React.FC<LookPhotoProps> = ({
  look,
  badgeLabel,
  badgeVariant,
  canEdit,
}) => {
  const { t } = useTranslation();
  const [isEditing, setIsEditing] = useState(false);
  const [mediaUrl, isLoadingMedia, mediaError] = useMediaUrl(
    look.mediaId,
    "looks",
    "m",
  );

  // Looks created from wardrobe items have no photo: show a patchwork instead
  const isPatchwork = !look.mediaId;
  const isPictureMissing =
    !isPatchwork && !isLoadingMedia && (!!mediaError || !mediaUrl);

  const renderVisual = () => {
    if (isPatchwork) {
      return (
        <LookPatchwork
          mediaIds={look.itemMediaIds}
          size="m"
          alt={look.title}
          className="lookPhoto__patchwork"
        />
      );
    }
    if (isLoadingMedia) {
      return (
        <div className="lookPhoto__placeholder">
          <Spin size="large" />
        </div>
      );
    }
    if (mediaError || !mediaUrl) {
      return (
        <div className="lookPhoto__placeholder">
          <PictureOutlined className="lookPhoto__placeholderIcon" />
          {t("items.pictureNotFound")}
          {look.mediaId && (
            <span className="lookPhoto__mediaKey">{`${look.mediaId}_m`}</span>
          )}
        </div>
      );
    }
    return (
      <>
        {/* Blurred copy of the picture fills the empty sides of the frame */}
        <img
          className="lookPhoto__backdrop"
          src={mediaUrl}
          alt=""
          aria-hidden="true"
        />
        <img
          className="lookPhoto__image"
          id={`selected_item_picture_${look.id}`}
          src={mediaUrl}
          alt={look.title}
        />
      </>
    );
  };

  return (
    <div
      className={`lookPhoto ${isPatchwork ? "lookPhoto--patchwork" : ""}`.trim()}
    >
      <span className={`lookPhoto__badge lookPhoto__badge--${badgeVariant}`}>
        <span className="lookPhoto__badgeDot" aria-hidden="true" />
        {badgeLabel}
      </span>

      {renderVisual()}

      {canEdit &&
        (isPictureMissing ? (
          // Nothing to edit: only offer to replace the picture
          <div className="lookPhoto__editBar">
            <ImageEditBar page="looks" error selectedElement={look} />
          </div>
        ) : isEditing ? (
          <div className="lookPhoto__editBar">
            <ImageEditBar
              page="looks"
              loading={isLoadingMedia}
              // Without photo, only "replace" (= add a photo) makes sense
              error={!!mediaError || isPatchwork}
              selectedElement={look}
            />
            <button
              type="button"
              className="lookPhoto__button"
              onClick={() => setIsEditing(false)}
            >
              <CheckOutlined />
              {t("lookDetail.done")}
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="lookPhoto__button lookPhoto__editButton"
            onClick={() => setIsEditing(true)}
          >
            {isPatchwork ? <CameraOutlined /> : <SlidersOutlined rotate={90} />}
            {isPatchwork ? t("lookDetail.addPhoto") : t("lookDetail.editPhoto")}
          </button>
        ))}
    </div>
  );
};
