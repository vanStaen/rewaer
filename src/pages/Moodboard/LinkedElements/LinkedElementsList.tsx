import React from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { getItemPath, getLookPath } from "@helpers/routes";
import { Inspiration } from "@type/inspirationTypes";
import { LinkedElementThumb } from "./LinkedElementThumb";

import "./LinkedElements.less";

interface LinkedElementsListProps {
  inspiration: Pick<Inspiration, "linkedItems" | "linkedLooks">;
}

/**
 * The items and looks an inspiration is linked to, as a titled strip of
 * tiles, each a link to its page.
 */
export const LinkedElementsList: React.FC<LinkedElementsListProps> = ({
  inspiration,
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
