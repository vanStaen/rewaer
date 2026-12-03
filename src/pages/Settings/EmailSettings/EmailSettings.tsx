import React from "react";
import { Switch } from "antd";
import { observer } from "mobx-react";
import {
  MessageOutlined,
  NotificationOutlined,
  UserAddOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { userStore } from "@stores/userStore/userStore.js";
import { DetailCard } from "@pages/Items/ItemDetail/components/DetailCard/DetailCard";
import { SettingRow } from "../components/SettingRow/SettingRow";
import { EmailSettingKey, setEmailSetting } from "../actions/toggleSetting";

const EMAIL_SETTINGS: {
  key: EmailSettingKey;
  label: string;
  icon: React.ReactNode;
}[] = [
  {
    key: "sendEmailFriendRequest",
    label: "profile.settingSendEmailOnFriendRequest",
    icon: <UserAddOutlined />,
  },
  {
    key: "sendEmailNewMessage",
    label: "profile.settingSendEmailWhenNewMessage",
    icon: <MessageOutlined />,
  },
  {
    key: "sendEmailMarketing",
    label: "profile.settingKeepMeInformedAboutRewaer",
    icon: <NotificationOutlined />,
  },
];

export const EmailSettings: React.FC = observer(() => {
  const { t } = useTranslation();

  return (
    <DetailCard
      title={t("settings.notifications")}
      description={userStore.email ?? undefined}
    >
      {EMAIL_SETTINGS.map(({ key, label, icon }) => (
        <SettingRow key={key} icon={icon} label={t(label)}>
          <Switch
            aria-label={t(label)}
            checked={userStore.emailSettings[key]}
            onChange={(checked) => setEmailSetting(key, checked)}
          />
        </SettingRow>
      ))}
    </DetailCard>
  );
});
