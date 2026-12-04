import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { EmailSettings } from "./EmailSettings";
import { userStore } from "@stores/userStore/userStore.js";
import { updateSettings } from "@stores/userStore/userApi";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

jest.mock("../../../stores/userStore/userStore.js", () => ({
  userStore: {
    email: "jane@example.com",
    emailSettings: {
      sendEmailFriendRequest: true,
      sendEmailNewMessage: false,
      sendEmailMarketing: true,
    },
    profilSettings: { displayArchived: false },
    setEmailSettings: jest.fn(),
  },
}));

jest.mock("@stores/userStore/userApi", () => ({
  updateSettings: jest.fn(),
}));

jest.mock("mobx-react", () => ({
  observer: (component: any) => component,
}));

const SETTINGS: [string, string][] = [
  ["sendEmailFriendRequest", "profile.settingSendEmailOnFriendRequest"],
  ["sendEmailNewMessage", "profile.settingSendEmailWhenNewMessage"],
  ["sendEmailMarketing", "profile.settingKeepMeInformedAboutRewaer"],
];

describe("EmailSettings", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders the notifications card without the user email", () => {
    render(<EmailSettings />);

    expect(
      screen.getByRole("heading", { name: "settings.notifications" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("jane@example.com")).not.toBeInTheDocument();
  });

  it("renders the switches with their current value", () => {
    render(<EmailSettings />);

    expect(screen.getAllByRole("switch")).toHaveLength(3);
    expect(screen.getByRole("switch", { name: SETTINGS[0][1] })).toBeChecked();
    expect(
      screen.getByRole("switch", { name: SETTINGS[1][1] }),
    ).not.toBeChecked();
    expect(screen.getByRole("switch", { name: SETTINGS[2][1] })).toBeChecked();
  });

  it.each(SETTINGS)("toggles %s and saves it", (key, label) => {
    render(<EmailSettings />);

    fireEvent.click(screen.getByRole("switch", { name: label }));

    const value = (userStore.emailSettings as Record<string, boolean>)[key];
    const expected = { ...userStore.emailSettings, [key]: !value };
    expect(userStore.setEmailSettings).toHaveBeenCalledWith(expected);
    expect(updateSettings).toHaveBeenCalledWith(
      expected,
      userStore.profilSettings,
    );
  });
});
