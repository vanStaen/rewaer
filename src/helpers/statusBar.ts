import { isNativeApp } from "@helpers/platform";

/**
 * Colors the time and the battery of the native app's status bar for the
 * theme of the app: dark on the light theme, light on the dark one. Without
 * it they follow the system, whose mode can differ from the theme chosen in
 * the app. Does nothing on the website.
 */
export const setStatusBarTheme = async (isDarkMode: boolean): Promise<void> => {
  if (!isNativeApp()) return;
  try {
    const { SystemBars, SystemBarsStyle } = await import("@capacitor/core");
    // Capacitor names the styles after the background, not the text
    await SystemBars.setStyle({
      style: isDarkMode ? SystemBarsStyle.Dark : SystemBarsStyle.Light,
    });
  } catch (error) {
    console.error(error);
  }
};
