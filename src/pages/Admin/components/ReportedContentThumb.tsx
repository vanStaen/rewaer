import React from "react";
import { PictureOutlined } from "@ant-design/icons";

import { useMediaUrl } from "@hooks/useMediaUrl";
import { MOODBOARD_BUCKET } from "@type/inspirationTypes";

import { ReportedContentSummary } from "../adminTypes";

const BUCKETS: Record<ReportedContentSummary["type"], string> = {
  item: "items",
  look: "looks",
  inspiration: MOODBOARD_BUCKET,
};

interface ReportedContentThumbProps {
  content: ReportedContentSummary;
}

/** Thumbnail of a reported item, look or inspiration */
export const ReportedContentThumb: React.FC<ReportedContentThumbProps> = ({
  content,
}) => {
  const [url] = useMediaUrl(
    content.exists ? content.mediaId : null,
    BUCKETS[content.type],
    "t",
  );
  return url ? (
    <img
      className="reportsTab__thumb"
      src={url}
      alt={content.text ?? `${content.type} #${content.id}`}
    />
  ) : (
    <span className="reportsTab__thumb reportsTab__thumb--empty" aria-hidden>
      <PictureOutlined />
    </span>
  );
};
