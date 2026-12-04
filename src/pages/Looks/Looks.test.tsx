import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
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
  setShowPrivateLooks: jest.fn(),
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
jest.mock("@stores/userStore/userStore.js", () => ({
  userStore: { isLoading: false, profilSettings: null },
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

  it("shows a not found state for an unknown look, with a way back", () => {
    renderAt("/look/999");
    expect(screen.getByTestId("not-found")).toHaveTextContent(
      "looks.lookNotFound",
    );
    expect(screen.getByTestId("location")).toHaveTextContent("/look/999");
    fireEvent.click(screen.getByText("looks.allLooks"));
    expect(screen.getByTestId("location")).toHaveTextContent(/^\/looks$/);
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
});
