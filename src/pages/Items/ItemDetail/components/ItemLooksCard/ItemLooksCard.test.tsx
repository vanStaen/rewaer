import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { ItemLooksCard } from "./ItemLooksCard";
import { Look } from "@type/lookTypes";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

jest.mock("@hooks/useMediaUrl", () => ({
  useMediaUrl: () => [null, false, null],
}));

const makeLook = (id: number, title: string) =>
  ({ id, title, mediaId: null, itemMediaIds: [] }) as unknown as Look;

const renderCard = (looks: Look[], isLoading = false) =>
  render(
    <MemoryRouter>
      <ItemLooksCard
        looks={looks}
        isLoading={isLoading}
        getLookSubtitle={(look) => `subtitle ${look.id}`}
      />
    </MemoryRouter>,
  );

describe("ItemLooksCard", () => {
  it("links each look to its look page", () => {
    renderCard([makeLook(7, "Sunday brunch"), makeLook(8, "Office")]);
    expect(screen.getByText("Sunday brunch").closest("a")).toHaveAttribute(
      "href",
      "/look/7",
    );
    expect(screen.getByText("Office").closest("a")).toHaveAttribute(
      "href",
      "/look/8",
    );
    expect(screen.getByText("subtitle 7")).toBeInTheDocument();
    expect(screen.getByText("itemDetail.looksCount")).toBeInTheDocument();
  });

  it("says when the item is in no look", () => {
    renderCard([]);
    expect(screen.getByText("itemDetail.noLooks")).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("shows neither the list nor the empty text while loading", () => {
    renderCard([], true);
    expect(screen.queryByText("itemDetail.noLooks")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
  });
});
