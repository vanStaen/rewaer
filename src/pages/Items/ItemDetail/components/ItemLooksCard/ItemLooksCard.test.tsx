import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { ItemLooksCard } from "./ItemLooksCard";
import { Look } from "@type/lookTypes";

const mockNavigate = jest.fn();

jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => mockNavigate,
}));

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

jest.mock("@hooks/useMediaUrl", () => ({
  useMediaUrl: () => [null, false, null],
}));

const makeLook = (id: number, title: string) =>
  ({ id, title, mediaId: null, itemMediaIds: [] }) as unknown as Look;

const renderCard = (itemId?: number) =>
  render(
    <MemoryRouter>
      <ItemLooksCard
        looks={[makeLook(7, "Sunday brunch"), makeLook(8, "Office")]}
        itemId={itemId}
        getLookSubtitle={(look) => `subtitle ${look.id}`}
      />
    </MemoryRouter>,
  );

describe("ItemLooksCard", () => {
  beforeEach(() => mockNavigate.mockClear());

  it("links each look to its look page", () => {
    renderCard(3);
    expect(screen.getByText("itemDetail.inLooks")).toBeInTheDocument();
    expect(
      screen.getByText("itemDetail.looksCount itemDetail.looksCta"),
    ).toBeInTheDocument();
    expect(screen.getByText("Sunday brunch").closest("a")).toHaveAttribute(
      "href",
      "/look/7",
    );
    expect(screen.getByText("Office").closest("a")).toHaveAttribute(
      "href",
      "/look/8",
    );
    expect(screen.getByText("subtitle 7")).toBeInTheDocument();
  });

  it("creates another look with the item pre-selected", () => {
    renderCard(3);
    fireEvent.click(screen.getByRole("button", { name: /looks.createALook/ }));
    expect(mockNavigate).toHaveBeenCalledWith("/looks/create?item=3");
  });

  it("creates a look without item when none is given", () => {
    renderCard();
    fireEvent.click(screen.getByRole("button", { name: /looks.createALook/ }));
    expect(mockNavigate).toHaveBeenCalledWith("/looks/create");
  });
});
