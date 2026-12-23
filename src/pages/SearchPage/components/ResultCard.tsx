import React from "react";
import { Link } from "react-router-dom";

interface ResultCardProps {
  /** Page the result leads to. Without link, the card is not clickable. */
  to: string | null;
  picture: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  meta?: React.ReactNode;
  badges?: string[];
  variant: "user" | "element";
  testId?: string;
}

/** Clickable card of a search result (a user, an item, a look or an inspiration) */
export const ResultCard: React.FC<ResultCardProps> = ({
  to,
  picture,
  title,
  subtitle,
  meta,
  badges,
  variant,
  testId,
}) => {
  const content = (
    <>
      <div className="search__cardMedia">
        {picture}
        {badges && badges.length > 0 && (
          <div className="search__badges">
            {badges.map((badge) => (
              <span className="search__badge" key={badge}>
                {badge}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="search__cardBody">
        <div className="search__cardTitle">{title}</div>
        {subtitle && <div className="search__cardSubtitle">{subtitle}</div>}
        {meta && <div className="search__cardMeta">{meta}</div>}
      </div>
    </>
  );

  const className = `search__card search__card--${variant}`;
  return to ? (
    <Link to={to} className={className} data-testid={testId}>
      {content}
    </Link>
  ) : (
    <div className={`${className} search__card--disabled`} data-testid={testId}>
      {content}
    </div>
  );
};
