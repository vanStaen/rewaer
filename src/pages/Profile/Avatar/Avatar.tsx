import React, { useState } from "react";
import { notification, Spin, Tooltip } from "antd";
import { EditOutlined, UserOutlined, CloseOutlined } from "@ant-design/icons";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";

import { userStore } from "@stores/userStore/userStore.js";
import { updateAvatar } from "@stores/userStore/userApi";
import { profileStore } from "@stores/profileStore/profileStore";
import { postPicture } from "@helpers/picture/postPicture";
import { useMediaUrl } from "@hooks/useMediaUrl";
import { usePickImage } from "@hooks/usePickImage";

import { AvatarViewer } from "./AvatarViewer";

import "./Avatar.less";
import { notifyError } from "@helpers/notifyError";

export const Avatar: React.FC = observer(() => {
  const { t } = useTranslation();
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const isStranger: boolean = userStore.userName !== profileStore.userName;
  const avatar: string | null = isStranger
    ? profileStore.avatar
    : userStore.avatar;
  const bucket = "users";
  // The avatar shown in full screen: closed once another one is displayed
  const [openAvatar, setOpenAvatar] = useState<string | null>(null);

  const [mediaS3Url, mediaLoading, mediaError] = useMediaUrl(
    avatar,
    bucket,
    "m",
  );

  const { inputProps } = usePickImage({
    onPick: (file) => {
      setIsUploading(true);
      changeAvatarSubmitHandler(file);
    },
    accept: null,
  });

  const changeAvatarSubmitHandler = async (file: File) => {
    try {
      const { path: mediaId } = await postPicture(file, bucket);
      updateAvatar(mediaId)
        .then(() => {
          notification.success({
            message: t("profile.avatarUpdateSuccess"),
            placement: "bottomRight",
          });
          userStore.setAvatar(mediaId);
        })
        .catch((error: Error) => {
          notifyError(error, t("profile.avatarUpdateFail"));
          console.error(error);
        });
      setIsUploading(false);
    } catch (err: any) {
      console.error(err);
      notifyError(err, t("profile.avatarUpdateFail"));
      setIsUploading(false);
      console.error(err);
    }
  };

  return (
    <div className="avatar__container">
      {isUploading || mediaLoading ? (
        <div
          className="avatar__avatar"
          style={{ backgroundColor: "var(--rw-surface-subtle)" }}
        >
          <div className="avatar__avatarLoading" data-testid="Spinner">
            <Spin size="large" />
          </div>
        </div>
      ) : mediaError ? (
        <div
          className="avatar__avatar"
          style={{ backgroundColor: "var(--rw-surface-subtle)" }}
        >
          <div className="avatar__avatarLoading">
            <CloseOutlined
              className="avatar__avatarError"
              data-testid="CloseOutlined"
            />
          </div>
        </div>
      ) : (
        <div
          className="avatar__avatar"
          style={
            isStranger
              ? profileStore.avatar
                ? { backgroundImage: "url(" + mediaS3Url + ")" }
                : undefined
              : userStore.avatar
                ? { backgroundImage: "url(" + mediaS3Url + ")" }
                : undefined
          }
        >
          {isStranger
            ? !profileStore.avatar && (
                <UserOutlined className="avatar__noAvatar" />
              )
            : !userStore.avatar && (
                <UserOutlined className="avatar__noAvatar" />
              )}
          {avatar && mediaS3Url && (
            <button
              type="button"
              className="avatar__open"
              onClick={() => setOpenAvatar(avatar)}
              aria-label={t("profile.viewAvatar")}
            />
          )}
          {!isStranger && (
            <div className="avatar__editAvatar">
              <Tooltip placement="bottom" title={t("profile.changeAvatar")}>
                <form className="avatar__form">
                  <input
                    {...inputProps}
                    className="avatar__inputfile"
                    name="inputfile"
                    id="file"
                    data-testid="fileSelectInput"
                  />
                  <label htmlFor="file" data-testid="fileSelectLabel">
                    <EditOutlined />
                  </label>
                </form>
              </Tooltip>
            </div>
          )}
        </div>
      )}
      {avatar && openAvatar === avatar && (
        <AvatarViewer
          avatar={avatar}
          userName={profileStore.userName}
          onClose={() => setOpenAvatar(null)}
        />
      )}
    </div>
  );
});
