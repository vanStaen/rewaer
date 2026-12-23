import React from "react";
import { act, render, screen } from "@testing-library/react";
import { EditSettings } from "./EditSettings";
import { authStore } from "@stores/authStore/authStore.js";
import { userStore } from "@stores/userStore/userStore.js";

const mockNavigate = jest.fn();
let mockHash = "";

jest.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
  useLocation: () => ({ hash: mockHash }),
}));

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) =>
      ({
        "settings.title": "Settings",
        "settings.subtitle": "Manage everything",
      })[key] || key,
  }),
}));

jest.mock("../../stores/authStore/authStore.js", () => ({
  authStore: { hasAccess: true, isCheckingAccess: false },
}));

jest.mock("../../stores/userStore/userStore.js", () => ({
  userStore: { isLoading: false },
}));

jest.mock("./UserSettings/UserSettings.tsx", () => ({
  UserSettings: () => <div data-testid="user-settings" />,
}));
jest.mock("./DisplaySettings/DisplaySettings.tsx", () => ({
  DisplaySettings: () => <div data-testid="display-settings" />,
}));
jest.mock("./FeatureSettings/FeatureSettings.tsx", () => ({
  FeatureSettings: () => <div data-testid="feature-settings" />,
}));
jest.mock("./EmailSettings/EmailSettings.tsx", () => ({
  EmailSettings: () => <div data-testid="email-settings" />,
}));
jest.mock("./ProfileSettings/ProfileSettings.tsx", () => ({
  ProfileSettings: () => (
    <div data-testid="profile-settings">
      <div id="showPrivateToFriends" data-testid="linked-setting" />
    </div>
  ),
}));
jest.mock("./BlockedUsers/BlockedUsers.tsx", () => ({
  BlockedUsers: () => <div data-testid="blocked-users" />,
}));
jest.mock("./PrivacyLegal/PrivacyLegal.tsx", () => ({
  PrivacyLegal: () => <div data-testid="privacy-legal" />,
}));
jest.mock("./DangerZone/DangerZone.tsx", () => ({
  DangerZone: () => <div data-testid="danger-zone" />,
}));

jest.mock("mobx-react", () => ({
  observer: (component: any) => component,
}));

describe("EditSettings", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    authStore.hasAccess = true;
    authStore.isCheckingAccess = false;
    userStore.isLoading = false;
    mockHash = "";
  });

  it("scrolls to the setting the link points to and highlights it for a moment", () => {
    jest.useFakeTimers();
    mockHash = "#showPrivateToFriends";
    const scrollIntoView = jest.fn();
    window.HTMLElement.prototype.scrollIntoView = scrollIntoView;

    render(<EditSettings />);

    const setting = screen.getByTestId("linked-setting");
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView.mock.instances[0]).toBe(setting);
    expect(setting).toHaveClass("settingRow--highlight");

    act(() => {
      jest.advanceTimersByTime(3000);
    });
    expect(setting).not.toHaveClass("settingRow--highlight");
    jest.useRealTimers();
  });

  it("renders the page title and subtitle", () => {
    render(<EditSettings />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Settings" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Manage everything")).toBeInTheDocument();
  });

  it("shows every settings section on the same page", () => {
    render(<EditSettings />);

    expect(screen.getByTestId("user-settings")).toBeInTheDocument();
    expect(screen.getByTestId("display-settings")).toBeInTheDocument();
    expect(screen.getByTestId("feature-settings")).toBeInTheDocument();
    expect(screen.getByTestId("profile-settings")).toBeInTheDocument();
    expect(screen.getByTestId("email-settings")).toBeInTheDocument();
    expect(screen.getByTestId("privacy-legal")).toBeInTheDocument();
    expect(screen.getByTestId("danger-zone")).toBeInTheDocument();
  });

  it("lays the sections out in two columns", () => {
    render(<EditSettings />);

    const columns = document.querySelectorAll(
      ".editSettings__main .editSettings__column",
    );
    expect(columns).toHaveLength(2);
  });

  it("navigates to home when user has no access", () => {
    authStore.hasAccess = false;

    render(<EditSettings />);

    expect(mockNavigate).toHaveBeenCalledWith("/");
  });

  it("does not navigate away while the access check is pending", () => {
    authStore.hasAccess = false;
    authStore.isCheckingAccess = true;

    render(<EditSettings />);

    expect(mockNavigate).not.toHaveBeenCalled();
    expect(document.querySelector(".spinner")).toBeInTheDocument();
  });

  it("shows a spinner while the user is loading", () => {
    userStore.isLoading = true;

    render(<EditSettings />);

    expect(document.querySelector(".spinner")).toBeInTheDocument();
    expect(screen.queryByText("Settings")).not.toBeInTheDocument();
    expect(screen.queryByTestId("user-settings")).not.toBeInTheDocument();
  });
});
