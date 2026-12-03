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
} from "./imageEditHandlers";

import { ImageCropModal } from "./ImageCropModal/ImageCropModal";
import { CropArea } from "./ImageCropModal/cropArea";

import "./ImageEditBar.less";

interface ImageEditBarProps {
  page: "looks" | "items";
  loading?: boolean;
  error?: boolean;
  selectedElement: any;
}

export const ImageEditBar: React.FC<ImageEditBarProps> = observer(
  ({ page, loading, error, selectedElement }) => {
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
              <div
                className="imageEditBar__imageEditBarItem"
                onClick={() =>
                  flipHandler(
                    page,
                    selectedElement,
                    true,
                    isLoading,
                    setIsLoading,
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
                  rotateHandler(page, selectedElement, isLoading, setIsLoading)
                }
              >
                <Tooltip title="Rotate">
                  {isLoading ? <LoadingOutlined /> : <RedoOutlined />}
                </Tooltip>
              </div>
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
                    fileSelectHandler(e, page, selectedElement, setIsLoading)
                  }
                />
                <label htmlFor="file">
                  {isLoading ? <LoadingOutlined /> : <UploadOutlined />}
                </label>
              </form>
            </Tooltip>
          </div>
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
              );
              setIsCropOpen(false);
            }}
          />
        )}
      </>
    );
  },
);
