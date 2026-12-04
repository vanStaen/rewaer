import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { LookItemsCard } from "./LookItemsCard";
import { Item } from "@type/itemTypes";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

jest.mock("../../../CreateLook/components/ItemImage", () => ({
  ItemImage: ({ item }: { item: Item }) => (
    <div data-testid={`item-image-${item.id}`} />
  ),
}));

const makeItem = (id: number, title: string) => ({ id, title }) as Item;

const renderCard = (canEdit = true) =>
  render(
    <MemoryRouter>
      <LookItemsCard
        items={[makeItem(1, "BlackShirt"), makeItem(2, "RedChucks")]}
        itemCount={2}
        isLoading={false}
        canEdit={canEdit}
        getItemSubtitle={() => ""}
        onEditItems={jest.fn()}
      />
    </MemoryRouter>,
  );

describe("LookItemsCard", () => {
  it("links each item to its item page", () => {
    renderCard();
    expect(screen.getByText("BlackShirt").closest("a")).toHaveAttribute(
      "href",
      "/items/1",
    );
    expect(screen.getByText("RedChucks").closest("a")).toHaveAttribute(
      "href",
      "/items/2",
    );
  });

  it("does not show a remove action", () => {
    renderCard();
    expect(screen.queryByText("lookDetail.remove")).toBeNull();
  });
});
