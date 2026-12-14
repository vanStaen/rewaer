import React, { useEffect, useRef, useState } from "react";
import { Button, Modal, Spin } from "antd";
import { useTranslation } from "react-i18next";

import { useMediaUrl } from "@hooks/useMediaUrl";
import {
  CropArea,
  CropDragMode,
  DEFAULT_CROP_AREA,
  dragCropArea,
} from "./cropArea";

import "./ImageCropModal.less";

interface ImageCropModalProps {
  page: "looks" | "items" | "moodboard";
  mediaId: string;
  isLoading: boolean;
  onCancel: () => void;
  onConfirm: (area: CropArea) => void;
}

const HANDLES: CropDragMode[] = ["n", "s", "e", "w", "ne", "nw", "se", "sw"];

interface DragState {
  mode: CropDragMode;
  startX: number;
  startY: number;
  startArea: CropArea;
  frameWidth: number;
  frameHeight: number;
}

export const ImageCropModal: React.FC<ImageCropModalProps> = ({
  page,
  mediaId,
  isLoading,
  onCancel,
  onConfirm,
}) => {
  const { t } = useTranslation();
  const [mediaUrl, isLoadingMedia, mediaError] = useMediaUrl(
    mediaId,
    page,
    "m",
  );
  const [area, setArea] = useState<CropArea>(DEFAULT_CROP_AREA);
  const frameRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);

  useEffect(() => {
    const onPointerMove = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      event.preventDefault();
      setArea(
        dragCropArea(
          drag.startArea,
          drag.mode,
          (event.clientX - drag.startX) / drag.frameWidth,
          (event.clientY - drag.startY) / drag.frameHeight,
        ),
      );
    };
    const onPointerUp = () => {
      dragRef.current = null;
    };
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, []);

  const startDrag =
    (mode: CropDragMode) => (event: React.PointerEvent<HTMLDivElement>) => {
      const frame = frameRef.current?.getBoundingClientRect();
      if (!frame || isLoading) return;
      event.preventDefault();
      event.stopPropagation();
      dragRef.current = {
        mode,
        startX: event.clientX,
        startY: event.clientY,
        startArea: area,
        frameWidth: frame.width,
        frameHeight: frame.height,
      };
    };

  return (
    <Modal
      open
      centered
      title={t("main.cropTitle")}
      onCancel={onCancel}
      maskClosable={!isLoading}
      closable={!isLoading}
      footer={[
        <Button
          key="reset"
          disabled={isLoading}
          onClick={() => setArea(DEFAULT_CROP_AREA)}
        >
          {t("main.reset")}
        </Button>,
        <Button key="cancel" disabled={isLoading} onClick={onCancel}>
          {t("main.cancel")}
        </Button>,
        <Button
          key="crop"
          type="primary"
          loading={isLoading}
          disabled={!mediaUrl}
          onClick={() => onConfirm(area)}
        >
          {t("main.crop")}
        </Button>,
      ]}
    >
      <p className="imageCropModal__hint">{t("main.cropHint")}</p>
      <div className="imageCropModal__container">
        {isLoadingMedia ? (
          <Spin size="large" />
        ) : mediaError || !mediaUrl ? (
          t("main.errorLoadingImage")
        ) : (
          <div className="imageCropModal__frame" ref={frameRef}>
            <img
              className="imageCropModal__image"
              src={mediaUrl}
              alt=""
              draggable={false}
            />
            <div
              className="imageCropModal__selection"
              data-testid="crop-selection"
              style={{
                left: `${area.left * 100}%`,
                top: `${area.top * 100}%`,
                width: `${area.width * 100}%`,
                height: `${area.height * 100}%`,
              }}
              onPointerDown={startDrag("move")}
            >
              {HANDLES.map((handle) => (
                <div
                  key={handle}
                  className={`imageCropModal__handle imageCropModal__handle--${handle}`}
                  onPointerDown={startDrag(handle)}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
