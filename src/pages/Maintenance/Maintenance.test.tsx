import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";

import { Maintenance } from "./Maintenance";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock("@components/LanguageDropDown/LanguageDropDown", () => ({
  LanguageDropDown: () => null,
}));
jest.mock("@components/LoginForm/LoginForm", () => ({
  LoginForm: () => <div data-testid="login-form" />,
}));
jest.mock("@stores/authStore/authStore", () => ({
  authStore: { hasAccess: false, logout: jest.fn() },
}));
jest.mock("@stores/maintenanceStore/maintenanceStore", () => ({
  maintenanceStore: { message: "" },
}));

const { authStore } = jest.requireMock("@stores/authStore/authStore");
const { maintenanceStore } = jest.requireMock(
  "@stores/maintenanceStore/maintenanceStore",
);

describe("Maintenance", () => {
  beforeEach(() => {
    authStore.hasAccess = false;
    maintenanceStore.message = "";
  });

  it("tells the app is offline for maintenance", () => {
    render(<Maintenance />);
    expect(screen.getByText("maintenance.title")).toBeInTheDocument();
    expect(screen.getByText("maintenance.text")).toBeInTheDocument();
  });

  it("shows the message of the admin, when there is one", () => {
    maintenanceStore.message = "Back around 14:00";
    render(<Maintenance />);
    expect(screen.getByText("Back around 14:00")).toBeInTheDocument();
  });

  it("lets the admin log in", () => {
    render(<Maintenance />);
    expect(screen.queryByTestId("login-form")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("maintenance.adminLogin"));
    expect(screen.getByTestId("login-form")).toBeInTheDocument();
    fireEvent.click(screen.getByText("maintenance.back"));
    expect(screen.getByText("maintenance.title")).toBeInTheDocument();
  });

  it("lets a logged in user log out", () => {
    authStore.hasAccess = true;
    render(<Maintenance />);
    fireEvent.click(screen.getByText("menu.logout"));
    expect(authStore.logout).toHaveBeenCalled();
  });
});
