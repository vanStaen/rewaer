import React from "react";
import { Tooltip } from "antd";
import { RetweetOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

interface RepostCountProps {
  /** Number of moodboards the look was reposted on */
  count?: number | null;
}

/**
 * On a look card, next to its likes: the repost icon and the number of
 * moodboards the look was reposted on. Nothing when it was never reposted,
 * like the likes of a card.
 */
export const RepostCount: React.FC<RepostCountProps> = ({ count }) => {
  const { t } = useTranslation();
  if (!count) return null;
  const label = t("elementViewer.repostCount", { count });
  return (
    <Tooltip title={label} placement="bottom">
      <div
        className="like likeReadOnly repostCount"
        aria-label={label}
        data-testid="look-repost-count"
      >
        <RetweetOutlined />
        <div className="likeCount" aria-hidden="true">
          {count}
        </div>
      </div>
    </Tooltip>
  );
};
