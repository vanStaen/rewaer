import React from "react";
import { Modal, Switch } from "antd";
import { observer } from "mobx-react";
import {
  BulbOutlined,
  ClockCircleOutlined,
  EyeInvisibleOutlined,
  EyeOutlined,
  IdcardOutlined,
  SearchOutlined,
  SkinOutlined,
  StopOutlined,
  TeamOutlined,
  UsergroupAddOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { userStore } from "@stores/userStore/userStore.js";
import { confirmDialog } from "@helpers/confirmAction";
import { DetailCard } from "@pages/Items/ItemDetail/components/DetailCard/DetailCard";
import { SettingRow } from "../components/SettingRow/SettingRow";
import {
  PrivacySettingKey,
  becomeInvisible,
  becomeVisible,
  isInvisible,
  setPrivacySetting,
} from "../actions/invisibility";

const PRIVACY_SETTINGS: {
  key: PrivacySettingKey;
  label: string;
  icon: React.ReactNode;
  /** The setting is explained in a tooltip (settings.tooltips.<key>) */
  hasTooltip?: boolean;
}[] = [
  {
    key: "showLastSeenOnline",
    label: "profile.settingShowLastOnline",
    icon: <ClockCircleOutlined />,
    hasTooltip: true,
  },
  {
    key: "showLastName",
    label: "profile.settingShowLastName",
    icon: <IdcardOutlined />,
    hasTooltip: true,
  },
  {
    key: "hideProfilToStrangers",
    label: "profile.settingHideAccount",
    icon: <EyeInvisibleOutlined />,
    hasTooltip: true,
  },
  {
    key: "hideLooksToStrangers",
    label: "profile.hideLooksToStrangers",
    icon: <SearchOutlined />,
    hasTooltip: true,
  },
  {
    key: "hideItemsToStrangers",
    label: "profile.hideItemsToStrangers",
    icon: <SkinOutlined />,
    hasTooltip: true,
  },
  {
    key: "showPrivateToFriends",
    label: "profile.showPrivateToFriends",
    icon: <TeamOutlined />,
    hasTooltip: true,
  },
  {
    key: "inspirationsFromFriendsOnly",
    label: "profile.inspirationsFromFriendsOnly",
    icon: <BulbOutlined />,
    hasTooltip: true,
  },
  {
    key: "looksFromFriendsOnly",
    label: "profile.looksFromFriendsOnly",
    icon: <UsergroupAddOutlined />,
    hasTooltip: true,
  },
];

export const ProfileSettings: React.FC = observer(() => {
  const { t } = useTranslation();
  const [modal, contextHolder] = Modal.useModal();

  // Changes every privacy setting below: asked first
  const confirmInvisible = (invisible: boolean) => {
    const text = invisible ? "invisibleConfirm" : "visibleConfirm";
    confirmDialog(modal.confirm, {
      icon: invisible ? <EyeInvisibleOutlined /> : <EyeOutlined />,
      title: t(`settings.${text}`),
      content: t(`settings.${text}Text`),
      okText: t(`settings.${text}Ok`),
      cancelText: t("main.cancel"),
      danger: false,
      onOk: () => (invisible ? becomeInvisible() : becomeVisible()),
    });
  };

  return (
    <DetailCard
      title={t("settings.privacy")}
      description={t("settings.privacyDescription")}
    >
      <SettingRow
        id="invisibleEverywhere"
        className="settingRow--featured"
        icon={<StopOutlined />}
        label={<strong>{t("settings.invisibleEverywhere")}</strong>}
        description={t("settings.invisibleEverywhereDescription")}
        tooltip={t("settings.tooltips.invisibleEverywhere")}
        tooltipLabel={t("settings.help")}
      >
        <Switch
          aria-label={t("settings.invisibleEverywhere")}
          checked={isInvisible()}
          onChange={confirmInvisible}
        />
      </SettingRow>
      {PRIVACY_SETTINGS.map(({ key, label, icon, hasTooltip }) => (
        <SettingRow
          key={key}
          id={key}
          icon={icon}
          label={t(label)}
          tooltip={hasTooltip ? t(`settings.tooltips.${key}`) : undefined}
          tooltipLabel={t("settings.help")}
        >
          <Switch
            aria-label={t(label)}
            checked={Boolean(userStore.profilSettings[key])}
            onChange={(checked) => setPrivacySetting(key, checked)}
          />
        </SettingRow>
      ))}
      {contextHolder}
    </DetailCard>
  );
});
