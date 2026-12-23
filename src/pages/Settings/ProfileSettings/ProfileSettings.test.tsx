import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ProfileSettings } from "./ProfileSettings";
import { userStore } from "@stores/userStore/userStore.js";
import { updateSettings } from "@stores/userStore/userApi";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

jest.mock("../../../stores/userStore/userStore.js", () => ({
  userStore: {
    profilSettings: {
      showLastSeenOnline: true,
      showLastName: false,
      hideProfilToStrangers: false,
      hideLooksToStrangers: true,
      hideItemsToStrangers: false,
      showPrivateToFriends: false,
      inspirationsFromFriendsOnly: true,
      looksFromFriendsOnly: false,
    },
    emailSettings: { sendEmailMarketing: true },
    setProfilSettings: jest.fn(),
  },
}));

jest.mock("@stores/userStore/userApi", () => ({
  updateSettings: jest.fn(),
}));

jest.mock("mobx-react", () => ({
  observer: (component: any) => component,
}));

const SETTINGS: [string, string][] = [
  ["showLastSeenOnline", "profile.settingShowLastOnline"],
  ["showLastName", "profile.settingShowLastName"],
  ["hideProfilToStrangers", "profile.settingHideAccount"],
  ["hideLooksToStrangers", "profile.hideLooksToStrangers"],
  ["hideItemsToStrangers", "profile.hideItemsToStrangers"],
  ["showPrivateToFriends", "profile.showPrivateToFriends"],
  ["inspirationsFromFriendsOnly", "profile.inspirationsFromFriendsOnly"],
  ["looksFromFriendsOnly", "profile.looksFromFriendsOnly"],
];

const initialSettings = userStore.profilSettings;
const INVISIBLE = {
  showLastSeenOnline: false,
  showLastName: false,
  hideProfilToStrangers: true,
  hideLooksToStrangers: true,
  hideItemsToStrangers: true,
  showPrivateToFriends: false,
  inspirationsFromFriendsOnly: true,
  looksFromFriendsOnly: true,
  invisibleEverywhere: true,
};

describe("ProfileSettings", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    userStore.profilSettings = initialSettings;
  });

  it("renders the privacy card", () => {
    render(<ProfileSettings />);

    expect(
      screen.getByRole("heading", { name: "settings.privacy" }),
    ).toBeInTheDocument();
    expect(screen.getByText("settings.privacyDescription")).toBeInTheDocument();
  });

  it("renders one switch per setting with its current value", () => {
    render(<ProfileSettings />);

    expect(screen.getAllByRole("switch")).toHaveLength(SETTINGS.length + 1);
    SETTINGS.forEach(([key, label]) => {
      const value = (userStore.profilSettings as Record<string, boolean>)[key];
      const toggle = screen.getByRole("switch", { name: label });
      if (value) {
        expect(toggle).toBeChecked();
      } else {
        expect(toggle).not.toBeChecked();
      }
    });
  });

  it.each(SETTINGS)("toggles %s and saves it", (key, label) => {
    render(<ProfileSettings />);

    fireEvent.click(screen.getByRole("switch", { name: label }));

    const value = (userStore.profilSettings as Record<string, boolean>)[key];
    const expected = { ...userStore.profilSettings, [key]: !value };
    expect(userStore.setProfilSettings).toHaveBeenCalledWith(expected);
    expect(updateSettings).toHaveBeenCalledWith(
      userStore.emailSettings,
      expected,
    );
  });

  it("explains the settings that need it in a tooltip", () => {
    render(<ProfileSettings />);

    expect(
      screen.getAllByRole("button", { name: "settings.help" }),
    ).toHaveLength(9);
  });

  const clickInvisible = () =>
    fireEvent.click(
      screen.getByRole("switch", { name: "settings.invisibleEverywhere" }),
    );

  it("asks before making the user invisible, then changes every setting", async () => {
    render(<ProfileSettings />);
    clickInvisible();

    const ok = await screen.findByRole("button", {
      name: "settings.invisibleConfirmOk",
    });
    expect(updateSettings).not.toHaveBeenCalled();
    fireEvent.click(ok);

    await waitFor(() =>
      expect(updateSettings).toHaveBeenCalledWith(userStore.emailSettings, {
        ...INVISIBLE,
        privacyBeforeInvisible: initialSettings,
      }),
    );
  });

  it("changes nothing when the user cancels", async () => {
    render(<ProfileSettings />);
    clickInvisible();
    fireEvent.click(await screen.findByRole("button", { name: "main.cancel" }));
    expect(updateSettings).not.toHaveBeenCalled();
  });

  it("gives the previous settings back when visible again", async () => {
    userStore.profilSettings = {
      ...INVISIBLE,
      privacyBeforeInvisible: initialSettings,
    } as any;
    render(<ProfileSettings />);
    clickInvisible();
    fireEvent.click(
      await screen.findByRole("button", { name: "settings.visibleConfirmOk" }),
    );
    await waitFor(() =>
      expect(updateSettings).toHaveBeenCalledWith(userStore.emailSettings, {
        ...initialSettings,
        invisibleEverywhere: false,
      }),
    );
  });

  it("is no longer invisible once one of the settings is changed", () => {
    userStore.profilSettings = { ...INVISIBLE } as any;
    render(<ProfileSettings />);
    fireEvent.click(
      screen.getByRole("switch", { name: "profile.hideLooksToStrangers" }),
    );
    expect(updateSettings).toHaveBeenCalledWith(userStore.emailSettings, {
      ...INVISIBLE,
      hideLooksToStrangers: false,
      invisibleEverywhere: false,
    });
  });
});
