import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";

import { isTouchScreen } from "@helpers/touchScreen";
import { SettingRow } from "./SettingRow";

jest.mock("@helpers/touchScreen", () => ({
  isTouchScreen: jest.fn(),
}));

const mockedIsTouchScreen = isTouchScreen as jest.MockedFunction<
  typeof isTouchScreen
>;

const renderRow = () =>
  render(
    <SettingRow icon={<span />} label="Name" tooltip="Help text">
      <button type="button">Toggle</button>
    </SettingRow>,
  );

describe("SettingRow", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("opens the tooltip with a tap on the (?) on touch screens", () => {
    mockedIsTouchScreen.mockReturnValue(true);
    renderRow();

    expect(screen.queryByText("Help text")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Help" }));
    act(() => {
      jest.runAllTimers();
    });

    expect(screen.getByText("Help text")).toBeInTheDocument();
    // Without it, touchAntd.less hides the tooltip on touch screens
    expect(screen.getByText("Help text").closest(".ant-tooltip")).toHaveClass(
      "rwTooltip--touch",
    );
  });

  it("opens the tooltip on hover with a mouse", () => {
    mockedIsTouchScreen.mockReturnValue(false);
    renderRow();

    fireEvent.mouseEnter(screen.getByRole("button", { name: "Help" }));
    act(() => {
      jest.runAllTimers();
    });

    expect(screen.getByText("Help text")).toBeInTheDocument();
  });

  it("shows no (?) without a tooltip", () => {
    render(<SettingRow icon={<span />} label="Name" />);

    expect(
      screen.queryByRole("button", { name: "Help" }),
    ).not.toBeInTheDocument();
  });
});
