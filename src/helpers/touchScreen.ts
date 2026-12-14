import type { ThemeConfig } from "antd";

// True on touch screens without a mouse: the iOS app, phones and tablets.
// Same media query as the touch rules in style/touchAntd.less.
export const TOUCH_SCREEN_QUERY = "(hover: none) and (pointer: coarse)";

export const isTouchScreen = (): boolean => {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia(TOUCH_SCREEN_QUERY).matches;
};

// antd component tokens for touch screens: list rows in dropdown menus and
// select popups are 44px high, the minimum tap target in Apple's Human
// Interface Guidelines (antd's defaults are about 32px).
export const TOUCH_COMPONENT_TOKENS: NonNullable<ThemeConfig["components"]> = {
  Dropdown: { paddingBlock: 11 },
  Select: { optionHeight: 44, optionPadding: "11px 12px" },
};
