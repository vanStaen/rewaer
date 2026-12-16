import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";

import { isTouchScreen } from "@helpers/touchScreen";
import { TapTooltip, TAP_TOOLTIP_CLASS } from "./TapTooltip";

jest.mock("@helpers/touchScreen", () => ({
  isTouchScreen: jest.fn(),
}));

const mockedIsTouchScreen = isTouchScreen as jest.MockedFunction<
  typeof isTouchScreen
>;

const renderTooltip = () =>
  render(
    <TapTooltip title="Help text" rootClassName="extra">
      <span>Anchor</span>
    </TapTooltip>,
  );

const runTimers = () =>
  act(() => {
    jest.runAllTimers();
  });

describe("TapTooltip", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("opens with a tap on touch screens, and stays visible there", () => {
    mockedIsTouchScreen.mockReturnValue(true);
    renderTooltip();

    fireEvent.mouseEnter(screen.getByText("Anchor"));
    runTimers();
    expect(screen.queryByText("Help text")).not.toBeInTheDocument();

    fireEvent.click(screen.getByText("Anchor"));
    runTimers();
    const tooltip = screen.getByText("Help text").closest(".ant-tooltip");
    // Without this class, touchAntd.less hides the tooltip on touch screens
    expect(tooltip).toHaveClass(TAP_TOOLTIP_CLASS);
    expect(tooltip).toHaveClass("extra");
  });

  it("opens on hover with a mouse", () => {
    mockedIsTouchScreen.mockReturnValue(false);
    renderTooltip();

    fireEvent.mouseEnter(screen.getByText("Anchor"));
    runTimers();

    expect(screen.getByText("Help text")).toBeInTheDocument();
  });
});
