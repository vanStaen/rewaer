import React from "react";
import { Tooltip } from "antd";
import { QuestionCircleOutlined } from "@ant-design/icons";

import { isTouchScreen } from "@helpers/touchScreen";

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

// Touch screens have no hover: there, a tap on the (?) opens the tooltip,
// and a tap on it or anywhere else closes it again. rwTooltip--touch keeps
// it from being hidden, as touchAntd.less hides the other tooltips there.
const tooltipTrigger = (): "click" | "hover" =>
  isTouchScreen() ? "click" : "hover";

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
            <Tooltip
              title={tooltip}
              trigger={tooltipTrigger()}
              // Not hidden on touch screens (see style/touchAntd.less)
              rootClassName="rwTooltip--touch"
              styles={{ root: { maxWidth: 360 } }}
            >
              <span
                className="settingRow__help"
                role="button"
                tabIndex={0}
                aria-label={tooltipLabel}
                data-testid="settingRow-help"
              >
                <QuestionCircleOutlined />
              </span>
            </Tooltip>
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
