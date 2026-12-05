import React, { useState } from "react";
import { Tooltip } from "antd";
import { observer } from "mobx-react";
import {
  UploadOutlined,
  RedoOutlined,
  VerticalAlignMiddleOutlined,
  LoadingOutlined,
  BorderOuterOutlined,
  HistoryOutlined,
  ScissorOutlined,
  BgColorsOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import {
  rotateHandler,
  flipHandler,
  cropHandler,
  fileSelectHandler,
  restoreHandler,
  removeBackgroundHandler,
  whiteBalanceHandler,
  MediaChange,
} from "./imageEditHandlers";

import { ImageCropModal } from "./ImageCropModal/ImageCropModal";
import { CropArea } from "./ImageCropModal/cropArea";

import "./ImageEditBar.less";

interface ImageEditBarProps {
  /** Page of the element, also the bucket of its picture */
  page: "looks" | "items" | "moodboard";
  loading?: boolean;
  error?: boolean;
  selectedElement: any;
  /** Saves the new picture, instead of updating the look or item */
  onMediaChange?: MediaChange;
  /** Hides the flip, mirror and rotate tools */
  hideTransforms?: boolean;
  /** Only offers to replace the picture when it is broken (error) */
  replaceOnlyOnError?: boolean;
}

export const ImageEditBar: React.FC<ImageEditBarProps> = observer(
  ({
    page,
    loading,
    error,
    selectedElement,
    onMediaChange,
    hideTransforms = false,
    replaceOnlyOnError = false,
  }) => {
    const { t } = useTranslation();
    const [isLoading, setIsLoading] = useState<boolean>(loading || false);
    const [isCropOpen, setIsCropOpen] = useState<boolean>(false);
    const isOriginalPicture =
      !selectedElement?.originalMediaId ||
      selectedElement.originalMediaId === selectedElement.mediaId;

    return (
      <>
        <div className="imageEditBar__imageEditBar">
          {!error && (
            <>
              {!hideTransforms && (
                <>
                  <div
                    className="imageEditBar__imageEditBarItem"
                    onClick={() =>
                      flipHandler(
                        page,
                        selectedElement,
                        true,
                        isLoading,
                        setIsLoading,
                        onMediaChange,
                      )
                    }
                  >
                    <Tooltip title="Flip">
                      {isLoading ? (
                        <LoadingOutlined />
                      ) : (
                        <VerticalAlignMiddleOutlined />
                      )}
                    </Tooltip>
                  </div>
                  <div
                    className="imageEditBar__imageEditBarItem"
                    onClick={() =>
                      flipHandler(
                        page,
                        selectedElement,
                        false,
                        isLoading,
                        setIsLoading,
                        onMediaChange,
                      )
                    }
                  >
                    <Tooltip title="Mirror">
                      {isLoading ? (
                        <LoadingOutlined />
                      ) : (
                        <VerticalAlignMiddleOutlined className="imageEditBar__rotate90" />
                      )}
                    </Tooltip>
                  </div>
                  <div
                    className="imageEditBar__imageEditBarItem"
                    onClick={() =>
                      rotateHandler(
                        page,
                        selectedElement,
                        isLoading,
                        setIsLoading,
                        onMediaChange,
                      )
                    }
                  >
                    <Tooltip title="Rotate">
                      {isLoading ? <LoadingOutlined /> : <RedoOutlined />}
                    </Tooltip>
                  </div>
                </>
              )}
              <div
                className="imageEditBar__imageEditBarItem"
                onClick={() => !isLoading && setIsCropOpen(true)}
                aria-label={"Crop"}
              >
                <Tooltip title="Crop">
                  {isLoading ? <LoadingOutlined /> : <BorderOuterOutlined />}
                </Tooltip>
              </div>
              <div
                className="imageEditBar__imageEditBarItem"
                onClick={() =>
                  whiteBalanceHandler(
                    page,
                    selectedElement,
                    isLoading,
                    setIsLoading,
                    t,
                    onMediaChange,
                  )
                }
                aria-label={"Auto white balance"}
              >
                <Tooltip title="Auto white balance">
                  {isLoading ? <LoadingOutlined /> : <BgColorsOutlined />}
                </Tooltip>
              </div>
              {page === "items" && (
                <div
                  className="imageEditBar__imageEditBarItem"
                  onClick={() =>
                    removeBackgroundHandler(
                      page,
                      selectedElement,
                      isLoading,
                      setIsLoading,
                      t,
                      onMediaChange,
                    )
                  }
                  aria-label={"Remove background"}
                >
                  <Tooltip title="Remove background">
                    {isLoading ? <LoadingOutlined /> : <ScissorOutlined />}
                  </Tooltip>
                </div>
              )}
              {!isOriginalPicture && (
                <div
                  className="imageEditBar__imageEditBarItem"
                  onClick={() =>
                    restoreHandler(
                      page,
                      selectedElement,
                      isLoading,
                      setIsLoading,
                      onMediaChange,
                    )
                  }
                  aria-label={"Restore original image"}
                >
                  <Tooltip title="Restore original">
                    {isLoading ? <LoadingOutlined /> : <HistoryOutlined />}
                  </Tooltip>
                </div>
              )}
            </>
          )}
          {(!replaceOnlyOnError || error) && (
            <div className="imageEditBar__imageEditBarItem">
              <Tooltip title="Replace image">
                <form
                  onSubmit={(e) => e.preventDefault()}
                  className="imageEditBar__form"
                >
                  <input
                    type="file"
                    className="imageEditBar__inputfile"
                    name="inputfile"
                    id="file"
                    onChange={(e) =>
                      fileSelectHandler(
                        e,
                        page,
                        selectedElement,
                        setIsLoading,
                        onMediaChange,
                      )
                    }
                  />
                  <label htmlFor="file">
                    {isLoading ? <LoadingOutlined /> : <UploadOutlined />}
                  </label>
                </form>
              </Tooltip>
            </div>
          )}
        </div>
        {isCropOpen && (
          <ImageCropModal
            page={page}
            mediaId={selectedElement.mediaId}
            isLoading={isLoading}
            onCancel={() => setIsCropOpen(false)}
            onConfirm={async (area: CropArea) => {
              await cropHandler(
                page,
                selectedElement,
                area,
                isLoading,
                setIsLoading,
                t,
                onMediaChange,
              );
              setIsCropOpen(false);
            }}
          />
        )}
      </>
    );
  },
);
