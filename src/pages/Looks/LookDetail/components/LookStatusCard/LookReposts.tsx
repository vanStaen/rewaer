import React, { useEffect, useState } from "react";
import { Spin, Tooltip } from "antd";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { getUserMoodboardPath } from "@helpers/routes";
import { FriendAvatar } from "@pages/Items/ItemDetail/components/ItemFriendsCard/FriendAvatar";
import { fetchLookReposts } from "@pages/Moodboard/moodboardApi";
import { LookRepost } from "@type/inspirationTypes";

/**
 * Where a repost leads: the inspiration on the moodboard of its owner, or
 * their moodboard when the inspiration is private (the owner of the look
 * can't open it)
 */
const getRepostPath = (repost: LookRepost) => {
  const moodboard = getUserMoodboardPath(repost.user.userName);
  return repost.private
    ? moodboard
    : `${moodboard}?inspiration=${encodeURIComponent(String(repost.id))}`;
};

/** Who reposted the look, loaded when the tooltip first opens */
const LookRepostsList: React.FC<{ lookId: number | string }> = ({ lookId }) => {
  const { t } = useTranslation();
  const [reposts, setReposts] = useState<LookRepost[] | null>(null);
  const [hasFailed, setHasFailed] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;
    fetchLookReposts(lookId)
      .then((list) => {
        if (isMounted) setReposts(list ?? []);
      })
      .catch((err) => {
        console.error(err);
        if (isMounted) setHasFailed(true);
      });
    return () => {
      isMounted = false;
    };
  }, [lookId]);

  if (hasFailed) return <span>{t("lookDetail.repostsFailed")}</span>;
  if (reposts === null) {
    return (
      <div className="lookReposts__loading">
        <Spin size="small" />
      </div>
    );
  }
  return (
    <ul className="lookReposts__list" data-testid="look-reposts-list">
      {reposts.map((repost) => (
        <li key={repost.id}>
          <Link
            to={getRepostPath(repost)}
            className="lookReposts__user"
            data-testid="look-repost-user"
          >
            <FriendAvatar friend={repost.user} size={24} />
            <span>{repost.user.userName}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
};

interface LookRepostsProps {
  lookId: number | string;
  /** Number of moodboards the look was reposted on */
  count: number;
}

/**
 * The number of moodboards one's look was reposted on: on hover (or focus,
 * or a tap), who reposted it, each linked to their moodboard.
 */
export const LookReposts: React.FC<LookRepostsProps> = ({ lookId, count }) => {
  const { t } = useTranslation();
  const label = t("lookDetail.repostsCount", { count });

  if (count === 0) {
    return (
      <span className="lookStatusCard__value" data-testid="look-detail-reposts">
        {t("lookDetail.notReposted")}
      </span>
    );
  }
  return (
    <Tooltip
      title={<LookRepostsList lookId={lookId} />}
      trigger={["hover", "focus", "click"]}
      placement="bottomRight"
    >
      <button
        type="button"
        className="lookStatusCard__value lookReposts__count"
        data-testid="look-detail-reposts"
      >
        {label}
      </button>
    </Tooltip>
  );
};
