import React from "react";
import { render as rtlRender, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { WardrobePrompt } from "./WardrobePrompt";
import { userStore } from "@stores/userStore/userStore.js";
import { updateGender, updateSettings } from "@stores/userStore/userApi";

jest.mock("react-i18next", () => {
  const { cloneElement } = jest.requireActual("react");
  return {
    useTranslation: () => ({ t: (key: string) => key }),
    // The link, with the key as its text
    Trans: ({
      i18nKey,
      components,
    }: {
      i18nKey: string;
      components: { settingsLink: React.ReactElement };
    }) => cloneElement(components.settingsLink, {}, i18nKey),
  };
});

const render = (ui: React.ReactElement) =>
  rtlRender(<MemoryRouter>{ui}</MemoryRouter>);

jest.mock("mobx-react", () => ({
  observer: (component: unknown) => component,
}));

jest.mock("@stores/userStore/userStore.js", () => ({
  WARDROBE_CHOSEN: "wardrobeChosen",
  userStore: {
    profilSettings: {},
    emailSettings: { a: true },
    setProfilSettings: jest.fn(),
    setGender: jest.fn(),
  },
}));

jest.mock("@stores/userStore/userApi", () => ({
  updateSettings: jest.fn(),
  updateGender: jest.fn(),
}));

const store = userStore as unknown as {
  profilSettings: Record<string, unknown>;
};

describe("WardrobePrompt", () => {
  beforeEach(() => jest.clearAllMocks());

  it("asks a new user to choose their wardrobe, with the settings notice", () => {
    store.profilSettings = { displayArchived: true, wardrobeChosen: false };
    render(<WardrobePrompt />);
    expect(screen.getByText("profile.wardrobePromptTitle")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "profile.wardrobePromptNotice" }),
    ).toHaveAttribute("href", "/editsettings#wardrobe");
    ["profile.male", "profile.female", "profile.nonbinary"].forEach((label) =>
      expect(screen.getByRole("button", { name: label })).toBeInTheDocument(),
    );
  });

  it("saves the wardrobe chosen and does not ask again", () => {
    store.profilSettings = { displayArchived: true, wardrobeChosen: false };
    render(<WardrobePrompt />);
    fireEvent.click(screen.getByRole("button", { name: "profile.female" }));
    expect(userStore.setGender).toHaveBeenCalledWith(2);
    expect(updateGender).toHaveBeenCalledWith(2);
    const saved = { displayArchived: true, wardrobeChosen: true };
    expect(userStore.setProfilSettings).toHaveBeenCalledWith(saved);
    expect(updateSettings).toHaveBeenCalledWith({ a: true }, saved);
  });

  it("keeps the current wardrobe when closed without a choice", () => {
    store.profilSettings = { wardrobeChosen: false };
    render(<WardrobePrompt />);
    fireEvent.click(screen.getByRole("button", { name: /close/i }));
    expect(updateGender).not.toHaveBeenCalled();
    expect(updateSettings).toHaveBeenCalledWith(
      { a: true },
      { wardrobeChosen: true },
    );
  });

  it("is not shown to users who were not asked", () => {
    store.profilSettings = { displayArchived: true };
    render(<WardrobePrompt />);
    expect(screen.queryByText("profile.wardrobePromptTitle")).toBeNull();
  });

  it("closes, keeping the current wardrobe, when the settings link is followed", () => {
    store.profilSettings = { wardrobeChosen: false };
    render(<WardrobePrompt />);
    fireEvent.click(
      screen.getByRole("link", { name: "profile.wardrobePromptNotice" }),
    );
    expect(updateGender).not.toHaveBeenCalled();
    expect(updateSettings).toHaveBeenCalledWith(
      { a: true },
      { wardrobeChosen: true },
    );
  });
});
