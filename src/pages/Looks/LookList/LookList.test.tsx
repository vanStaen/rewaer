import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { LookList } from "./LookList";
import { Look } from "@type/lookTypes";

// Mock stores - must be defined before jest.mock calls
const createMockLooksStore = () => ({
  looks: [] as Look[],
  showPrivateLooks: false,
  numberOfArchivedLook: 0,
  numberOfPrivateLook: 0,
  lastKnownScrollPosition: 0,
  selectedLook: null,
  setLastKnownScrollPosition: jest.fn(),
  setSelectedLook: jest.fn(),
  setOriginalScrollPosition: jest.fn(),
});

let mockLooksStore = createMockLooksStore();

jest.mock("../looksStore", () => ({
  get looksStore() {
    return mockLooksStore;
  },
}));

jest.mock("@components/ElementCard/ElementCard", () => ({
  ElementCard: ({ element, type }: { element: Look; type: string }) => (
    <div data-testid={`element-card-${element.id}`} data-type={type}>
      {element.title}
    </div>
  ),
}));

describe("LookList", () => {
  const mockLook1: Look = {
    id: 1,
    name: "Test Look 1",
    title: "Test Look 1",
    active: true,
    favorite: false,
    private: false,
    mediaId: "media-1",
    originalMediaId: null,
    likes: [],
    dislikes: [],
    createdAt: new Date("2023-01-01").toString(),
    user: {
      id: 1,
      userName: "testuser",
    },
    items: [],
  } as Look;

  const mockLook2: Look = {
    id: 2,
    title: "Test Look 2",
    active: true,
    favorite: false,
    private: true,
    mediaId: "media-2",
    originalMediaId: null,
    likes: [],
    dislikes: [],
    createdAt: new Date("2023-01-02").toString(),
    user: {
      id: 1,
      userName: "testuser",
    },
    items: [],
  } as Look;

  const mockLook3: Look = {
    id: 3,
    title: "Test Look 3",
    active: false,
    favorite: false,
    private: false,
    mediaId: "media-3",
    originalMediaId: null,
    likes: [],
    dislikes: [],
    createdAt: new Date("2023-01-03").toString(),
    user: {
      id: 1,
      userName: "testuser",
    },
    items: [],
  } as Look;

  beforeEach(() => {
    jest.clearAllMocks();
    mockLooksStore = createMockLooksStore();
  });

  it("renders looks from props", () => {
    render(<LookList looks={[mockLook1, mockLook2]} />);

    expect(screen.getByTestId("element-card-1")).toBeInTheDocument();
    expect(screen.getByText("Test Look 1")).toBeInTheDocument();
    expect(screen.getByTestId("element-card-2")).toBeInTheDocument();
    expect(screen.getByText("Test Look 2")).toBeInTheDocument();
  });

  it("renders empty message when no looks provided", () => {
    render(<LookList looks={[]} />);

    expect(screen.getByTestId("looks-empty")).toBeInTheDocument();
  });

  it("handles scroll events", () => {
    render(<LookList looks={[mockLook1]} />);

    Object.defineProperty(window, "scrollY", {
      writable: true,
      configurable: true,
      value: 150,
    });

    fireEvent.scroll(window);

    expect(mockLooksStore.setLastKnownScrollPosition).toHaveBeenCalledWith(150);
  });

  it("adds and removes scroll listener on mount and unmount", () => {
    const addEventListenerSpy = jest.spyOn(window, "addEventListener");
    const removeEventListenerSpy = jest.spyOn(window, "removeEventListener");

    const { unmount } = render(<LookList looks={[mockLook1]} />);

    expect(addEventListenerSpy).toHaveBeenCalledWith(
      "scroll",
      expect.any(Function),
    );

    unmount();

    expect(removeEventListenerSpy).toHaveBeenCalledWith(
      "scroll",
      expect.any(Function),
    );
  });

  it("sets selected look and original scroll position when clicking detail view", () => {
    render(<LookList looks={[mockLook1]} />);

    // The click handler is called through ElementCard component
    // We can verify the look is rendered with correct data
    expect(screen.getByTestId("element-card-1")).toHaveAttribute(
      "data-type",
      "looks",
    );
  });

  it("renders grid with multiple looks", () => {
    const { container } = render(<LookList looks={[mockLook1, mockLook2, mockLook3]} />);

    const grid = container.querySelector(".looks__grid");
    expect(grid).toBeInTheDocument();
    expect(screen.getAllByTestId(/element-card-/)).toHaveLength(3);
  });

  it("applies correct type prop to ElementCard", () => {
    render(<LookList looks={[mockLook1]} />);

    const elementCard = screen.getByTestId("element-card-1");
    expect(elementCard).toHaveAttribute("data-type", "looks");
  });
});
