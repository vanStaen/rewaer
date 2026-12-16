import React from "react";
import { Tooltip } from "antd";
import type { TooltipProps } from "antd";

import { isTouchScreen } from "@helpers/touchScreen";

export const TAP_TOOLTIP_CLASS = "rwTooltip--touch";

/**
 * Tooltip that also works on touch screens, for content a touch user needs
 * on an element that does nothing when tapped (info icon, badge, avatar).
 * With a mouse it opens on hover; on touch screens, which have no hover, a
 * tap opens it and a tap on it or anywhere else closes it. Its class keeps
 * it from being hidden there, as style/touchAntd.less hides other tooltips.
 * Not for buttons or links: their tap must run their action.
 */
export const TapTooltip: React.FC<Omit<TooltipProps, "trigger">> = ({
  rootClassName,
  ...props
}) => (
  <Tooltip
    {...props}
    trigger={isTouchScreen() ? "click" : "hover"}
    rootClassName={`${TAP_TOOLTIP_CLASS} ${rootClassName ?? ""}`.trim()}
  />
);
