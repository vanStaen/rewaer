import React from "react";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { DisplaySettings } from "./DisplaySettings";
import { userStore } from "@stores/userStore/userStore.js";
import { pageStore } from "@stores/pageStore/pageStore.js";
import {
  updateSettings,
  updateLanguage,
  updateGender,
} from "@stores/userStore/userApi";

const mockI18n = {
  language: "en-US",
  changeLanguage: jest.fn(),
};

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) =>
      ({
        "profile.male": "Male",
        "profile.female": "Female",
        "profile.nonbinary": "Non-binary",
        "settings.themeLight": "Light",
        "settings.themeDark": "Dark",
        "settings.themeSystem": "System",
      })[key] || key,
    i18n: mockI18n,
  }),
}));

jest.mock("../../../stores/userStore/userStore.js", () => ({
  userStore: {
    gender: 1,
    profilSettings: {
      displayArchived: false,
      displayPrivate: true,
      showLookItemGrid: false,
    },
    emailSettings: {},
    setProfilSettings: jest.fn(),
    setGender: jest.fn(),
  },
}));

jest.mock("../../../stores/pageStore/pageStore.js", () => ({
  pageStore: {
    themeMode: "system",
    setThemeMode: jest.fn(),
  },
}));

jest.mock("@stores/userStore/userApi", () => ({
  updateSettings: jest.fn(),
  updateLanguage: jest.fn(),
  updateGender: jest.fn(),
}));

jest.mock("mobx-react", () => ({
  observer: (component: any) => component,
}));

/** Opens an antd Select by its aria-label and picks an option */
const pickOption = (selectLabel: string, optionLabel: string) => {
  fireEvent.mouseDown(screen.getByRole("combobox", { name: selectLabel }));
  const options = document.querySelectorAll(".ant-select-item-option");
  const option = Array.from(options).find((node) =>
    within(node as HTMLElement).queryByText(optionLabel),
  );
  fireEvent.click(option as Element);
};

describe("DisplaySettings", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders the display card", () => {
    render(<DisplaySettings />);

    expect(
      screen.getByRole("heading", { name: "settings.display" }),
    ).toBeInTheDocument();
    expect(screen.getByText("settings.wardrobe")).toBeInTheDocument();
    expect(screen.getByText("settings.language")).toBeInTheDocument();
  });

  it("shows the current gender and language", () => {
    render(<DisplaySettings />);

    expect(screen.getByTitle("Male")).toBeInTheDocument();
    expect(screen.getByTitle("English")).toBeInTheDocument();
    expect(screen.getByTitle("System")).toBeInTheDocument();
  });

  it("renders switches with their current value", () => {
    render(<DisplaySettings />);

    expect(screen.getAllByRole("switch")).toHaveLength(5);
    expect(
      screen.getByRole("switch", { name: "profile.settingShowArchived" }),
    ).not.toBeChecked();
    expect(
      screen.getByRole("switch", { name: "profile.settingDisplayPrivate" }),
    ).toBeChecked();
    expect(
      screen.getByRole("switch", { name: "profile.settingShowLookItemGrid" }),
    ).not.toBeChecked();
    // Missing info indicators are shown when the setting is not stored yet
    expect(
      screen.getByRole("switch", { name: "profile.settingShowMissingInfo" }),
    ).toBeChecked();
  });

  it("updates the gender", () => {
    render(<DisplaySettings />);

    pickOption("settings.wardrobe", "Female");

    expect(userStore.setGender).toHaveBeenCalledWith(2);
    expect(updateGender).toHaveBeenCalledWith(2);
  });

  it("updates the language", () => {
    render(<DisplaySettings />);

    pickOption("settings.language", "Deutsch");

    expect(mockI18n.changeLanguage).toHaveBeenCalledWith("de-DE");
    expect(updateLanguage).toHaveBeenCalledWith("de");
  });

  it("shows the theme as three icon options with the current one checked", () => {
    render(<DisplaySettings />);

    const group = screen.getByRole("radiogroup", { name: "settings.theme" });
    const options = within(group).getAllByRole("radio");
    expect(options).toHaveLength(3);
    expect(within(group).getByRole("radio", { name: "System" })).toBeChecked();
    expect(screen.queryByRole("combobox", { name: "settings.theme" })).toBe(
      null,
    );
  });

  it("changes the theme", () => {
    render(<DisplaySettings />);

    fireEvent.click(screen.getByRole("radio", { name: "Dark" }));

    expect(pageStore.setThemeMode).toHaveBeenCalledWith("dark");
  });

  it("toggles the archived and private display settings", () => {
    render(<DisplaySettings />);

    fireEvent.click(
      screen.getByRole("switch", { name: "profile.settingShowArchived" }),
    );
    expect(updateSettings).toHaveBeenLastCalledWith(userStore.emailSettings, {
      displayArchived: true,
      displayPrivate: true,
      showLookItemGrid: false,
    });

    fireEvent.click(
      screen.getByRole("switch", { name: "profile.settingDisplayPrivate" }),
    );
    expect(updateSettings).toHaveBeenLastCalledWith(userStore.emailSettings, {
      displayArchived: false,
      displayPrivate: false,
      showLookItemGrid: false,
    });
  });

  it("toggles the look item grid display setting", () => {
    render(<DisplaySettings />);

    fireEvent.click(
      screen.getByRole("switch", { name: "profile.settingShowLookItemGrid" }),
    );
    expect(updateSettings).toHaveBeenLastCalledWith(userStore.emailSettings, {
      displayArchived: false,
      displayPrivate: true,
      showLookItemGrid: true,
    });
  });

  it("toggles the missing info display setting", () => {
    render(<DisplaySettings />);

    fireEvent.click(
      screen.getByRole("switch", { name: "profile.settingShowMissingInfo" }),
    );
    expect(updateSettings).toHaveBeenLastCalledWith(userStore.emailSettings, {
      displayArchived: false,
      displayPrivate: true,
      showLookItemGrid: false,
      showMissingInfo: false,
    });
  });

  it("toggles hiding the looks without a picture, with a (?) explaining it", () => {
    render(<DisplaySettings />);

    // Wardrobe, theme, archived, private, item grid, missing info, looks with picture
    expect(screen.getAllByRole("img", { name: "settings.help" })).toHaveLength(
      7,
    );
    fireEvent.click(
      screen.getByRole("switch", {
        name: "profile.profileLooksWithPictureOnly",
      }),
    );
    expect(updateSettings).toHaveBeenLastCalledWith(userStore.emailSettings, {
      displayArchived: false,
      displayPrivate: true,
      showLookItemGrid: false,
      profileLooksWithPictureOnly: true,
    });
  });
});
