import { theme } from "antd";
import type { ThemeConfig } from "antd";

// Rewaer green, same values as --rw-accent in style/theme.less
export const ACCENT = { light: "#2f5442", dark: "#8fc0a6" };

/**
 * Global antd theme. colorPrimary drives hover, focus and active states of
 * every antd control (buttons, inputs, selects, …), so they use the Rewaer
 * green instead of antd's default blue.
 */
export const getAntdTheme = (isDarkMode: boolean): ThemeConfig => {
  const accent = isDarkMode ? ACCENT.dark : ACCENT.light;
  return {
    ...(isDarkMode ? { algorithm: theme.darkAlgorithm } : {}),
    token: {
      colorPrimary: accent,
      ...(isDarkMode ? { colorBgBase: "#262c29" } : {}),
    },
  };
};
