import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { WardrobeList } from "./WardrobeList";
import { WardrobeCardActions } from "./wardrobeTypes";
import { Item } from "@type/itemTypes";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

jest.mock("./WardrobeCard", () => ({
  WardrobeCard: ({
    element,
    page,
    missingInfo,
    showDetailView,
  }: {
    element: Item;
    page: string;
    missingInfo: string[];
    showDetailView: (element: Item) => void;
  }) => (
    <div
      data-testid={`card-${element.id}`}
      data-page={page}
      data-missing={missingInfo.join(",")}
      onClick={() => showDetailView(element)}
    >
      {element.title}
    </div>
  ),
}));

const makeItem = (id: number, title: string): Item => ({
  id,
  title,
  brand: "Brand",
  category: "Category",
  colors: ["red"],
  pattern: "solid",
  size: "M",
  active: true,
  favorite: false,
  private: false,
  mediaId: `media-${id}`,
  originalMediaId: null,
  likes: [],
  dislikes: [],
  createdAt: "2026-01-01T00:00:00.000Z",
  user: { id: 1, userName: "me" } as Item["user"],
});

const actions = {} as WardrobeCardActions;

describe("WardrobeList", () => {
  it("renders one card per element in order, inside a grid", () => {
    const { container } = render(
      <WardrobeList<Item>
        page="items"
        elements={[makeItem(2, "B"), makeItem(1, "A")]}
        actions={actions}
        showDetailView={jest.fn()}
        onScroll={jest.fn()}
      />,
    );
    expect(container.querySelector(".wardrobe__grid")).toBeInTheDocument();
    expect(screen.getAllByTestId(/card-/).map((c) => c.textContent)).toEqual([
      "B",
      "A",
    ]);
    expect(screen.getByTestId("card-1")).toHaveAttribute("data-page", "items");
  });

  it("shows a page specific empty state", () => {
    render(
      <WardrobeList<Item>
        page="looks"
        elements={[]}
        actions={actions}
        showDetailView={jest.fn()}
        onScroll={jest.fn()}
      />,
    );
    expect(screen.getByTestId("wardrobe-empty")).toHaveTextContent(
      "looks.empty",
    );
  });

  it("passes missing info and detail view callback to the cards", () => {
    const showDetailView = jest.fn();
    const item = makeItem(1, "A");
    render(
      <WardrobeList<Item>
        page="items"
        elements={[item]}
        actions={actions}
        showDetailView={showDetailView}
        onScroll={jest.fn()}
        getMissingInfo={() => ["Brand"]}
      />,
    );
    const card = screen.getByTestId("card-1");
    expect(card).toHaveAttribute("data-missing", "Brand");
    fireEvent.click(card);
    expect(showDetailView).toHaveBeenCalledWith(item);
  });

  it("reports the scroll position and removes the listener on unmount", () => {
    const onScroll = jest.fn();
    const removeSpy = jest.spyOn(window, "removeEventListener");
    const { unmount } = render(
      <WardrobeList<Item>
        page="items"
        elements={[]}
        actions={actions}
        showDetailView={jest.fn()}
        onScroll={onScroll}
      />,
    );
    fireEvent.scroll(window);
    expect(onScroll).toHaveBeenCalled();
    unmount();
    expect(removeSpy).toHaveBeenCalledWith("scroll", expect.any(Function));
    removeSpy.mockRestore();
  });
});
