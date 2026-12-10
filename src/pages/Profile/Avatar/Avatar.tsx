import React, { useState, ChangeEvent } from "react";
import { notification, Spin, Tooltip } from "antd";
import { EditOutlined, UserOutlined, CloseOutlined } from "@ant-design/icons";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";

import { userStore } from "@stores/userStore/userStore.js";
import { updateAvatar } from "@stores/userStore/userApi";
import { profileStore } from "@stores/profileStore/profileStore";
import { postPicture } from "@helpers/picture/postPicture";
import { useMediaUrl } from "@hooks/useMediaUrl";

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

  const [mediaS3Url, mediaLoading, mediaError] = useMediaUrl(
    avatar,
    bucket,
    "m",
  );

  const fileSelectHandler = async (event: ChangeEvent<HTMLInputElement>) => {
    setIsUploading(true);
    if (event.target.files && event.target.files[0]) {
      changeAvatarSubmitHandler(event.target.files[0]);
    }
  };

  const changeAvatarSubmitHandler = async (file: File) => {
    try {
      const res = await postPicture(file, bucket);
      const mediaId = res?.path;
      if (!mediaId || typeof mediaId !== "string") {
        throw new Error(res?.error ?? "Upload failed");
      }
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
          {!isStranger && (
            <div className="avatar__editAvatar">
              <Tooltip placement="bottom" title={t("profile.changeAvatar")}>
                <form className="avatar__form">
                  <input
                    type="file"
                    className="avatar__inputfile"
                    name="inputfile"
                    id="file"
                    onChange={fileSelectHandler}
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
    </div>
  );
});
