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
  /** card: a row of small pictures; panel: a titled strip of tiles */
  variant?: "card" | "panel";
}

// Pictures shown on a card, the others are counted ("+2")
const CARD_SHOWN = 4;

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
      title: element.title || t("inspirationLinks.untitledItem"),
    })),
    ...(inspiration.linkedLooks ?? []).map((element) => ({
      kind: "look" as const,
      element,
      to: getLookPath(element.id),
      title: element.title || t("inspirationLinks.untitledLook"),
    })),
  ];
  if (entries.length === 0) return null;

  if (variant === "card") {
    const shown = entries.slice(0, CARD_SHOWN);
    const hidden = entries.length - shown.length;
    return (
      <ul
        className="linkedElements__row"
        aria-label={t("inspirationLinks.linkedTo")}
        data-testid="inspiration-linked-elements"
      >
        {shown.map(({ kind, element, to, title }) => (
          <li key={`${kind}-${element.id}`}>
            <Tooltip title={title}>
              <Link to={to} className="linkedElements__chip" aria-label={title}>
                <LinkedElementThumb kind={kind} element={element} />
              </Link>
            </Tooltip>
          </li>
        ))}
        {hidden > 0 && (
          <li className="linkedElements__more" aria-hidden="true">
            +{hidden}
          </li>
        )}
      </ul>
    );
  }

  return (
    <section
      className="linkedElements__panel"
      aria-label={t("inspirationLinks.linkedTo")}
    >
      <h3 className="linkedElements__heading">
        {t("inspirationLinks.linkedTo")}
        <span className="linkedElements__headingCount">{entries.length}</span>
      </h3>
      <ul
        className="linkedElements__strip"
        data-testid="inspiration-linked-elements"
      >
        {entries.map(({ kind, element, to, title }) => (
          <li key={`${kind}-${element.id}`}>
            <Link to={to} className="linkedElements__tile" aria-label={title}>
              <LinkedElementThumb
                kind={kind}
                element={element}
                className={`linkedElements__picture--${kind}`}
              />
              <span className="linkedElements__tileTitle" aria-hidden="true">
                {title}
              </span>
              <span className="linkedElements__tileKind" aria-hidden="true">
                {kind === "item"
                  ? t("inspirationLinks.item")
                  : t("inspirationLinks.look")}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};
