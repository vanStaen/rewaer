import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { MenuBar } from "./MenuBar";
import { userStore } from "@stores/userStore/userStore.js";

const mockNavigate = jest.fn();
let mockPathname = "/looks";

jest.mock("react-router-dom", () => ({
  Link: ({ to, children, onClick, ...rest }: any) => (
    <a href={to} onClick={onClick} {...rest}>
      {children}
    </a>
  ),
  useNavigate: () => mockNavigate,
  useLocation: () => ({ pathname: mockPathname }),
}));
jest.mock("mobx-react", () => ({
  observer: (comp: any) => comp,
}));
jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));
jest.mock("../../stores/authStore/authStore.js", () => ({
  authStore: { logout: jest.fn() },
}));
jest.mock("../../stores/userStore/userStore.js", () => ({
  userStore: {
    avatar: null,
    isLoading: false,
    userName: "testuser",
  },
}));
jest.mock("../../stores/pageStore/pageStore", () => ({
  pageStore: {
    menuSelected: null,
    setMenuSelected: jest.fn(),
    fetchNotifications: jest.fn(),
    fetchUnreadMessagesCount: jest.fn(),
    unseenNotificationsCount: 3,
    unreadMessagesCount: 2,
  },
}));
jest.mock("../../stores/profileStore/profileStore", () => ({
  profileStore: {
    fetchProfileData: jest.fn(),
  },
}));
jest.mock("../AddToHomeScreen/AddToHomeScreen", () => ({
  AddToHomeScreen: () => <div>AddToHomeScreen</div>,
}));
jest.mock("../LegalModal/LegalModal", () => ({
  LegalModal: ({ page }: { page: string | null }) =>
    page ? <div role="dialog">{`legal-modal-${page}`}</div> : null,
}));
jest.mock("../../helpers/picture/getPictureUrl", () => ({
  getPictureUrl: jest.fn(() => Promise.resolve("avatar-url")),
}));

describe("MenuBar", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPathname = "/looks";
  });

  it("renders the logo, navigation and actions", () => {
    render(<MenuBar />);
    expect(screen.getByRole("link", { name: "Rewaer" })).toBeInTheDocument();
    expect(screen.getByText("menu.looks")).toBeInTheDocument();
    expect(screen.getByText("menu.items")).toBeInTheDocument();
    expect(screen.getByText("menu.moodboard")).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText("menu.searchPlaceholder"),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("menu.notifications")).toBeInTheDocument();
    expect(screen.getByLabelText("menu.inbox")).toHaveAttribute(
      "href",
      "/inbox",
    );
    expect(screen.getByLabelText("menu.help")).toBeInTheDocument();
    expect(screen.getByText("menu.myAccount")).toBeInTheDocument();
  });

  it("highlights the link of the current page", () => {
    mockPathname = "/items";
    render(<MenuBar />);
    expect(screen.getByRole("link", { name: "menu.items" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      screen.getByRole("link", { name: "menu.looks" }),
    ).not.toHaveAttribute("aria-current");
  });

  it("navigates to the search page with the query on submit", () => {
    render(<MenuBar />);
    const input = screen.getByPlaceholderText("menu.searchPlaceholder");
    fireEvent.change(input, { target: { value: "red shoes" } });
    fireEvent.submit(input);
    expect(mockNavigate).toHaveBeenCalledWith("/search?q=red%20shoes");
  });

  it("toggles the account menu", () => {
    render(<MenuBar />);
    const button = screen.getByRole("button", { name: /menu.myAccount/ });
    expect(screen.getByRole("menu", { hidden: true })).not.toBeVisible();
    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("menu")).toBeVisible();
    expect(screen.getByText("menu.profile")).toBeInTheDocument();
    expect(screen.getByText("menu.editSetting")).toBeInTheDocument();
    // The assistant sits between the profile and the settings
    const entries = screen
      .getAllByRole("menuitem")
      .map((entry) => entry.textContent);
    expect(entries.slice(0, 3)).toEqual([
      "menu.profile",
      "menu.assistant",
      "menu.editSetting",
    ]);
    expect(
      screen.getByRole("menuitem", { name: /menu.assistant/ }),
    ).toHaveAttribute("href", "/assistant");
    expect(screen.getByText("AddToHomeScreen")).toBeInTheDocument();
  });

  it("calls authStore.logout when logout is clicked", async () => {
    const { authStore } = await import("../../stores/authStore/authStore.js");
    render(<MenuBar />);
    fireEvent.click(screen.getByRole("button", { name: /menu.myAccount/ }));
    fireEvent.click(screen.getByText("menu.logout"));
    expect(authStore.logout).toHaveBeenCalled();
  });

  it("shows contact rewaer and help & faq entries", () => {
    render(<MenuBar />);
    fireEvent.click(screen.getByRole("button", { name: /menu.myAccount/ }));
    expect(
      screen.getByRole("menuitem", { name: /menu.contact/ }),
    ).toHaveAttribute("href", "/inbox/rewaer");
    expect(
      screen.getByRole("menuitem", { name: /menu.helpFaq/ }),
    ).toHaveAttribute("href", "/help");
    const entries = screen
      .getAllByRole("menuitem")
      .map((entry) => entry.textContent);
    // "About" is only visible on small screens, the legal pages only with
    // the bottom tab bar
    expect(entries.slice(-7)).toEqual([
      "menu.contact",
      "menu.about",
      "menu.helpFaq",
      "legal.nav.impressum",
      "legal.nav.privacy",
      "legal.nav.terms",
      "menu.logout",
    ]);
  });

  it("lists inbox, notifications and about in the account menu for small screens", () => {
    const { pageStore } = jest.requireMock("../../stores/pageStore/pageStore");
    render(<MenuBar />);
    fireEvent.click(screen.getByRole("button", { name: /menu.myAccount/ }));
    const inbox = screen.getByRole("menuitem", { name: /menu.inbox/ });
    expect(inbox).toHaveAttribute("href", "/inbox");
    expect(inbox).toHaveTextContent("2");
    const notifications = screen.getByRole("menuitem", {
      name: /menu.notifications/,
    });
    expect(notifications).toHaveAttribute("href", "/notifications");
    expect(notifications).toHaveTextContent("3");
    expect(
      screen.getByRole("menuitem", { name: /menu.about/ }),
    ).toHaveAttribute("href", "/info");
    // "About" comes right after "Contact rewaer"
    const entries = screen
      .getAllByRole("menuitem")
      .map((entry) => entry.textContent);
    expect(entries.indexOf("menu.about")).toBe(
      entries.indexOf("menu.contact") + 1,
    );

    fireEvent.click(notifications);
    expect(pageStore.setMenuSelected).toHaveBeenCalledWith("notifications");
    expect(pageStore.fetchNotifications).toHaveBeenCalled();
  });

  it("labels the search and account tabs of the bottom tab bar", () => {
    render(<MenuBar />);
    // Shown under their icons on narrow phones only (CSS)
    expect(screen.getByRole("link", { name: "menu.search" })).toHaveTextContent(
      "menu.search",
    );
    expect(
      screen.getByRole("button", { name: /menu.myAccount/ }),
    ).toHaveTextContent("menu.account");
  });

  it("lists the legal pages in the account menu and opens them in a modal", () => {
    render(<MenuBar />);
    fireEvent.click(screen.getByRole("button", { name: /menu.myAccount/ }));
    expect(
      screen.getByRole("menuitem", { name: /legal.nav.impressum/ }),
    ).toHaveAttribute("href", "/impressum");
    expect(
      screen.getByRole("menuitem", { name: /legal.nav.terms/ }),
    ).toHaveAttribute("href", "/terms");
    // Just before the logout
    const entries = screen
      .getAllByRole("menuitem")
      .map((entry) => entry.textContent);
    expect(entries.slice(-4)).toEqual([
      "legal.nav.impressum",
      "legal.nav.privacy",
      "legal.nav.terms",
      "menu.logout",
    ]);

    fireEvent.click(
      screen.getByRole("menuitem", { name: /legal.nav.privacy/ }),
    );
    expect(screen.getByRole("dialog")).toHaveTextContent("legal-modal-privacy");
    expect(
      screen.getByRole("button", { name: /menu.myAccount/ }),
    ).toHaveAttribute("aria-expanded", "false");
  });

  it("leaves out the features the user hid", () => {
    const store = userStore as unknown as { profilSettings?: object };
    store.profilSettings = {
      hideMoodboard: true,
      hideAssistant: true,
      hideProfile: true,
    };
    render(<MenuBar />);
    fireEvent.click(screen.getByRole("button", { name: "menu.myAccount" }));
    ["menu.moodboard", "menu.assistant", "menu.profile"].forEach((name) =>
      expect(screen.queryByText(name)).not.toBeInTheDocument(),
    );
    expect(screen.getByText("menu.items")).toBeInTheDocument();
    expect(screen.getByText("menu.editSetting")).toBeInTheDocument();
    delete store.profilSettings;
  });
});
