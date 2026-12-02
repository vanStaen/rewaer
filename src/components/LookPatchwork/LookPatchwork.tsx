import React from "react";
import { Spin } from "antd";
import { SkinOutlined } from "@ant-design/icons";

import { useMediaUrl } from "@hooks/useMediaUrl";

import "./LookPatchwork.less";

// Above this number of items, the last tile shows "+N" for the hidden ones
const MAX_TILES = 9;

interface LookPatchworkProps {
  mediaIds: string[] | null | undefined;
  size?: "t" | "m" | "b";
  alt?: string;
  className?: string;
}

interface PatchworkTileProps {
  mediaId: string;
  size: "t" | "m" | "b";
  alt?: string;
  hiddenCount?: number;
}

const PatchworkTile: React.FC<PatchworkTileProps> = ({
  mediaId,
  size,
  alt,
  hiddenCount = 0,
}) => {
  const [mediaUrl, isLoading, error] = useMediaUrl(mediaId, "items", size);

  return (
    <div className="lookPatchwork__tile" data-testid="look-patchwork-tile">
      {isLoading ? (
        <Spin size="small" />
      ) : error || !mediaUrl ? (
        <SkinOutlined className="lookPatchwork__fallback" />
      ) : (
        <img
          className="lookPatchwork__image"
          src={mediaUrl}
          alt={alt ?? ""}
          draggable={false}
          loading="lazy"
        />
      )}
      {hiddenCount > 0 && (
        <span className="lookPatchwork__more">+{hiddenCount}</span>
      )}
    </div>
  );
};

/**
 * Cover of a look that was created from wardrobe items (and therefore has no
 * photo of its own): a patchwork of the pictures of all its items.
 */
export const LookPatchwork: React.FC<LookPatchworkProps> = ({
  mediaIds,
  size = "t",
  alt,
  className,
}) => {
  const ids = (mediaIds ?? []).filter(Boolean);
  const visibleIds = ids.slice(0, MAX_TILES);
  const hiddenCount = ids.length - visibleIds.length;
  const count = visibleIds.length;

  return (
    <div
      className={`lookPatchwork lookPatchwork--${Math.min(count, MAX_TILES)} ${
        className ?? ""
      }`}
      data-testid="look-patchwork"
    >
      {count === 0 ? (
        <div className="lookPatchwork__tile lookPatchwork__tile--empty">
          <SkinOutlined className="lookPatchwork__fallback" />
        </div>
      ) : (
        visibleIds.map((mediaId, index) => (
          <PatchworkTile
            key={`${mediaId}-${index}`}
            mediaId={mediaId}
            size={size}
            alt={alt}
            hiddenCount={index === count - 1 ? hiddenCount : 0}
          />
        ))
      )}
    </div>
  );
};
