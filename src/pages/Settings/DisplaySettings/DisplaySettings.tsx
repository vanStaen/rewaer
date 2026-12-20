import React from "react";
import { Segmented, Select, Switch } from "antd";
import { observer } from "mobx-react";
import {
  AppstoreOutlined,
  BulbOutlined,
  ContainerOutlined,
  DesktopOutlined,
  ExclamationCircleOutlined,
  LockOutlined,
  MoonOutlined,
  PictureOutlined,
  SkinOutlined,
  SunOutlined,
  TranslationOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { userStore } from "@stores/userStore/userStore.js";
import { pageStore } from "@stores/pageStore/pageStore.js";
import { LOCALES } from "@lib/data/locales";
import { updateLanguage, updateGender } from "@stores/userStore/userApi";
import { DetailCard } from "@pages/Items/ItemDetail/components/DetailCard/DetailCard";
import { SettingRow } from "../components/SettingRow/SettingRow";
import { setProfilSetting } from "../actions/toggleSetting";
import "./DisplaySettings.less";

type ThemeMode = "light" | "dark" | "system";

const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "fr", label: "Français" },
  { value: "de", label: "Deutsch" },
];

const selectProps = {
  variant: "borderless" as const,
  popupMatchSelectWidth: false,
  placement: "bottomRight" as const,
  className: "settingRow__select",
};

export const DisplaySettings: React.FC = observer(() => {
  const { i18n, t } = useTranslation();
  const language = i18n.language?.slice(0, 2);

  const changeLanguageHandler = (value: string): void => {
    const locale = LOCALES[value as keyof typeof LOCALES];
    if (locale) {
      i18n.changeLanguage(locale);
    }
    updateLanguage(value);
  };

  const changeGenderHandler = (value: number): void => {
    userStore.setGender(value);
    updateGender(value);
  };

  // Icon only; the name is read by screen readers and shown on hover
  const themeOptions = (
    [
      { value: "light", icon: <SunOutlined />, name: t("settings.themeLight") },
      { value: "dark", icon: <MoonOutlined />, name: t("settings.themeDark") },
      {
        value: "system",
        icon: <DesktopOutlined />,
        name: t("settings.themeSystem"),
      },
    ] as const
  ).map(({ value, icon, name }) => ({
    value,
    title: name,
    label: (
      <span className="displaySettings__themeOption">
        <span aria-hidden="true">{icon}</span>
        <span className="displaySettings__srOnly">{name}</span>
      </span>
    ),
  }));

  return (
    <DetailCard title={t("settings.display")}>
      <SettingRow
        // Anchor of the link in the wardrobe prompt of the first login
        id="wardrobe"
        icon={<SkinOutlined />}
        label={t("settings.wardrobe")}
        tooltip={t("settings.tooltips.wardrobe")}
        tooltipLabel={t("settings.help")}
        description={t("profile.genderBasedGarderobe")}
      >
        <Select
          {...selectProps}
          aria-label={t("settings.wardrobe")}
          value={userStore.gender ?? undefined}
          onChange={changeGenderHandler}
          options={[
            { value: 1, label: t("profile.male") },
            { value: 2, label: t("profile.female") },
            {
              value: 3,
              label: (
                <span title={t("profile.tooltipNB")}>
                  {t("profile.nonbinary")}
                </span>
              ),
            },
          ]}
        />
      </SettingRow>
      <SettingRow icon={<TranslationOutlined />} label={t("settings.language")}>
        <Select
          {...selectProps}
          aria-label={t("settings.language")}
          value={language}
          onChange={changeLanguageHandler}
          options={LANGUAGES}
        />
      </SettingRow>
      <SettingRow
        icon={<BulbOutlined />}
        label={t("settings.theme")}
        tooltip={t("settings.tooltips.theme")}
        tooltipLabel={t("settings.help")}
      >
        <Segmented<ThemeMode>
          className="displaySettings__theme"
          aria-label={t("settings.theme")}
          value={pageStore.themeMode as ThemeMode}
          onChange={(value) => pageStore.setThemeMode(value)}
          options={themeOptions}
        />
      </SettingRow>
      <SettingRow
        icon={<ContainerOutlined />}
        label={t("profile.settingShowArchived")}
        tooltip={t("settings.tooltips.displayArchived")}
        tooltipLabel={t("settings.help")}
      >
        <Switch
          aria-label={t("profile.settingShowArchived")}
          checked={userStore.profilSettings.displayArchived}
          onChange={(checked) => setProfilSetting("displayArchived", checked)}
        />
      </SettingRow>
      <SettingRow
        icon={<LockOutlined />}
        label={t("profile.settingHidePrivate")}
        tooltip={t("settings.tooltips.hidePrivate")}
        tooltipLabel={t("settings.help")}
      >
        <Switch
          aria-label={t("profile.settingHidePrivate")}
          checked={!!userStore.profilSettings.hidePrivate}
          onChange={(checked) => setProfilSetting("hidePrivate", checked)}
        />
      </SettingRow>
      <SettingRow
        icon={<AppstoreOutlined />}
        label={t("profile.settingShowLookItemGrid")}
        tooltip={t("settings.tooltips.showLookItemGrid")}
        tooltipLabel={t("settings.help")}
      >
        <Switch
          aria-label={t("profile.settingShowLookItemGrid")}
          checked={!!userStore.profilSettings.showLookItemGrid}
          onChange={(checked) => setProfilSetting("showLookItemGrid", checked)}
        />
      </SettingRow>
      <SettingRow
        icon={<ExclamationCircleOutlined />}
        label={t("profile.settingShowMissingInfo")}
        tooltip={t("settings.tooltips.showMissingInfo")}
        tooltipLabel={t("settings.help")}
      >
        <Switch
          aria-label={t("profile.settingShowMissingInfo")}
          checked={userStore.profilSettings.showMissingInfo !== false}
          onChange={(checked) => setProfilSetting("showMissingInfo", checked)}
        />
      </SettingRow>
      <SettingRow
        // Anchor of the link in the hint of one's own profile
        id="profileLooksWithPictureOnly"
        icon={<PictureOutlined />}
        label={t("profile.profileLooksWithPictureOnly")}
        tooltip={t("settings.tooltips.profileLooksWithPictureOnly")}
        tooltipLabel={t("settings.help")}
      >
        <Switch
          aria-label={t("profile.profileLooksWithPictureOnly")}
          checked={!!userStore.profilSettings.profileLooksWithPictureOnly}
          onChange={(checked) =>
            setProfilSetting("profileLooksWithPictureOnly", checked)
          }
        />
      </SettingRow>
    </DetailCard>
  );
});
