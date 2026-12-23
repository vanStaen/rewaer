import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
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

const initialSettings = userStore.emailSettings;
const NO_EMAILS = {
  sendEmailFriendRequest: false,
  sendEmailNewMessage: false,
  sendEmailMarketing: false,
};
const toggleNoEmails = () =>
  fireEvent.click(screen.getByRole("switch", { name: "settings.noEmails" }));

describe("EmailSettings", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    userStore.emailSettings = initialSettings;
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

    expect(screen.getAllByRole("switch")).toHaveLength(4);
    expect(
      screen.getByRole("switch", { name: "settings.noEmails" }),
    ).not.toBeChecked();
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

  it("asks before turning every email off", async () => {
    render(<EmailSettings />);
    toggleNoEmails();
    const ok = await screen.findByRole("button", {
      name: "settings.noEmailsConfirmOk",
    });
    expect(updateSettings).not.toHaveBeenCalled();
    fireEvent.click(ok);
    await waitFor(() =>
      expect(updateSettings).toHaveBeenCalledWith(
        { ...NO_EMAILS, emailsBeforeNone: initialSettings },
        userStore.profilSettings,
      ),
    );
  });

  it("changes nothing when the user cancels", async () => {
    render(<EmailSettings />);
    toggleNoEmails();
    fireEvent.click(await screen.findByRole("button", { name: "main.cancel" }));
    expect(updateSettings).not.toHaveBeenCalled();
  });

  it.each([
    ["the emails the user had before", initialSettings],
    [
      "the default emails after an unsubscribe by link",
      { ...NO_EMAILS, sendEmailFriendRequest: true, sendEmailNewMessage: true },
    ],
  ])("gives back %s", async (name, expected) => {
    userStore.emailSettings = {
      ...NO_EMAILS,
      ...(expected === initialSettings
        ? { emailsBeforeNone: initialSettings }
        : {}),
    };
    render(<EmailSettings />);
    expect(
      screen.getByRole("switch", { name: "settings.noEmails" }),
    ).toBeChecked();
    toggleNoEmails();
    fireEvent.click(
      await screen.findByRole("button", {
        name: "settings.resumeEmailsConfirmOk",
      }),
    );
    await waitFor(() =>
      expect(updateSettings).toHaveBeenCalledWith(
        expected,
        userStore.profilSettings,
      ),
    );
  });
});
