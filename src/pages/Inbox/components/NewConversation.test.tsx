import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useParams } from "react-router-dom";

import { NewConversation } from "./NewConversation";
import { searchRecipients } from "../messageApi";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options?.query ? `${key}:${options.query}` : key,
  }),
}));
jest.mock("../../../hooks/useMediaUrl", () => ({
  useMediaUrl: () => [null, false, false],
}));
jest.mock("../messageApi", () => ({ searchRecipients: jest.fn() }));

const OpenedConversation = () => {
  const { userName } = useParams();
  return <p>conversation with {userName}</p>;
};

const renderPicker = () =>
  render(
    <MemoryRouter initialEntries={["/inbox"]}>
      <Routes>
        <Route path="/inbox" element={<NewConversation />} />
        <Route path="/inbox/:userName" element={<OpenedConversation />} />
      </Routes>
    </MemoryRouter>,
  );

const open = () =>
  fireEvent.click(screen.getByRole("button", { name: /inbox.new.button/ }));

const type = (text: string) =>
  fireEvent.change(screen.getByLabelText("inbox.new.placeholder"), {
    target: { value: text },
  });

describe("NewConversation", () => {
  beforeEach(() => jest.clearAllMocks());

  it("explains who can be found before searching", () => {
    renderPicker();
    open();
    expect(screen.getByText("inbox.new.hint")).toBeInTheDocument();
    expect(searchRecipients).not.toHaveBeenCalled();
  });

  it("lists the users found, friends marked, and opens the conversation", async () => {
    (searchRecipients as jest.Mock).mockResolvedValue([
      { id: 2, userName: "bob", firstName: "Bob", isFriend: true },
      { id: 3, userName: "bobby", firstName: null, isFriend: false },
    ]);
    renderPicker();
    open();
    type("bo");

    expect(await screen.findByText("@bob")).toBeInTheDocument();
    expect(searchRecipients).toHaveBeenCalledWith("bo");
    expect(screen.getByText("inbox.new.friend")).toBeInTheDocument();
    expect(screen.getByText("inbox.new.request")).toBeInTheDocument();

    fireEvent.click(screen.getByText("@bobby"));
    expect(
      await screen.findByText("conversation with bobby"),
    ).toBeInTheDocument();
  });

  it("says when nobody can be written to", async () => {
    (searchRecipients as jest.Mock).mockResolvedValue([]);
    renderPicker();
    open();
    type("zed");
    expect(
      await screen.findByText("inbox.new.noResults:zed"),
    ).toBeInTheDocument();
  });

  it("says when the search failed", async () => {
    (searchRecipients as jest.Mock).mockRejectedValue(new Error("offline"));
    renderPicker();
    open();
    type("bo");
    await waitFor(() =>
      expect(screen.getByText("inbox.new.error")).toBeInTheDocument(),
    );
  });
});
