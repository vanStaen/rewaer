import React from "react";
import { SkinOutlined } from "@ant-design/icons";

import { useMediaUrl } from "@hooks/useMediaUrl";
import { Item } from "@type/itemTypes";

interface ItemOptionProps {
  item: Item;
  subtitle: string;
  untitled: string;
  /** Smaller, for the selected value in the select box */
  compact?: boolean;
}

/** An item in the "Build around" select: its picture, title and details */
export const ItemOption: React.FC<ItemOptionProps> = ({
  item,
  subtitle,
  untitled,
  compact = false,
}) => {
  const [mediaUrl] = useMediaUrl(item.mediaId, "items", "t");

  return (
    <span
      className={`assistant__option ${compact ? "assistant__option--compact" : ""}`}
    >
      <span className="assistant__optionThumb">
        {mediaUrl ? (
          <img src={mediaUrl} alt="" draggable={false} loading="lazy" />
        ) : (
          <SkinOutlined aria-hidden="true" />
        )}
      </span>
      <span className="assistant__optionText">
        <span className="assistant__optionTitle">{item.title || untitled}</span>
        {!compact && subtitle && (
          <span className="assistant__optionSubtitle">{subtitle}</span>
        )}
      </span>
    </span>
  );
};
