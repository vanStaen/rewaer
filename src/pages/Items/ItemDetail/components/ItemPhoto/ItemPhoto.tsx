import React, { useState } from "react";
import { Spin } from "antd";
import {
  CheckOutlined,
  PictureOutlined,
  SlidersOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { ImageEditBar } from "@components/ImageEditBar/ImageEditBar";
import { useMediaUrl } from "@hooks/useMediaUrl";
import { Item } from "@type/itemTypes";

import "./ItemPhoto.less";

interface ItemPhotoProps {
  item: Item;
  badgeLabel: string;
  badgeVariant: "available" | "neutral" | "archived";
  canEdit: boolean;
}

export const ItemPhoto: React.FC<ItemPhotoProps> = ({
  item,
  badgeLabel,
  badgeVariant,
  canEdit,
}) => {
  const { t } = useTranslation();
  const [isEditing, setIsEditing] = useState(false);
  const [mediaUrl, isLoadingMedia, mediaError] = useMediaUrl(
    item.mediaId,
    "items",
    "m",
  );
  const isPictureMissing = !isLoadingMedia && (!!mediaError || !mediaUrl);

  return (
    <div className="itemPhoto">
      <span className={`itemPhoto__badge itemPhoto__badge--${badgeVariant}`}>
        <span className="itemPhoto__badgeDot" aria-hidden="true" />
        {badgeLabel}
      </span>

      {isLoadingMedia ? (
        <div className="itemPhoto__placeholder">
          <Spin size="large" />
        </div>
      ) : mediaError || !mediaUrl ? (
        <div className="itemPhoto__placeholder">
          <PictureOutlined className="itemPhoto__placeholderIcon" />
          {t("items.pictureNotFound")}
          {item.mediaId && (
            <span className="itemPhoto__mediaKey">{`${item.mediaId}_m`}</span>
          )}
        </div>
      ) : (
        <>
          {/* Blurred copy of the picture fills the empty sides of the frame */}
          <img
            className="itemPhoto__backdrop"
            src={mediaUrl}
            alt=""
            aria-hidden="true"
          />
          <img
            className="itemPhoto__image"
            id={`selected_item_picture_${item.id}`}
            src={mediaUrl}
            alt={item.title}
          />
        </>
      )}

      {canEdit &&
        (isPictureMissing ? (
          // Nothing to edit: only offer to replace the picture
          <div className="itemPhoto__editBar">
            <ImageEditBar page="items" error selectedElement={item} />
          </div>
        ) : isEditing ? (
          <div className="itemPhoto__editBar">
            <ImageEditBar
              page="items"
              loading={isLoadingMedia}
              error={!!mediaError}
              selectedElement={item}
            />
            <button
              type="button"
              className="itemPhoto__button"
              onClick={() => setIsEditing(false)}
            >
              <CheckOutlined />
              {t("itemDetail.done")}
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="itemPhoto__button itemPhoto__editButton"
            onClick={() => setIsEditing(true)}
          >
            <SlidersOutlined rotate={90} />
            {t("itemDetail.editPhoto")}
          </button>
        ))}
    </div>
  );
};
