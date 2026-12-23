import React from "react";
import { Spin } from "antd";
import { BulbOutlined, SkinOutlined, UserOutlined } from "@ant-design/icons";

import { useMediaUrl } from "@hooks/useMediaUrl";
import { LookPatchwork } from "@components/LookPatchwork/LookPatchwork";

interface ResultPictureProps {
  mediaId: string | null | undefined;
  bucket: "users" | "items" | "looks" | "moodboard";
  alt: string;
  /** Item pictures of a look without photo, shown as a patchwork */
  itemMediaIds?: string[] | null;
  className?: string;
}

/** Thumbnail of a search result, loaded from S3 */
export const ResultPicture: React.FC<ResultPictureProps> = ({
  mediaId,
  bucket,
  alt,
  itemMediaIds,
  className,
}) => {
  const [mediaUrl, isLoading, error] = useMediaUrl(mediaId, bucket, "t");
  const classes = `search__picture ${className ?? ""}`.trim();

  if (!mediaId && itemMediaIds?.length) {
    return (
      <div className={classes}>
        <LookPatchwork mediaIds={itemMediaIds} size="t" alt={alt} />
      </div>
    );
  }

  return (
    <div className={classes}>
      {isLoading ? (
        <Spin size="small" />
      ) : mediaUrl && !error ? (
        <img
          className="search__pictureImage"
          src={mediaUrl}
          alt={alt}
          draggable={false}
          loading="lazy"
        />
      ) : bucket === "users" ? (
        <UserOutlined className="search__pictureFallback" />
      ) : bucket === "moodboard" ? (
        <BulbOutlined className="search__pictureFallback" />
      ) : (
        <SkinOutlined className="search__pictureFallback" />
      )}
    </div>
  );
};
