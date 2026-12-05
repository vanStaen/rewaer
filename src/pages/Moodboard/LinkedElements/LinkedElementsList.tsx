import React from "react";
import { Tooltip } from "antd";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { getItemPath, getLookPath } from "@helpers/routes";
import { Inspiration } from "@type/inspirationTypes";
import { LinkedElementThumb } from "./LinkedElementThumb";

import "./LinkedElements.less";

interface LinkedElementsListProps {
  inspiration: Pick<Inspiration, "linkedItems" | "linkedLooks">;
  /** card: small pictures; panel: pictures with their titles */
  variant?: "card" | "panel";
}

/**
 * The items and looks an inspiration is linked to, each a link to its page.
 */
export const LinkedElementsList: React.FC<LinkedElementsListProps> = ({
  inspiration,
  variant = "card",
}) => {
  const { t } = useTranslation();
  const entries = [
    ...(inspiration.linkedItems ?? []).map((element) => ({
      kind: "item" as const,
      element,
      to: getItemPath(element.id),
    })),
    ...(inspiration.linkedLooks ?? []).map((element) => ({
      kind: "look" as const,
      element,
      to: getLookPath(element.id),
    })),
  ];
  if (entries.length === 0) return null;

  return (
    <ul
      className={`linkedElements__list linkedElements--${variant}`}
      aria-label={t("inspirationLinks.linkedTo")}
      data-testid="inspiration-linked-elements"
    >
      {entries.map(({ kind, element, to }) => {
        const title =
          element.title ||
          (kind === "item"
            ? t("inspirationLinks.untitledItem")
            : t("inspirationLinks.untitledLook"));
        return (
          <li key={`${kind}-${element.id}`} className="linkedElements__entry">
            <Tooltip title={variant === "card" ? title : undefined}>
              <Link to={to} className="linkedElements__link" aria-label={title}>
                <LinkedElementThumb kind={kind} element={element} />
                {variant === "panel" && (
                  <span className="linkedElements__title">{title}</span>
                )}
              </Link>
            </Tooltip>
          </li>
        );
      })}
    </ul>
  );
};
