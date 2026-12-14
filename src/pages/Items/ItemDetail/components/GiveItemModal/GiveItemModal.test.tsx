import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { GiveItemModal } from "./GiveItemModal";
import { transferItem } from "../../../itemApi";
import { itemsStore } from "../../../itemsStore";
import { userStore } from "@stores/userStore/userStore.js";
import { Item } from "@type/itemTypes";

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

jest.mock("../../../itemApi", () => ({ transferItem: jest.fn() }));

jest.mock("../../../itemsStore", () => ({
  itemsStore: { setIsOutOfDate: jest.fn() },
}));

jest.mock("@stores/userStore/userStore.js", () => ({
  userStore: { friends: [] },
}));

const item = { id: 3, title: "Blue coat" } as unknown as Item;
const onClose = jest.fn();

const renderModal = () =>
  render(
    <MemoryRouter>
      <GiveItemModal item={item} open onClose={onClose} />
    </MemoryRouter>,
  );

describe("GiveItemModal", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    userStore.friends = [
      { id: 7, userName: "alice", avatar: null },
      { id: 8, userName: "bob", avatar: null },
    ];
  });

  it("tells the user when they have no friends to give the item to", () => {
    userStore.friends = [];
    renderModal();
    expect(screen.getByText("itemDetail.noFriendsToGive")).toBeInTheDocument();
  });

  it("gives the item to the chosen friend after confirmation", async () => {
    (transferItem as jest.Mock).mockResolvedValue({ id: 3, userId: 8 });
    renderModal();

    const bobRow = screen.getByText("bob").closest("li") as HTMLElement;
    fireEvent.click(bobRow.querySelector("button") as HTMLElement);
    expect(transferItem).not.toHaveBeenCalled();

    const confirmButtons = await screen.findAllByRole("button", {
      name: "itemDetail.give",
    });
    // The confirmation uses the dialog of the app, in its green variant
    expect(document.querySelector(".rwConfirm--neutral")).not.toBeNull();
    // The confirm dialog adds its own "give" button, after the list's
    fireEvent.click(confirmButtons[confirmButtons.length - 1]);

    await waitFor(() => expect(transferItem).toHaveBeenCalledWith(3, 8));
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith("/items"));
    expect(itemsStore.setIsOutOfDate).toHaveBeenCalledWith(true);
    expect(onClose).toHaveBeenCalled();
  });
});
