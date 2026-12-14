import React from "react";
import { useTranslation } from "react-i18next";

import { DetailCard } from "@pages/Items/ItemDetail/components/DetailCard/DetailCard";
import { LegalLinks } from "@components/LegalLinks/LegalLinks";

import "./PrivacyLegal.less";

/**
 * The privacy policy, terms and legal notice, also from the settings: in the
 * iOS app, the footer under long lists is hard to reach, and the App Store
 * asks for the privacy policy to be easy to find in the app
 */
export const PrivacyLegal: React.FC = () => {
  const { t } = useTranslation();

  return (
    <DetailCard
      className="privacyLegal"
      id="privacy"
      title={t("settings.privacyLegal")}
      description={t("settings.privacyLegalDescription")}
    >
      <LegalLinks className="privacyLegal__links" />
    </DetailCard>
  );
};
