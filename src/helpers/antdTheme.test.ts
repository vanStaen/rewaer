import { theme } from "antd";

import { ACCENT, getAntdTheme } from "./antdTheme";
import { TOUCH_COMPONENT_TOKENS } from "./touchScreen";

describe("getAntdTheme", () => {
  it("uses the light green accent as primary color in light mode", () => {
    const config = getAntdTheme(false);
    expect(config.token?.colorPrimary).toBe(ACCENT.light);
    expect(config.algorithm).toBeUndefined();
  });

  it("uses the dark green accent and dark algorithm in dark mode", () => {
    const config = getAntdTheme(true);
    expect(config.token?.colorPrimary).toBe(ACCENT.dark);
    expect(config.token?.colorBgBase).toBe("#262c29");
    expect(config.algorithm).toBe(theme.darkAlgorithm);
  });

  it("derives a green (not blue) focus/hover color for controls", () => {
    const tokens = theme.getDesignToken(getAntdTheme(false));
    expect(tokens.colorPrimaryHover).not.toBe("#4096ff");
    expect(tokens.colorPrimary).toBe(ACCENT.light);
  });

  it("gives menus and select lists 44px rows on touch screens only", () => {
    expect(getAntdTheme(false).components).toBeUndefined();
    expect(getAntdTheme(false, true).components).toEqual(
      TOUCH_COMPONENT_TOKENS,
    );
    expect(getAntdTheme(true, true).components?.Select?.optionHeight).toBe(44);
  });
});
