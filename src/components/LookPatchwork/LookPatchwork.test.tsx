import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import { LookPatchwork } from "./LookPatchwork";

const mockUseMediaUrl = jest.fn();
jest.mock("@hooks/useMediaUrl", () => ({
  useMediaUrl: (...args: unknown[]) => mockUseMediaUrl(...args),
}));

describe("LookPatchwork", () => {
  beforeEach(() => {
    mockUseMediaUrl.mockImplementation((mediaId: string) => [
      `https://example.com/${mediaId}.jpg`,
      false,
      false,
    ]);
  });

  it("renders one tile per item picture, from the items bucket", () => {
    render(<LookPatchwork mediaIds={["1/tee", "1/jeans", "1/coat"]} />);

    expect(screen.getByTestId("look-patchwork")).toHaveClass(
      "lookPatchwork--3",
    );
    expect(screen.getAllByTestId("look-patchwork-tile")).toHaveLength(3);
    expect(mockUseMediaUrl).toHaveBeenCalledWith("1/tee", "items", "t");
    expect(mockUseMediaUrl).toHaveBeenCalledWith("1/jeans", "items", "t");
    expect(mockUseMediaUrl).toHaveBeenCalledWith("1/coat", "items", "t");
  });

  it("caps the number of tiles and shows how many are hidden", () => {
    const mediaIds = Array.from({ length: 12 }, (_, i) => `1/item-${i}`);
    render(<LookPatchwork mediaIds={mediaIds} />);

    expect(screen.getAllByTestId("look-patchwork-tile")).toHaveLength(9);
    expect(screen.getByText("+3")).toBeInTheDocument();
  });

  it("renders a placeholder when there is no item", () => {
    render(<LookPatchwork mediaIds={null} />);

    expect(screen.queryAllByTestId("look-patchwork-tile")).toHaveLength(0);
    expect(screen.getByTestId("look-patchwork")).toBeInTheDocument();
  });
});
