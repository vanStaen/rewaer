import React from "react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { ContactTab } from "./ContactTab";
import {
  deleteContactMessage,
  editContactMessage,
  fetchAdminContact,
  markContactThreadRead,
  replyToContact,
  setContactThreadResolved,
} from "../contact";

jest.mock("../contact", () => ({
  deleteContactMessage: jest.fn(),
  editContactMessage: jest.fn(),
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
      key: "conversation-10",
      id: 10,
      user: {
        id: 2,
        userName: "bob",
        firstName: "Bob",
        lastName: null,
        avatar: "bob.jpg",
        archived: false,
      },
      visitor: null,
      messages: [
        message(1, "The app is great"),
        message(3, "Thanks Bob!", true),
      ],
      unreadCount: 1,
      resolved: false,
    },
    {
      key: "conversation-11",
      id: 11,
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
    expect(markContactThreadRead).toHaveBeenCalledWith("conversation-10");
    fireEvent.change(screen.getByLabelText("Answer"), {
      target: { value: "Thanks Bob!" },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Send/ }));
    });
    expect(replyToContact).toHaveBeenCalledWith(10, "Thanks Bob!");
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
    expect(setContactThreadResolved).toHaveBeenCalledWith(
      "conversation-10",
      true,
    );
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
      "conversation-11",
      false,
    );
  });

  it("does not answer in a resolved conversation", async () => {
    (fetchAdminContact as jest.Mock).mockResolvedValue({
      ...data,
      threads: [{ ...data.threads[0], resolved: true }],
    });
    await renderTab();
    fireEvent.click(screen.getByText("Resolved (1)"));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /@bob/ }));
    });
    expect(screen.getByText(/Reopen the conversation to answer/)).toBeVisible();
    expect(screen.queryByLabelText("Answer")).toBeNull();
    // The note offers to reopen it, as the header does
    const note = screen.getByRole("status");
    await act(async () => {
      fireEvent.click(within(note).getByRole("button", { name: /Reopen/ }));
    });
    expect(setContactThreadResolved).toHaveBeenCalledWith(
      "conversation-10",
      false,
    );
  });

  it("offers to edit or delete the answers of the team only", async () => {
    await renderTab();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /@bob/ }));
    });
    // One answer of the team, one message of the user
    expect(
      screen.getAllByRole("button", { name: "Edit message" }),
    ).toHaveLength(1);
    expect(
      screen.getAllByRole("button", { name: "Delete message" }),
    ).toHaveLength(1);
    const userMessage = screen.getByText("The app is great").closest("li");
    expect(userMessage?.querySelector("button")).toBeNull();
  });

  it("edits an answer of the team", async () => {
    await renderTab();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /@bob/ }));
    });
    fireEvent.click(screen.getByRole("button", { name: "Edit message" }));
    const field = screen.getByLabelText("Edit the message");
    expect(field).toHaveValue("Thanks Bob!");
    fireEvent.change(field, { target: { value: "Thanks a lot Bob!" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Save" }));
    });
    expect(editContactMessage).toHaveBeenCalledWith(3, "Thanks a lot Bob!");
    expect(screen.queryByLabelText("Edit the message")).not.toBeInTheDocument();
  });

  it("cancels an edit with Escape", async () => {
    await renderTab();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /@bob/ }));
    });
    fireEvent.click(screen.getByRole("button", { name: "Edit message" }));
    fireEvent.keyDown(screen.getByLabelText("Edit the message"), {
      key: "Escape",
    });
    expect(screen.queryByLabelText("Edit the message")).not.toBeInTheDocument();
    expect(editContactMessage).not.toHaveBeenCalled();
  });

  it("deletes an answer of the team once confirmed", async () => {
    await renderTab();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /@bob/ }));
    });
    fireEvent.click(screen.getByRole("button", { name: "Delete message" }));
    expect(
      (await screen.findAllByText("Delete this answer?"))[0],
    ).toBeInTheDocument();
    expect(deleteContactMessage).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(deleteContactMessage).toHaveBeenCalledWith(3));
  });
});
