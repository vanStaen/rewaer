import React from "react";
import { render, screen } from "@testing-library/react";
import { LookList, getLookMissingInfo } from "./LookList";
import { Look } from "@type/lookTypes";
import { WardrobeCardActions } from "@components/Wardrobe/wardrobeTypes";

const mockLooksStore = {
  numberOfPrivateLook: 2,
  lastKnownScrollPosition: 120,
  setLastKnownScrollPosition: jest.fn(),
  setSelectedLook: jest.fn(),
  setOriginalScrollPosition: jest.fn(),
  setNumberOfPrivateLook: jest.fn(),
  setIsOutOfDate: jest.fn(),
};

jest.mock("../looksStore", () => ({
  get looksStore() {
    return mockLooksStore;
  },
}));

jest.mock("../actions/archiveLook", () => ({ archiveLook: jest.fn() }));
jest.mock("../actions/deleteLook", () => ({ deleteLook: jest.fn() }));
jest.mock("../actions/updateFavoriteLook", () => ({
  updateFavoriteLook: jest.fn(),
}));
jest.mock("../actions/updatePrivateLook", () => ({
  updatePrivateLook: jest.fn(),
}));

let capturedProps: {
  page: string;
  elements: Look[];
  actions: WardrobeCardActions;
  showDetailView: (look: Look) => void;
  onScroll: (y: number) => void;
  getMissingInfo: (look: Look) => string[];
};

jest.mock("@components/Wardrobe/WardrobeList", () => ({
  WardrobeList: (props: typeof capturedProps) => {
    capturedProps = props;
    return (
      <div data-testid="wardrobe-list" data-page={props.page}>
        {props.elements.length}
      </div>
    );
  },
}));

const makeLook = (overrides: Partial<Look> = {}): Look => ({
  id: 1,
  title: "A",
  category: "casual",
  active: true,
  favorite: false,
  private: false,
  mediaId: "media-1",
  originalMediaId: null,
  likes: [],
  dislikes: [],
  createdAt: "2026-01-01T00:00:00.000Z",
  user: { id: 1, userName: "me" } as Look["user"],
  ...overrides,
});

describe("LookList", () => {
  beforeEach(() => jest.clearAllMocks());

  it("renders a wardrobe list for the looks page", () => {
    render(<LookList looks={[makeLook(), makeLook({ id: 2 })]} />);
    const list = screen.getByTestId("wardrobe-list");
    expect(list).toHaveAttribute("data-page", "looks");
    expect(list).toHaveTextContent("2");
  });

  it("opens the detail view and stores the scroll position", () => {
    render(<LookList looks={[]} />);
    const look = makeLook();
    capturedProps.showDetailView(look);
    expect(mockLooksStore.setSelectedLook).toHaveBeenCalledWith(look);
    expect(mockLooksStore.setOriginalScrollPosition).toHaveBeenCalledWith(120);
  });

  it("stores the last known scroll position", () => {
    render(<LookList looks={[]} />);
    capturedProps.onScroll(300);
    expect(mockLooksStore.setLastKnownScrollPosition).toHaveBeenCalledWith(300);
  });

  it("wires actions to the looks store", () => {
    render(<LookList looks={[]} />);
    capturedProps.actions.onPrivateCountChange(1);
    expect(mockLooksStore.setNumberOfPrivateLook).toHaveBeenCalledWith(3);
    capturedProps.actions.onChanged();
    expect(mockLooksStore.setIsOutOfDate).toHaveBeenCalledWith(true);
  });

  it("flags looks without a category", () => {
    expect(getLookMissingInfo(makeLook())).toEqual([]);
    expect(getLookMissingInfo(makeLook({ category: null }))).toEqual([
      "Category",
    ]);
  });
});
