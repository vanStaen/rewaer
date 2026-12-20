import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";

import { WardrobePrompt } from "./WardrobePrompt";
import { userStore } from "@stores/userStore/userStore.js";
import { updateGender, updateSettings } from "@stores/userStore/userApi";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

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
      screen.getByText("profile.wardrobePromptNotice"),
    ).toBeInTheDocument();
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
});
