import { theme } from "antd";
import type { ThemeConfig } from "antd";

import { TOUCH_COMPONENT_TOKENS } from "./touchScreen";

// Rewaer green, same values as --rw-accent in style/theme.less
export const ACCENT = { light: "#2f5442", dark: "#8fc0a6" };

/**
 * Global antd theme. colorPrimary drives hover, focus and active states of
 * every antd control (buttons, inputs, selects, …), so they use the Rewaer
 * green instead of antd's default blue. On touch screens, list rows in
 * menus and select popups get iOS-sized tap targets.
 */
export const getAntdTheme = (
  isDarkMode: boolean,
  touchScreen = false,
): ThemeConfig => {
  const accent = isDarkMode ? ACCENT.dark : ACCENT.light;
  return {
    ...(isDarkMode ? { algorithm: theme.darkAlgorithm } : {}),
    token: {
      colorPrimary: accent,
      ...(isDarkMode ? { colorBgBase: "#262c29" } : {}),
    },
    ...(touchScreen ? { components: TOUCH_COMPONENT_TOKENS } : {}),
  };
};
