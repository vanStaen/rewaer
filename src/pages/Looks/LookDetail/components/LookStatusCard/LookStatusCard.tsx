import React from "react";
import { Select } from "antd";
import {
  ContainerOutlined,
  GlobalOutlined,
  LockOutlined,
  MessageOutlined,
  RetweetOutlined,
  SkinOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { Look } from "@type/lookTypes";
import {
  DetailCard,
  DetailRow,
} from "@pages/Items/ItemDetail/components/DetailCard/DetailCard";
import { getProfilePath } from "@helpers/routes";
import { LookChanges } from "../../helpers/saveLookChanges";
import { LookReposts } from "./LookReposts";

import "@pages/Items/ItemDetail/components/ItemStatusCard/ItemStatusCard.less";
import "./LookStatusCard.less";

interface LookStatusCardProps {
  look: Look;
  isSharedLook: boolean;
  onChange: (changes: LookChanges) => void;
}

/**
 * Status, visibility and origin of a look: for a look another user created
 * for its owner, who styled it and the note they left. For one's own look,
 * once reposted, the moodboards it was reposted on.
 */
export const LookStatusCard: React.FC<LookStatusCardProps> = ({
  look,
  isSharedLook,
  onChange,
}) => {
  const { t } = useTranslation();

  const selectProps = {
    variant: "borderless" as const,
    popupMatchSelectWidth: false,
    placement: "bottomRight" as const,
  };

  return (
    <DetailCard title={t("lookDetail.aboutLook")}>
      <div className="itemStatusCard__rows">
        <DetailRow
          icon={look.private ? <LockOutlined /> : <GlobalOutlined />}
          label={t("lookDetail.visibility")}
        >
          <Select
            {...selectProps}
            className={`itemStatusCard__select itemStatusCard__select--pill ${
              look.private ? "itemStatusCard__select--neutral" : ""
            }`}
            aria-label={t("lookDetail.visibility")}
            value={Boolean(look.private)}
            disabled={isSharedLook || !look.active}
            onChange={(value: boolean) => onChange({ private: value })}
            options={[
              { value: false, label: t("lookDetail.public") },
              { value: true, label: t("lookDetail.private") },
            ]}
          />
        </DetailRow>
        <DetailRow
          icon={<ContainerOutlined />}
          label={t("lookDetail.organisation")}
        >
          <Select
            {...selectProps}
            className="itemStatusCard__select"
            aria-label={t("lookDetail.organisation")}
            value={look.active}
            disabled={isSharedLook}
            onChange={(value: boolean) => onChange({ active: value })}
            options={[
              { value: true, label: t("lookDetail.active") },
              { value: false, label: t("lookDetail.archived") },
            ]}
          />
        </DetailRow>
        {look.stylist !== undefined && (
          <DetailRow icon={<SkinOutlined />} label={t("lookDetail.styledBy")}>
            <span className="lookStatusCard__value">
              {look.stylist ? (
                <Link
                  to={getProfilePath(look.stylist.userName)}
                  className="lookStatusCard__stylist"
                  data-testid="look-stylist"
                >
                  {look.stylist.userName}
                </Link>
              ) : (
                t("lookDetail.formerMember")
              )}
            </span>
          </DetailRow>
        )}
        {!isSharedLook && Boolean(look.repostCount) && (
          <DetailRow icon={<RetweetOutlined />} label={t("lookDetail.reposts")}>
            <LookReposts lookId={look.id} count={look.repostCount ?? 0} />
          </DetailRow>
        )}
        {look.stylistNote && (
          // The note is text of any length: under its label, full width
          <div className="detailRow lookStatusCard__note">
            <div className="detailRow__label">
              <span className="detailRow__icon" aria-hidden="true">
                <MessageOutlined />
              </span>
              {t("lookDetail.stylistNote")}
            </div>
            <blockquote
              className="lookStatusCard__noteText"
              data-testid="look-stylist-note"
            >
              {look.stylistNote}
            </blockquote>
          </div>
        )}
      </div>
    </DetailCard>
  );
};
