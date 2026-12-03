import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { UserSettings } from "./UserSettings";
import { resetPasswordLink } from "../actions/resetPasswordLink";
import { userStore } from "@stores/userStore/userStore.js";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

jest.mock("../../../stores/userStore/userStore.js", () => ({
  userStore: {
    userName: "jane",
    email: "jane@example.com",
    usernameChange: 0,
  },
}));

jest.mock("@lib/data/setup", () => ({
  MAX_USERNAME_CHANGE_ALLOWED: 3,
}));

jest.mock("./UserNameUpdate/UserNameUpdate.tsx", () => ({
  UserNameUpdate: ({ onClose }: { onClose: () => void }) => (
    <button data-testid="username-update" onClick={onClose}>
      close
    </button>
  ),
}));

jest.mock("../actions/resetPasswordLink", () => ({
  resetPasswordLink: jest.fn(() => Promise.resolve()),
}));

jest.mock("mobx-react", () => ({
  observer: (component: any) => component,
}));

describe("UserSettings", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    userStore.usernameChange = 0;
  });

  it("renders the account card with username and email", () => {
    render(<UserSettings />);

    expect(
      screen.getByRole("heading", { name: "settings.account" }),
    ).toBeInTheDocument();
    expect(screen.getByText("jane")).toBeInTheDocument();
    expect(screen.getByText("jane@example.com")).toBeInTheDocument();
    expect(screen.getByText("3 profile.changesLeft")).toBeInTheDocument();
  });

  it("opens and closes the username editor", () => {
    render(<UserSettings />);

    fireEvent.click(screen.getByRole("button", { name: "settings.change" }));
    expect(screen.getByTestId("username-update")).toBeInTheDocument();
    expect(screen.queryByText("jane")).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("username-update"));
    expect(screen.queryByTestId("username-update")).not.toBeInTheDocument();
    expect(screen.getByText("jane")).toBeInTheDocument();
  });

  it("hides the change link when no username change is left", () => {
    userStore.usernameChange = 3;

    render(<UserSettings />);

    expect(
      screen.queryByRole("button", { name: "settings.change" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("profile.MaxUserNameChange")).toBeInTheDocument();
  });

  it("sends a password reset link", () => {
    render(<UserSettings />);

    fireEvent.click(
      screen.getByRole("button", { name: "settings.sendResetLink" }),
    );

    expect(resetPasswordLink).toHaveBeenCalledTimes(1);
  });
});
