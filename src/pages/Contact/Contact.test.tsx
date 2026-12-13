import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { authStore } from "@stores/authStore/authStore";
import { postVisitorContactMessage } from "@pages/Inbox/contactApi";
import { Contact } from "./Contact";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock("@stores/authStore/authStore", () => ({
  authStore: { hasAccess: false, isCheckingAccess: false },
}));
jest.mock("@pages/Inbox/contactApi", () => ({
  ...jest.requireActual("@pages/Inbox/contactApi"),
  getContactConversations: jest.fn(),
  postVisitorContactMessage: jest.fn(),
}));

const mockAuth = authStore as { hasAccess: boolean };

const renderContact = () =>
  render(
    <MemoryRouter initialEntries={["/contact"]}>
      <Routes>
        <Route path="/contact" element={<Contact />} />
        <Route path="/inbox/:userName" element={<div>inbox page</div>} />
      </Routes>
    </MemoryRouter>,
  );

describe("Contact", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAuth.hasAccess = false;
  });

  it("opens the conversation with rewaer in the inbox once logged in", () => {
    mockAuth.hasAccess = true;
    renderContact();
    expect(screen.getByText("inbox page")).toBeInTheDocument();
  });

  it("lets a visitor write to rewaer with a name and an email", async () => {
    (postVisitorContactMessage as jest.Mock).mockResolvedValue({
      id: 1,
      text: "Hello",
      fromAdmin: false,
      read: false,
      createdAt: "2026-12-10T10:00:00Z",
    });
    renderContact();
    expect(screen.getByText("rewaer")).toBeInTheDocument();
    const send = screen.getByRole("button", { name: "inbox.send" });

    fireEvent.change(screen.getByLabelText("inbox.placeholder"), {
      target: { value: "Hello" },
    });
    // Not without a name and a valid email
    expect(send).toBeDisabled();
    fireEvent.change(screen.getByLabelText("inbox.contact.name"), {
      target: { value: "Ann" },
    });
    fireEvent.change(screen.getByLabelText("inbox.contact.email"), {
      target: { value: "ann@example.com" },
    });
    expect(send).toBeEnabled();

    await act(async () => {
      fireEvent.click(send);
    });
    expect(postVisitorContactMessage).toHaveBeenCalledWith({
      name: "Ann",
      email: "ann@example.com",
      text: "Hello",
      honeypot: "",
    });
    expect(screen.getByText("Hello")).toBeInTheDocument();
    expect(screen.getByText("inbox.contact.sentByEmail")).toBeInTheDocument();
  });
});
