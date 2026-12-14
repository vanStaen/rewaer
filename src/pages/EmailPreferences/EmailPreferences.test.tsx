import React from "react";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { EmailPreferences } from "./EmailPreferences";
import {
  getEmailPreferences,
  unsubscribeFromAllEmails,
  updateEmailPreferences,
} from "./emailPreferencesApi";
import { ApiError } from "@helpers/errors";
import { notifyError } from "@helpers/notifyError";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, vars?: Record<string, string>) =>
      vars?.userName ? `${key} @${vars.userName}` : key,
  }),
}));

jest.mock("./emailPreferencesApi", () => ({
  getEmailPreferences: jest.fn(),
  updateEmailPreferences: jest.fn(),
  unsubscribeFromAllEmails: jest.fn(),
}));

jest.mock("@helpers/notifyError", () => ({ notifyError: jest.fn() }));

const settings = {
  sendEmailFriendRequest: true,
  sendEmailNewMessage: true,
  sendEmailMarketing: false,
};
const allOff = {
  sendEmailFriendRequest: false,
  sendEmailNewMessage: false,
  sendEmailMarketing: false,
};

const renderPage = (token = "2-abc") =>
  render(
    <MemoryRouter initialEntries={[`/email-preferences/${token}`]}>
      <Routes>
        <Route path="email-preferences/:token" element={<EmailPreferences />} />
      </Routes>
    </MemoryRouter>,
  );

const switchOf = (label: string) => screen.getByRole("switch", { name: label });

beforeEach(() => {
  jest.clearAllMocks();
  (getEmailPreferences as jest.Mock).mockResolvedValue({
    userName: "bob",
    settings,
  });
});

describe("EmailPreferences", () => {
  it("shows the settings of the account of the link", async () => {
    renderPage();
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "emailPreferences.title",
      }),
    ).toBeInTheDocument();
    expect(getEmailPreferences).toHaveBeenCalledWith("2-abc");
    expect(screen.getByText("emailPreferences.subtitle @bob")).toBeVisible();
    expect(switchOf("profile.settingSendEmailOnFriendRequest")).toBeChecked();
    expect(switchOf("profile.settingSendEmailWhenNewMessage")).toBeChecked();
    expect(
      switchOf("profile.settingKeepMeInformedAboutRewaer"),
    ).not.toBeChecked();
  });

  it("saves a setting when it is switched", async () => {
    (updateEmailPreferences as jest.Mock).mockResolvedValue({
      userName: "bob",
      settings: { ...settings, sendEmailNewMessage: false },
    });
    renderPage();
    fireEvent.click(
      await screen.findByRole("switch", {
        name: "profile.settingSendEmailWhenNewMessage",
      }),
    );
    await waitFor(() =>
      expect(
        switchOf("profile.settingSendEmailWhenNewMessage"),
      ).not.toBeChecked(),
    );
    expect(updateEmailPreferences).toHaveBeenCalledWith("2-abc", {
      sendEmailNewMessage: false,
    });
  });

  it("unsubscribes from every email in one click", async () => {
    (unsubscribeFromAllEmails as jest.Mock).mockResolvedValue({
      userName: "bob",
      settings: allOff,
    });
    renderPage();
    fireEvent.click(
      await screen.findByRole("button", {
        name: "emailPreferences.unsubscribeAll",
      }),
    );
    const status = await screen.findByRole("status");
    expect(
      within(status).getByText("emailPreferences.unsubscribedTitle"),
    ).toBeVisible();
    expect(unsubscribeFromAllEmails).toHaveBeenCalledWith("2-abc");
    expect(
      switchOf("profile.settingSendEmailOnFriendRequest"),
    ).not.toBeChecked();
    expect(
      screen.getByRole("button", { name: "emailPreferences.allOff" }),
    ).toBeDisabled();
  });

  it("tells when a change could not be saved", async () => {
    const error = new Error("Server error");
    (updateEmailPreferences as jest.Mock).mockRejectedValue(error);
    renderPage();
    fireEvent.click(
      await screen.findByRole("switch", {
        name: "profile.settingSendEmailOnFriendRequest",
      }),
    );
    await waitFor(() =>
      expect(notifyError).toHaveBeenCalledWith(
        error,
        "emailPreferences.saveFailed",
      ),
    );
    expect(switchOf("profile.settingSendEmailOnFriendRequest")).toBeChecked();
  });

  it("says when the link is not valid", async () => {
    (getEmailPreferences as jest.Mock).mockRejectedValue(
      new ApiError("notFound", "This link is not valid", 404),
    );
    renderPage("forged");
    expect(
      await screen.findByText("emailPreferences.invalidTitle"),
    ).toBeVisible();
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "emailPreferences.openSettings" }),
    ).toHaveAttribute("href", "/editsettings");
  });

  it("offers to try again when loading fails for another reason", async () => {
    (getEmailPreferences as jest.Mock)
      .mockRejectedValueOnce(new ApiError("server", "Server error", 500))
      .mockResolvedValueOnce({ userName: "bob", settings });
    renderPage();
    expect(
      await screen.findByText("emailPreferences.loadFailedTitle"),
    ).toBeVisible();
    expect(
      screen.queryByText("emailPreferences.invalidTitle"),
    ).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "emailPreferences.tryAgain" }),
    );

    expect(
      await screen.findByRole("switch", {
        name: "profile.settingSendEmailOnFriendRequest",
      }),
    ).toBeChecked();
    expect(getEmailPreferences).toHaveBeenCalledTimes(2);
  });

  it("does not call a link invalid when the server can't be reached", async () => {
    (getEmailPreferences as jest.Mock).mockRejectedValue(
      new ApiError("network"),
    );
    renderPage();
    expect(
      await screen.findByText("emailPreferences.loadFailedTitle"),
    ).toBeVisible();
  });
});
