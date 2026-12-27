import React, { useState } from "react";
import { Spin } from "antd";
import { UserOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { MediaViewer } from "@components/MediaViewer/MediaViewer";
import { useMediaUrl } from "@hooks/useMediaUrl";

interface AvatarViewerProps {
  avatar: string;
  userName: string | null;
  onClose: () => void;
}

/** The avatar of a user, in full screen */
export const AvatarViewer: React.FC<AvatarViewerProps> = ({
  avatar,
  userName,
  onClose,
}) => {
  const { t } = useTranslation();
  const [ratio, setRatio] = useState(1);
  // The medium picture (already loaded by the profile) is shown at once,
  // then the original, sharp in full screen, once it is loaded
  const [mediumUrl, isMediumLoading] = useMediaUrl(avatar, "users", "m");
  const [originalUrl, isOriginalLoading] = useMediaUrl(avatar, "users", "o");
  const mediaUrl = originalUrl ?? mediumUrl;

  return (
    <MediaViewer
      onClose={onClose}
      ratio={ratio}
      labels={{ dialog: t("profile.avatarOf", { name: userName }) }}
      testId="avatar-viewer"
      media={
        mediaUrl ? (
          <img
            src={mediaUrl}
            alt={t("profile.avatarOf", { name: userName })}
            className="inspirationViewer__image"
            draggable={false}
            onLoad={(event) => {
              const { naturalWidth, naturalHeight } = event.currentTarget;
              if (naturalWidth && naturalHeight) {
                setRatio(naturalWidth / naturalHeight);
              }
            }}
          />
        ) : (
          <div className="inspirationViewer__placeholder">
            {isMediumLoading || isOriginalLoading ? (
              <Spin />
            ) : (
              <UserOutlined className="inspirationViewer__placeholderIcon" />
            )}
          </div>
        )
      }
    />
  );
};
