import React from "react";
import { QuestionCircleOutlined } from "@ant-design/icons";

import { TapTooltip } from "@components/TapTooltip/TapTooltip";

import "./SettingRow.less";

interface SettingRowProps {
  icon: React.ReactNode;
  label: React.ReactNode;
  /** Explanation shown in a tooltip, on a (?) next to the label */
  tooltip?: React.ReactNode;
  /** Accessible name of the (?) (default: "Help") */
  tooltipLabel?: string;
  /** Secondary text shown under the label */
  description?: React.ReactNode;
  /** Control shown on the right (switch, select, link, ...) */
  children?: React.ReactNode;
  className?: string;
  /** Anchor to link to the row (e.g. /editsettings#showPrivateToFriends) */
  id?: string;
}

/**
 * Row of a settings card: icon + label (+ description) on the left,
 * control on the right. Same look as the rows of the item detail page,
 * but the label can wrap over several lines.
 */
export const SettingRow: React.FC<SettingRowProps> = ({
  icon,
  label,
  description,
  tooltip,
  tooltipLabel = "Help",
  children,
  className,
  id,
}) => (
  <div id={id} className={`settingRow ${className ?? ""}`.trim()}>
    <div className="settingRow__main">
      <span className="settingRow__icon" aria-hidden="true">
        {icon}
      </span>
      <div className="settingRow__text">
        <div className="settingRow__label">
          {label}
          {tooltip && (
            <TapTooltip title={tooltip} styles={{ root: { maxWidth: 360 } }}>
              <span
                className="settingRow__help"
                role="button"
                tabIndex={0}
                aria-label={tooltipLabel}
                data-testid="settingRow-help"
              >
                <QuestionCircleOutlined />
              </span>
            </TapTooltip>
          )}
        </div>
        {description && (
          <div className="settingRow__description">{description}</div>
        )}
      </div>
    </div>
    {children && <div className="settingRow__control">{children}</div>}
  </div>
);
