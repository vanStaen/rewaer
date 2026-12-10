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
        avatar: null,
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

  it("lists the threads of users and visitors", async () => {
    const onUnreadCount = await renderTab();
    expect(screen.getByText("@bob")).toBeInTheDocument();
    expect(screen.getByText("Ann")).toBeInTheDocument();
    expect(onUnreadCount).toHaveBeenCalledWith(2);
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

  it("shows resolved threads and reopens them", async () => {
    await renderTab();
    expect(screen.getByText("Resolved")).toBeInTheDocument();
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
