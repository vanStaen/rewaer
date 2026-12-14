import React from "react";
import { act, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { observable, runInAction } from "mobx";

import { Looks } from "./Looks";
import { NotFound } from "@pages/NotFound/NotFound";
import { Look } from "@type/lookTypes";

const mockLooks = [
  { id: 12, title: "SummerLook" },
  { id: 64, title: "OfficeLook" },
] as Look[];

const mockSetSelectedLook = jest.fn((look: Look | null) =>
  runInAction(() => {
    mockLooksStore.selectedLook = look;
  }),
);

const mockSetShowPrivateLooks = jest.fn();

const mockLooksStore = observable({
  looks: mockLooks,
  isLoading: false,
  isOutOfDate: false,
  error: null,
  selectedLook: null as Look | null,
  originalScrollPosition: null,
  showPrivateLooks: true,
  showOnlyPrivateLooks: false,
  searchQuery: "",
  sortOrder: "newest",
  loadLooks: jest.fn(),
  setShowPrivateLooks: (show: boolean) => mockSetShowPrivateLooks(show),
  setShowOnlyPrivateLooks: jest.fn(),
  setSearchQuery: jest.fn(),
  setSortOrder: jest.fn(),
  setOriginalScrollPosition: jest.fn(),
  setSelectedLook: (look: Look | null) => mockSetSelectedLook(look),
});

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock("./looksStore", () => ({
  get looksStore() {
    return mockLooksStore;
  },
}));
jest.mock("@stores/authStore/authStore.js", () => ({
  authStore: { hasAccess: true, isCheckingAccess: false },
}));
const mockUserStore: {
  isLoading: boolean;
  profilSettings: Record<string, unknown> | null;
} = { isLoading: false, profilSettings: null };
jest.mock("@stores/userStore/userStore.js", () => ({
  get userStore() {
    return mockUserStore;
  },
}));
jest.mock("@stores/pageStore/pageStore.js", () => ({
  pageStore: { setMenuSelected: jest.fn() },
}));
jest.mock("./LookDetail/LookDetail", () => ({
  LookDetail: () => (
    <div data-testid="look-detail">{mockLooksStore.selectedLook?.title}</div>
  ),
}));
jest.mock("./LookList/LookList", () => ({
  LookList: () => <div data-testid="look-list" />,
}));
jest.mock("@components/Banner/Banner", () => ({ Banner: () => null }));
jest.mock("@components/ElementHeader/ElementHeader", () => ({
  ElementHeader: () => null,
}));
jest.mock("@components/ElementToolbar/ElementToolbar", () => ({
  ElementToolbar: () => null,
}));

const LocationDisplay = () => (
  <div data-testid="location">{useLocation().pathname}</div>
);

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="looks/" element={<Looks />} />
        <Route path="look/:id" element={<Looks />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <LocationDisplay />
    </MemoryRouter>,
  );

describe("Looks routing", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    runInAction(() => {
      mockLooksStore.selectedLook = null;
      mockLooksStore.isLoading = false;
      mockLooksStore.isOutOfDate = false;
      mockLooksStore.looks = mockLooks;
    });
    window.scroll = jest.fn();
  });

  it("shows the look page on /look/:id and keeps the URL", () => {
    renderAt("/look/64");
    expect(mockSetSelectedLook).toHaveBeenLastCalledWith(mockLooks[1]);
    expect(screen.getByTestId("look-detail")).toHaveTextContent("OfficeLook");
    expect(screen.getByTestId("location")).toHaveTextContent("/look/64");
  });

  it("shows the look list on /looks", () => {
    runInAction(() => {
      mockLooksStore.selectedLook = mockLooks[0];
    });
    renderAt("/looks");
    expect(mockSetSelectedLook).toHaveBeenLastCalledWith(null);
    expect(screen.getByTestId("look-list")).toBeInTheDocument();
  });

  it("waits for the reload instead of showing a 404 for a new look", () => {
    const newLook = { ...mockLooks[0], id: 715, title: "Fresh" };
    runInAction(() => {
      mockLooksStore.isOutOfDate = true;
    });
    renderAt("/look/715");
    expect(screen.queryByTestId("not-found")).toBeNull();
    expect(screen.queryByTestId("look-detail")).toBeNull();

    // The list was reloaded and now holds the new look
    act(() => {
      runInAction(() => {
        mockLooksStore.looks = [...mockLooks, newLook];
        mockLooksStore.isOutOfDate = false;
      });
    });
    expect(screen.queryByTestId("not-found")).toBeNull();
    expect(screen.getByTestId("look-detail")).toHaveTextContent("Fresh");
  });

  it("shows a not found state for an unknown look", () => {
    renderAt("/look/999");
    expect(screen.getByTestId("not-found")).toHaveTextContent(
      "looks.lookNotFound",
    );
    expect(screen.getByTestId("location")).toHaveTextContent("/look/999");
  });

  it("waits for the looks to be loaded before selecting", () => {
    runInAction(() => {
      mockLooksStore.isLoading = true;
    });
    renderAt("/look/64");
    expect(mockSetSelectedLook).not.toHaveBeenCalled();
  });

  it("shows the 404 page on /looks/:id", () => {
    renderAt("/looks/64");
    expect(screen.getByTestId("not-found")).toHaveTextContent("notFound.text");
    expect(screen.getByTestId("location")).toHaveTextContent("/looks/64");
    expect(mockSetSelectedLook).not.toHaveBeenCalled();
  });

  describe("private looks", () => {
    afterEach(() => {
      mockUserStore.profilSettings = null;
    });

    it("shows them when the hide setting is not set", () => {
      mockUserStore.profilSettings = {};
      renderAt("/looks");
      expect(mockSetShowPrivateLooks).toHaveBeenLastCalledWith(true);
    });

    it("hides them when the user chose to hide them", () => {
      mockUserStore.profilSettings = { hidePrivate: true };
      renderAt("/looks");
      expect(mockSetShowPrivateLooks).toHaveBeenLastCalledWith(false);
    });
  });
});
