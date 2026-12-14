import React from "react";
import { Avatar } from "antd";

import "./ContactView.less";

/** The picture of "rewaer", the team, in the inbox: the brand's initial */
export const RewaerAvatar: React.FC<{ size: number }> = ({ size }) => (
  <Avatar className="contactView__avatar" size={size} aria-hidden="true">
    r
  </Avatar>
);
