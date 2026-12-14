import React from "react";
import { Spin } from "antd";
import { SkinOutlined } from "@ant-design/icons";

import { useMediaUrl } from "@hooks/useMediaUrl";
import { LookPatchwork } from "@components/LookPatchwork/LookPatchwork";
import { LinkedItem, LinkedLook } from "@type/inspirationTypes";

export type LinkedKind = "item" | "look";

interface PictureProps {
  mediaId?: string | null;
  bucket: "items" | "looks";
  size: "t" | "m";
  alt: string;
}

const Picture: React.FC<PictureProps> = ({ mediaId, bucket, size, alt }) => {
  const [mediaUrl, isLoading, error] = useMediaUrl(mediaId, bucket, size);
  if (isLoading) return <Spin size="small" />;
  if (error || !mediaUrl) {
    return <SkinOutlined className="linkedElements__fallback" />;
  }
  return <img src={mediaUrl} alt={alt} loading="lazy" draggable={false} />;
};

interface LinkedElementThumbProps {
  kind: LinkedKind;
  element: LinkedItem | LinkedLook;
  size?: "t" | "m";
  className?: string;
}

/**
 * The picture of an item or a look linked to an inspiration. A look made of
 * items (without a photo) shows a patchwork of their pictures.
 */
export const LinkedElementThumb: React.FC<LinkedElementThumbProps> = ({
  kind,
  element,
  size = "t",
  className,
}) => {
  const alt = element.title ?? "";
  const itemMediaIds =
    kind === "look" ? (element as LinkedLook).itemMediaIds : null;
  return (
    <span className={`linkedElements__picture ${className ?? ""}`}>
      {kind === "look" && !element.mediaId ? (
        <LookPatchwork mediaIds={itemMediaIds} size="t" alt={alt} />
      ) : (
        <Picture
          mediaId={element.mediaId}
          bucket={kind === "item" ? "items" : "looks"}
          size={size}
          alt={alt}
        />
      )}
    </span>
  );
};
