import React from "react";
import { Spin } from "antd";

import { DetailReturnArrow } from "@components/DetailReturnArrow/DetailReturnArrow";
import { ImageEditBar } from "@components/ImageEditBar/ImageEditBar";
import { useMediaUrl } from "@hooks/useMediaUrl";
import { useDetailNavigation } from "./useDetailNavigation";

import "./DetailView.less";

interface DetailViewProps {
  isLoading: boolean;
  page: "items" | "looks";
  canEdit: boolean;
  selectedElement: any;
  setSelectedElement: (element: any) => void;
  showPrivate: boolean;
  children?: React.ReactNode;
}

export const DetailView = ({
  isLoading,
  page,
  canEdit,
  selectedElement,
  setSelectedElement,
  showPrivate,
  children,
}: DetailViewProps) => {
  const [mediaUrl, isLoadingMedia, loadingMediaError] = useMediaUrl(
    selectedElement.mediaId,
    page,
    "m",
  );

  const { onTouchStart, onTouchMove, onTouchEnd } = useDetailNavigation({
    page,
    showPrivate,
    onClose: () => setSelectedElement(null),
  });

  return (
    <div
      className="detailview__container"
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      <DetailReturnArrow page={page} />
      <div className="detailview__imageWrap">
        {canEdit && (
          <ImageEditBar
            page={page}
            loading={isLoadingMedia}
            error={!!loadingMediaError}
            selectedElement={selectedElement}
          />
        )}
        {isLoadingMedia ? (
          <div
            className="detailview__picture"
            id={`selected_item_picture_${selectedElement.id}`}
          >
            <div className="detailview__spinner">
              <Spin size="large" />
            </div>
          </div>
        ) : loadingMediaError ? (
          <div className="detailview__picture">
            <div className="detailview__spinner">MEDIA ERROR TODO</div>
          </div>
        ) : (
          <div
            className="detailview__picture"
            id={`selected_item_picture_${selectedElement.id}`}
            style={{
              background: `url(${mediaUrl})`,
            }}
          ></div>
        )}
      </div>

      <div className="detailview__itemContainer">
        {isLoading ? (
          <div className="detailview__spinner">
            <Spin size="large" />
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  );
};
