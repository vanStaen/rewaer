import React from "react";
import { Modal, Switch } from "antd";
import { observer } from "mobx-react";
import {
  MailOutlined,
  MessageOutlined,
  NotificationOutlined,
  StopOutlined,
  UserAddOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { userStore } from "@stores/userStore/userStore.js";
import { confirmDialog } from "@helpers/confirmAction";
import { DetailCard } from "@pages/Items/ItemDetail/components/DetailCard/DetailCard";
import { SettingRow } from "../components/SettingRow/SettingRow";
import { EmailSettingKey, setEmailSetting } from "../actions/toggleSetting";
import { getsNoEmails, resumeEmails, stopEmails } from "../actions/noEmails";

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
  const [modal, contextHolder] = Modal.useModal();

  // Changes every email setting below: asked first
  const confirmNoEmails = (stop: boolean) => {
    const text = stop ? "noEmailsConfirm" : "resumeEmailsConfirm";
    confirmDialog(modal.confirm, {
      icon: stop ? <StopOutlined /> : <MailOutlined />,
      title: t(`settings.${text}`),
      content: t(`settings.${text}Text`),
      okText: t(`settings.${text}Ok`),
      cancelText: t("main.cancel"),
      danger: false,
      onOk: stop ? stopEmails : resumeEmails,
    });
  };

  return (
    <DetailCard title={t("settings.notifications")}>
      <SettingRow
        id="noEmails"
        className="settingRow--featured"
        icon={<StopOutlined />}
        label={<strong>{t("settings.noEmails")}</strong>}
        description={t("settings.noEmailsDescription")}
        tooltip={t("settings.tooltips.noEmails")}
        tooltipLabel={t("settings.help")}
      >
        <Switch
          aria-label={t("settings.noEmails")}
          checked={getsNoEmails()}
          onChange={confirmNoEmails}
        />
      </SettingRow>
      {EMAIL_SETTINGS.map(({ key, label, icon }) => (
        <SettingRow key={key} icon={icon} label={t(label)}>
          <Switch
            aria-label={t(label)}
            checked={userStore.emailSettings[key]}
            onChange={(checked) => setEmailSetting(key, checked)}
          />
        </SettingRow>
      ))}
      {contextHolder}
    </DetailCard>
  );
});
