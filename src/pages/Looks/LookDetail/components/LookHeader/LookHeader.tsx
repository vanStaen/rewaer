import React from "react";
import { EditOutlined, HeartFilled } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { Look } from "@type/lookTypes";
import { LookActionsMenu } from "./LookActionsMenu";

import "./LookHeader.less";

interface LookHeaderProps {
  look: Look;
  /** Shown above the title (the look category) */
  eyebrow: string | null;
  subtitle: string[];
  isSharedLook: boolean;
  onEdit: () => void;
}

export const LookHeader: React.FC<LookHeaderProps> = ({
  look,
  eyebrow,
  subtitle,
  isSharedLook,
  onEdit,
}) => {
  const { t } = useTranslation();

  return (
    <header className="lookHeader">
      <div className="lookHeader__text">
        {eyebrow && <p className="lookHeader__eyebrow">{eyebrow}</p>}
        <h1 className="lookHeader__title">
          {look.title}
          {look.favorite && (
            <HeartFilled
              className="lookHeader__favorite"
              aria-label={t("main.markAsFavorite")}
            />
          )}
        </h1>
        {subtitle.length > 0 && (
          <p className="lookHeader__subtitle">
            {subtitle.map((part, index) => (
              <React.Fragment key={`${part}-${index}`}>
                {index > 0 && <span aria-hidden="true">/</span>}
                {part}
              </React.Fragment>
            ))}
          </p>
        )}
        {isSharedLook && (
          <p className="lookHeader__sharedBy">
            {t("lookDetail.sharedBy", { userName: look.user?.userName })}
          </p>
        )}
      </div>

      {!isSharedLook && (
        <div className="lookHeader__actions">
          <button
            type="button"
            className="lookHeader__button"
            onClick={onEdit}
            disabled={!look.active}
          >
            <EditOutlined />
            {t("lookDetail.editLook")}
          </button>
          <LookActionsMenu look={look} />
        </div>
      )}
    </header>
  );
};
