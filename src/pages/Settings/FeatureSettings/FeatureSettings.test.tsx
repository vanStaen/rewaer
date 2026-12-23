import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import { userStore } from "@stores/userStore/userStore.js";
import { updateSettings } from "@stores/userStore/userApi";
import { FeatureSettings } from "./FeatureSettings";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock("@stores/userStore/userStore.js", () => ({
  userStore: {
    profilSettings: {},
    emailSettings: {},
    setProfilSettings: jest.fn(),
  },
}));
jest.mock("@stores/userStore/userApi", () => ({ updateSettings: jest.fn() }));
jest.mock("mobx-react", () => ({
  observer: (component: unknown) => component,
}));

const store = userStore as unknown as { profilSettings: object };
const toggle = (name: string) =>
  fireEvent.click(screen.getByRole("switch", { name }));

describe("FeatureSettings", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Saved before the features could be hidden
    store.profilSettings = {};
  });

  it("shows every feature by default", () => {
    render(<FeatureSettings />);
    const switches = screen.getAllByRole("switch");
    expect(switches).toHaveLength(3);
    switches.forEach((element) => expect(element).toBeChecked());
  });

  it.each([
    ["menu.moodboard", "hideMoodboard"],
    ["menu.assistant", "hideAssistant"],
  ])("hides %s without asking", (name, key) => {
    render(<FeatureSettings />);
    toggle(name);
    expect(updateSettings).toHaveBeenCalledWith({}, { [key]: true });
  });

  it("asks before hiding the profile, then makes the user invisible", async () => {
    render(<FeatureSettings />);
    toggle("menu.profile");
    const ok = await screen.findByRole("button", {
      name: "settings.hideProfileOk",
    });
    expect(updateSettings).not.toHaveBeenCalled();
    fireEvent.click(ok);
    await waitFor(() => expect(updateSettings).toHaveBeenCalledTimes(1));
    expect(updateSettings).toHaveBeenCalledWith(
      {},
      expect.objectContaining({
        hideProfile: true,
        invisibleEverywhere: true,
        hideProfilToStrangers: true,
        showLastSeenOnline: false,
      }),
    );
  });

  it("keeps the profile when the user cancels", async () => {
    render(<FeatureSettings />);
    toggle("menu.profile");
    fireEvent.click(await screen.findByRole("button", { name: "main.cancel" }));
    expect(updateSettings).not.toHaveBeenCalled();
  });

  it("shows the profile again without changing the privacy", () => {
    store.profilSettings = { hideProfile: true, invisibleEverywhere: true };
    render(<FeatureSettings />);
    toggle("menu.profile");
    expect(updateSettings).toHaveBeenCalledWith(
      {},
      { hideProfile: false, invisibleEverywhere: true },
    );
  });
});
