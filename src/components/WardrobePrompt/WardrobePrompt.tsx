import React from "react";
import { Button, Modal, Typography } from "antd";
import { observer } from "mobx-react";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { userStore, WARDROBE_CHOSEN } from "@stores/userStore/userStore.js";
import { updateGender, updateSettings } from "@stores/userStore/userApi";

import "./WardrobePrompt.less";

/** The wardrobes, by the value of the user's `gender` */
const WARDROBES = [
  { value: 1, labelKey: "profile.male" },
  { value: 2, labelKey: "profile.female" },
  { value: 3, labelKey: "profile.nonbinary" },
] as const;

/** Whether the user still has to choose their wardrobe (first login) */
const needsWardrobeChoice = (): boolean =>
  (userStore.profilSettings as Record<string, unknown> | null)?.[
    WARDROBE_CHOSEN
  ] === false;

/**
 * Saves the wardrobe chosen and that the question was answered. Closing the
 * prompt (`gender` null) keeps the default wardrobe and does not ask again.
 */
const chooseWardrobe = (gender: number | null): void => {
  if (gender !== null) {
    userStore.setGender(gender);
    updateGender(gender);
  }
  const profilSettings = {
    ...userStore.profilSettings,
    [WARDROBE_CHOSEN]: true,
  };
  userStore.setProfilSettings(profilSettings);
  updateSettings(userStore.emailSettings, profilSettings);
};

/**
 * On a new user's first login: asks which wardrobe (male, female or
 * non-binary) the clothing categories should follow. It can be changed in
 * the settings at any time.
 */
export const WardrobePrompt: React.FC = observer(() => {
  const { t } = useTranslation();

  return (
    <Modal
      className="wardrobePrompt"
      open={needsWardrobeChoice()}
      title={t("profile.wardrobePromptTitle")}
      onCancel={() => chooseWardrobe(null)}
      footer={null}
      centered
      destroyOnHidden
      maskClosable={false}
    >
      <p>{t("profile.wardrobePromptText")}</p>
      <div className="wardrobePrompt__options">
        {WARDROBES.map(({ value, labelKey }) => (
          <Button
            key={value}
            className="wardrobePrompt__option"
            onClick={() => chooseWardrobe(value)}
          >
            {t(labelKey)}
          </Button>
        ))}
      </div>
      <Typography.Text type="secondary" className="wardrobePrompt__notice">
        <Trans
          i18nKey="profile.wardrobePromptNotice"
          components={{
            // Opens the settings on the wardrobe, highlighted: the prompt
            // closes, keeping the current wardrobe
            settingsLink: (
              <Link
                className="wardrobePrompt__settingsLink"
                to="/editsettings#wardrobe"
                onClick={() => chooseWardrobe(null)}
              />
            ),
          }}
        />
      </Typography.Text>
    </Modal>
  );
});
