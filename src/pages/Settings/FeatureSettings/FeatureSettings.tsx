import React from "react";
import { Modal, Switch } from "antd";
import { observer } from "mobx-react";
import {
  BulbOutlined,
  EyeInvisibleOutlined,
  InfoCircleOutlined,
  RobotOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { confirmDialog } from "@helpers/confirmAction";
import { FEATURE_SETTINGS, Feature, isFeatureHidden } from "@helpers/features";
import { DetailCard } from "@pages/Items/ItemDetail/components/DetailCard/DetailCard";
import { SettingRow } from "../components/SettingRow/SettingRow";
import {
  becomeInvisible,
  becomeVisible,
  isInvisible,
} from "../actions/invisibility";
import { setProfilSetting } from "../actions/toggleSetting";

const FEATURES: { feature: Feature; icon: React.ReactNode }[] = [
  { feature: "moodboard", icon: <BulbOutlined /> },
  { feature: "assistant", icon: <RobotOutlined /> },
  { feature: "profile", icon: <UserOutlined /> },
];

/** The features the user can hide: all of them are shown by default */
export const FeatureSettings: React.FC = observer(() => {
  const { t } = useTranslation();
  const [modal, contextHolder] = Modal.useModal();

  const setShown = (feature: Feature, isShown: boolean) => {
    // Without a profile, the user is invisible everywhere
    if (feature === "profile" && !isShown && !isInvisible()) {
      confirmDialog(modal.confirm, {
        icon: <EyeInvisibleOutlined />,
        title: t("settings.hideProfileConfirm"),
        content: t("settings.hideProfileConfirmText"),
        okText: t("settings.hideProfileOk"),
        cancelText: t("main.cancel"),
        danger: false,
        onOk: () => becomeInvisible({ hideProfile: true }),
      });
      return;
    }
    setProfilSetting(FEATURE_SETTINGS[feature], !isShown);
    // The profile is back, but the user stays invisible unless they choose
    if (feature === "profile" && isShown && isInvisible()) {
      confirmDialog(modal.confirm, {
        icon: <InfoCircleOutlined />,
        title: t("settings.stillInvisible"),
        content: t("settings.stillInvisibleText"),
        okText: t("settings.visibleConfirmOk"),
        cancelText: t("settings.stayInvisible"),
        danger: false,
        onOk: becomeVisible,
      });
    }
  };

  return (
    <DetailCard
      title={t("settings.features")}
      description={t("settings.featuresDescription")}
    >
      {FEATURES.map(({ feature, icon }) => (
        <SettingRow
          key={feature}
          id={FEATURE_SETTINGS[feature]}
          icon={icon}
          label={t(`menu.${feature}`)}
          tooltip={t(`settings.tooltips.${FEATURE_SETTINGS[feature]}`)}
          tooltipLabel={t("settings.help")}
        >
          <Switch
            aria-label={t(`menu.${feature}`)}
            checked={!isFeatureHidden(feature)}
            onChange={(checked) => setShown(feature, checked)}
          />
        </SettingRow>
      ))}
      {contextHolder}
    </DetailCard>
  );
});
