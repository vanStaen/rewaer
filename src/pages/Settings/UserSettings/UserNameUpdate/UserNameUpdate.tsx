import React, { useRef, useState, ChangeEvent } from "react";
import { useTranslation } from "react-i18next";
import { notification, Button, Input } from "antd";

import { userStore } from "@stores/userStore/userStore";
import { updateUserName } from "@stores/userStore/userApi";
import { postUsernameTaken } from "@components/SignUpForm/postUsernameTaken";

interface UserNameUpdateProps {
  onClose: () => void;
}

/** Inline editor to pick a new username */
export const UserNameUpdate: React.FC<UserNameUpdateProps> = ({ onClose }) => {
  const { t } = useTranslation();
  const [isValidating, setIsValidating] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [newUserName, setNewUserName] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const userNameChange = userStore.usernameChange ?? 0;
  // Last typed value, to ignore availability checks that come back late
  const latestValue = useRef<string>("");

  const onInputHandler = async (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value.trim();
    latestValue.current = value;
    setNewUserName(null);
    setErrorMsg(null);
    setIsValidating(false);
    if (!value) return;
    // eslint-disable-next-line
    const regexEmail = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
    if (value.includes(" ")) {
      setErrorMsg(t("login.spacesinUsername"));
    } else if (value.match(regexEmail)) {
      setErrorMsg(t("login.usernameShouldNotBeAnEmail"));
    } else {
      setIsValidating(true);
      const isTaken = await postUsernameTaken(value);
      if (latestValue.current !== value) return;
      setIsValidating(false);
      if (isTaken) {
        setErrorMsg(t("login.usernameIsAlreadyTaken"));
      } else {
        setNewUserName(value);
      }
    }
  };

  const onSaveHandler = async () => {
    if (!newUserName) return;
    setIsSaving(true);
    const response = await updateUserName(
      newUserName.toLowerCase(),
      userNameChange + 1,
    );
    setIsSaving(false);
    if (response) {
      userStore.setUserName(newUserName);
      userStore.setUsernameChange(userNameChange + 1);
      notification.success({
        message: (
          <>
            {t("profile.yourNewUserName")} <b>{newUserName}</b>{" "}
            {t("profile.hasBeenSaved")}
          </>
        ),
        placement: "bottomRight",
      });
      onClose();
    }
  };

  return (
    <div className="userNameUpdate">
      <Input
        autoFocus
        aria-label={t("profile.changeUserName")}
        placeholder={userStore.userName ?? undefined}
        status={errorMsg ? "error" : undefined}
        onChange={onInputHandler}
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose();
          if (e.key === "Enter") onSaveHandler();
        }}
      />
      {errorMsg && <div className="userNameUpdate__error">{errorMsg}</div>}
      <div className="userNameUpdate__buttons">
        <Button size="small" onClick={onClose}>
          {t("itemDetail.cancel")}
        </Button>
        <Button
          size="small"
          type="primary"
          className="userNameUpdate__save"
          loading={isSaving || isValidating}
          disabled={!newUserName}
          onClick={onSaveHandler}
        >
          {t("itemDetail.save")}
        </Button>
      </div>
    </div>
  );
};
