import React from "react";

import "./DetailCard.less";

interface DetailCardProps {
  title: React.ReactNode;
  /** Content shown under the title, next to the action */
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  /** Anchor to link to the card (e.g. /editsettings#privacy) */
  id?: string;
  children?: React.ReactNode;
}

/** White bordered card used by every section of the item detail page */
export const DetailCard: React.FC<DetailCardProps> = ({
  title,
  description,
  action,
  className,
  id,
  children,
}) => (
  <section id={id} className={`detailCard ${className ?? ""}`.trim()}>
    <div className="detailCard__header">
      <div className="detailCard__heading">
        <h2 className="detailCard__title">{title}</h2>
        {description && (
          <div className="detailCard__description">{description}</div>
        )}
      </div>
      {action && <div className="detailCard__action">{action}</div>}
    </div>
    {children}
  </section>
);

interface DetailRowProps {
  icon: React.ReactNode;
  label: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

/** Row with an icon + label on the left and a value / control on the right */
export const DetailRow: React.FC<DetailRowProps> = ({
  icon,
  label,
  children,
  className,
}) => (
  <div className={`detailRow ${className ?? ""}`.trim()}>
    <div className="detailRow__label">
      <span className="detailRow__icon" aria-hidden="true">
        {icon}
      </span>
      {label}
    </div>
    <div className="detailRow__value">{children}</div>
  </div>
);
