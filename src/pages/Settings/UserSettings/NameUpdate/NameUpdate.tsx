import React, { useState, KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { notification, Button, Input } from "antd";

import { userStore } from "@stores/userStore/userStore";
import { updateName } from "@stores/userStore/userApi";

interface NameUpdateProps {
  onClose: () => void;
}

/** Inline editor to change the first and last name */
export const NameUpdate: React.FC<NameUpdateProps> = ({ onClose }) => {
  const { t } = useTranslation();
  const [firstName, setFirstName] = useState<string>(userStore.firstName ?? "");
  const [lastName, setLastName] = useState<string>(userStore.lastName ?? "");
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const trimmedFirstName = firstName.trim();
  const trimmedLastName = lastName.trim();
  const hasChanged =
    trimmedFirstName !== (userStore.firstName ?? "") ||
    trimmedLastName !== (userStore.lastName ?? "");
  const canSave = !!trimmedFirstName && hasChanged && !isSaving;

  const onSaveHandler = async () => {
    if (!canSave) return;
    setIsSaving(true);
    try {
      await updateName(trimmedFirstName, trimmedLastName);
    } catch {
      // updateName already notified the user
      setIsSaving(false);
      return;
    }
    setIsSaving(false);
    userStore.setFirstName(trimmedFirstName);
    userStore.setLastName(trimmedLastName);
    notification.success({
      message: t("settings.nameUpdated"),
      placement: "bottomRight",
    });
    onClose();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") onClose();
    if (e.key === "Enter") onSaveHandler();
  };

  return (
    <div className="userNameUpdate">
      <div className="nameUpdate__inputs">
        <Input
          autoFocus
          aria-label={t("login.firstName")}
          placeholder={t("login.firstName")}
          value={firstName}
          status={trimmedFirstName ? undefined : "error"}
          maxLength={255}
          onChange={(e) => setFirstName(e.target.value)}
          onKeyDown={onKeyDown}
        />
        <Input
          aria-label={t("login.lastName")}
          placeholder={t("login.lastName")}
          value={lastName}
          maxLength={255}
          onChange={(e) => setLastName(e.target.value)}
          onKeyDown={onKeyDown}
        />
      </div>
      {!trimmedFirstName && (
        <div className="userNameUpdate__error">
          {t("login.firstNameMissing")}
        </div>
      )}
      <div className="userNameUpdate__buttons">
        <Button size="small" onClick={onClose}>
          {t("itemDetail.cancel")}
        </Button>
        <Button
          size="small"
          type="primary"
          className="userNameUpdate__save"
          loading={isSaving}
          disabled={!canSave}
          onClick={onSaveHandler}
        >
          {t("itemDetail.save")}
        </Button>
      </div>
    </div>
  );
};
