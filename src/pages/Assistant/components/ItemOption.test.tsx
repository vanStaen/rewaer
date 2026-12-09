import React from "react";
import { render, screen } from "@testing-library/react";

import { ItemOption } from "./ItemOption";
import { Item } from "@type/itemTypes";

const mockUseMediaUrl = jest.fn();
jest.mock("@hooks/useMediaUrl", () => ({
  useMediaUrl: (...args: unknown[]) => mockUseMediaUrl(...args),
}));

const item = { id: 3, title: "Sneakers", mediaId: "1/sneakers" } as Item;

describe("ItemOption", () => {
  it("shows the picture, title and details of the item", () => {
    mockUseMediaUrl.mockReturnValue(["https://pic/sneakers", false, false]);
    const { container } = render(
      <ItemOption item={item} subtitle="Veja · Shoes" untitled="Untitled" />,
    );
    expect(mockUseMediaUrl).toHaveBeenCalledWith("1/sneakers", "items", "t");
    expect(container.querySelector("img")).toHaveAttribute(
      "src",
      "https://pic/sneakers",
    );
    expect(screen.getByText("Sneakers")).toBeInTheDocument();
    expect(screen.getByText("Veja · Shoes")).toBeInTheDocument();
  });

  it("shows a loader while the picture loads", () => {
    mockUseMediaUrl.mockReturnValue([null, true, false]);
    const { container } = render(
      <ItemOption item={item} subtitle="" untitled="Untitled" />,
    );
    expect(screen.getByTestId("item-option-loading")).toBeInTheDocument();
    expect(container.querySelector("img")).toBeNull();
  });

  it("leaves the details out when compact, and has a fallback icon", () => {
    mockUseMediaUrl.mockReturnValue([null, false, true]);
    const { container } = render(
      <ItemOption
        item={{ ...item, title: "" }}
        subtitle="Veja · Shoes"
        untitled="Untitled"
        compact
      />,
    );
    expect(container.querySelector("img")).toBeNull();
    expect(screen.queryByTestId("item-option-loading")).toBeNull();
    expect(screen.getByText("Untitled")).toBeInTheDocument();
    expect(screen.queryByText("Veja · Shoes")).not.toBeInTheDocument();
  });
});
