import React from "react";
import { Spin } from "antd";
import { SkinOutlined } from "@ant-design/icons";

import { useMediaUrl } from "@hooks/useMediaUrl";
import { Item } from "@type/itemTypes";

interface ItemImageProps {
  item: Item;
  size: "t" | "m";
  className?: string;
}

export const ItemImage: React.FC<ItemImageProps> = ({
  item,
  size,
  className,
}) => {
  const [mediaUrl, isLoading, error] = useMediaUrl(item.mediaId, "items", size);

  return (
    <div className={`createLook__itemImage ${className ?? ""}`}>
      {isLoading ? (
        <Spin size="small" />
      ) : error || !mediaUrl ? (
        <SkinOutlined className="createLook__itemImageFallback" />
      ) : (
        <img src={mediaUrl} alt={item.title} loading="lazy" />
      )}
    </div>
  );
};
