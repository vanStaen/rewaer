import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { ContactTab } from "./ContactTab";
import {
  fetchAdminContact,
  markContactThreadRead,
  replyToContact,
  setContactThreadResolved,
} from "../contact";

jest.mock("../contact", () => ({
  fetchAdminContact: jest.fn(),
  markContactThreadRead: jest.fn(),
  replyToContact: jest.fn(),
  setContactThreadResolved: jest.fn(),
}));

jest.mock("@hooks/useMediaUrl", () => ({
  useMediaUrl: (media: string | null) => [
    media ? `https://cdn.test/${media}` : null,
    false,
    false,
  ],
}));

const message = (id: number, text: string, fromAdmin = false) => ({
  id,
  text,
  fromAdmin,
  read: false,
  createdAt: "2026-12-10T10:00:00Z",
});

const data = {
  unreadCount: 2,
  threads: [
    {
      key: "user-2",
      user: {
        id: 2,
        userName: "bob",
        firstName: "Bob",
        lastName: null,
        avatar: "bob.jpg",
        archived: false,
      },
      visitor: null,
      messages: [message(1, "The app is great")],
      unreadCount: 1,
      resolved: false,
    },
    {
      key: "visitor-ann@example.com",
      user: null,
      visitor: { name: "Ann", email: "ann@example.com" },
      messages: [message(2, "How do I sign up?")],
      unreadCount: 1,
      resolved: true,
    },
  ],
};

const renderTab = async (onUnreadCount = jest.fn()) => {
  render(
    <MemoryRouter>
      <ContactTab onUnreadCount={onUnreadCount} />
    </MemoryRouter>,
  );
  await act(async () => {});
  return onUnreadCount;
};

describe("ContactTab", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (fetchAdminContact as jest.Mock).mockResolvedValue(data);
  });

  it("lists the open threads, and the resolved ones under their filter", async () => {
    const onUnreadCount = await renderTab();
    expect(screen.getByText("Open (1)")).toBeInTheDocument();
    expect(screen.getByText("Resolved (1)")).toBeInTheDocument();
    expect(screen.getByText("@bob")).toBeInTheDocument();
    expect(screen.queryByText("Ann")).not.toBeInTheDocument();
    expect(onUnreadCount).toHaveBeenCalledWith(2);

    fireEvent.click(screen.getByText("Resolved (1)"));
    expect(screen.getByText("Ann")).toBeInTheDocument();
    expect(screen.queryByText("@bob")).not.toBeInTheDocument();
  });

  it("says when no conversation is open", async () => {
    (fetchAdminContact as jest.Mock).mockResolvedValue({
      ...data,
      threads: [data.threads[1]],
    });
    await renderTab();
    expect(
      screen.getByText("No open conversation: all resolved."),
    ).toBeInTheDocument();
  });

  it("shows the avatar of the user in the thread card", async () => {
    await renderTab();
    const card = screen.getByRole("button", { name: /@bob/ });
    expect(card.querySelector("img")).toHaveAttribute(
      "src",
      "https://cdn.test/bob.jpg",
    );
    // A visitor has no avatar: their initial
    fireEvent.click(screen.getByText("Resolved (1)"));
    const visitorCard = screen.getByRole("button", { name: /Ann/ });
    expect(visitorCard.querySelector("img")).toBeNull();
    expect(visitorCard).toHaveTextContent(/^A/);
  });

  it("reads a thread and answers a user as rewaer", async () => {
    await renderTab();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /@bob/ }));
    });
    expect(markContactThreadRead).toHaveBeenCalledWith("user-2");
    fireEvent.change(screen.getByLabelText("Answer"), {
      target: { value: "Thanks Bob!" },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Send/ }));
    });
    expect(replyToContact).toHaveBeenCalledWith(2, "Thanks Bob!");
  });

  it("answers a visitor by email", async () => {
    await renderTab();
    fireEvent.click(screen.getByText("Resolved (1)"));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Ann/ }));
    });
    expect(
      screen.getByRole("link", { name: /Answer by email/ }),
    ).toHaveAttribute(
      "href",
      expect.stringContaining("mailto:ann@example.com"),
    );
  });

  it("marks a thread as resolved", async () => {
    await renderTab();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /@bob/ }));
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Mark as resolved/ }));
    });
    expect(setContactThreadResolved).toHaveBeenCalledWith("user-2", true);
  });

  it("reopens a resolved thread", async () => {
    await renderTab();
    fireEvent.click(screen.getByText("Resolved (1)"));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Ann/ }));
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Reopen/ }));
    });
    expect(setContactThreadResolved).toHaveBeenCalledWith(
      "visitor-ann@example.com",
      false,
    );
  });
});
