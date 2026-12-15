import React from "react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { Inbox } from "./Inbox";
import { userStore } from "../../stores/userStore/userStore.js";
import {
  getConversations,
  getConversationWith,
  getLinkPreview,
  postHideLinkPreview,
  postAcceptRequest,
  postArchiveConversation,
  postMessage,
  postMessagesRead,
} from "./messageApi";
import { getContactConversations, postContactMessage } from "./contactApi";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options?.userName ? `${key}:${options.userName}` : key,
  }),
}));
jest.mock("../../hooks/useMediaUrl", () => ({
  useMediaUrl: () => [null, false, false],
}));
jest.mock("../../stores/authStore/authStore.js", () => ({
  authStore: { hasAccess: true, isCheckingAccess: false },
}));
jest.mock("../../stores/userStore/userStore.js", () => ({
  userStore: {
    id: 1,
    userName: "alice",
    fetchBlockedUsers: jest.fn(),
    favoriteEmojis: ["🔥", "😍"],
    setFavoriteEmojis: jest.fn(),
  },
}));
jest.mock("../../stores/pageStore/pageStore", () => ({
  pageStore: {
    setMenuSelected: jest.fn(),
    fetchUnreadMessagesCount: jest.fn(),
  },
}));
// The confirmation dialog shows its title, and confirms at once
const mockConfirmTitles: unknown[] = [];
jest.mock("../../helpers/confirmAction", () => ({
  confirmDialog: (
    _confirm: unknown,
    { title, onOk }: { title: unknown; onOk: () => unknown },
  ) => {
    mockConfirmTitles.push(title);
    return onOk();
  },
}));
jest.mock("./contactApi", () => ({
  ...jest.requireActual("./contactApi"),
  getContactConversations: jest.fn(),
  postContactMessage: jest.fn(),
  postContactRead: jest.fn(),
}));
jest.mock("./messageApi", () => ({
  MESSAGE_MAX_LENGTH: 2000,
  getConversations: jest.fn(),
  getConversationWith: jest.fn(),
  postMessage: jest.fn(),
  postMessagesRead: jest.fn(),
  postAcceptRequest: jest.fn(),
  postRefuseRequest: jest.fn(),
  postArchiveConversation: jest.fn(),
  getLinkPreview: jest.fn(() => Promise.resolve(null)),
  postHideLinkPreview: jest.fn(),
  searchRecipients: jest.fn(),
}));

const bob = { id: 2, userName: "bob", firstName: "Bob", avatar: null };
const carol = { id: 3, userName: "carol", firstName: "Carol", avatar: null };

const message = (id: number, senderId: number, text: string, read = true) => ({
  id,
  conversationId: 7,
  senderId,
  recipientId: senderId === 1 ? 2 : 1,
  text,
  read,
  createdAt: "2026-12-01T10:00:00Z",
});

const conversations = [
  {
    id: 8,
    status: "pending",
    requesterId: 3,
    isRequest: true,
    isWaiting: false,
    user: carol,
    lastMessage: message(3, 3, "Hi, can we talk?", false),
    unreadCount: 1,
  },
  {
    id: 7,
    status: "accepted",
    requesterId: 1,
    isRequest: false,
    isWaiting: false,
    user: bob,
    lastMessage: message(2, 1, "See you!"),
    unreadCount: 0,
  },
];

const thread = (overrides = {}) => ({
  user: bob,
  conversation: { id: 7, status: "accepted", requesterId: 1 },
  isRequest: false,
  isWaiting: false,
  isFriend: true,
  canWrite: true,
  messages: [message(1, 2, "Hello Alice", false), message(2, 1, "See you!")],
  ...overrides,
});

const renderAt = async (path: string) => {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/inbox" element={<Inbox />} />
        <Route path="/inbox/:userName" element={<Inbox />} />
        <Route path="/inbox/:userName/:conversationId" element={<Inbox />} />
      </Routes>
    </MemoryRouter>,
  );
  await act(async () => {});
};

describe("Inbox", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (getConversations as jest.Mock).mockResolvedValue(conversations);
    (getConversationWith as jest.Mock).mockResolvedValue(thread());
    (getContactConversations as jest.Mock).mockResolvedValue([]);
  });

  it("lists the conversation with rewaer once it has messages", async () => {
    (getContactConversations as jest.Mock).mockResolvedValue([
      {
        id: 4,
        resolved: false,
        messages: [
          {
            id: 1,
            text: "We fixed it!",
            fromAdmin: true,
            read: false,
            createdAt: "2026-12-02T10:00:00Z",
          },
        ],
      },
    ]);
    await renderAt("/inbox");
    const entry = screen.getByRole("link", { name: /@rewaer/ });
    expect(entry).toHaveAttribute("href", "/inbox/rewaer");
    expect(within(entry).getByText("We fixed it!")).toBeInTheDocument();
    expect(within(entry).getByText("1")).toBeInTheDocument();
  });

  it("writes to rewaer at /inbox/rewaer, not to a user", async () => {
    (postContactMessage as jest.Mock).mockResolvedValue({});
    await renderAt("/inbox/rewaer");
    expect(getConversationWith).not.toHaveBeenCalled();
    expect(screen.getByText("inbox.contact.subtitle")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("inbox.placeholder"), {
      target: { value: "Hello team" },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "inbox.send" }));
    });
    expect(postContactMessage).toHaveBeenCalledWith("Hello team");
    expect(postMessage).not.toHaveBeenCalled();
  });

  it("lists the message requests apart from the conversations", async () => {
    await renderAt("/inbox");
    expect(screen.getByText("inbox.requests")).toBeInTheDocument();
    expect(screen.getByText("@carol")).toBeInTheDocument();
    expect(screen.getByText("@bob")).toBeInTheDocument();
    expect(screen.getByText("inbox.select")).toBeInTheDocument();
  });

  it("offers to start a new conversation", async () => {
    await renderAt("/inbox");
    expect(
      screen.getByRole("button", { name: /inbox.new.button/ }),
    ).toBeInTheDocument();
  });

  it("shows an empty state without conversations", async () => {
    (getConversations as jest.Mock).mockResolvedValue([]);
    await renderAt("/inbox");
    expect(screen.getByText("inbox.emptyTitle")).toBeInTheDocument();
  });

  it("opens a conversation and marks the new messages as read", async () => {
    await renderAt("/inbox/bob");
    expect(getConversationWith).toHaveBeenCalledWith("bob", undefined);
    expect(screen.getByText("Hello Alice")).toBeInTheDocument();
    expect(postMessagesRead).toHaveBeenCalledWith(2);
  });

  it("lets the recipient report a message, not the sender", async () => {
    await renderAt("/inbox/bob");
    // Only under the message of Bob, not under the one of Alice
    const reports = screen.getAllByRole("button", {
      name: "report.reportContent",
    });
    expect(reports).toHaveLength(1);
    fireEvent.click(reports[0]);
    expect(
      await screen.findByText("report.titleElement.message:bob"),
    ).toBeInTheDocument();
  });

  it("shows a preview of the links of a message", async () => {
    (getLinkPreview as jest.Mock).mockImplementation((url: string) =>
      Promise.resolve(
        url === "https://example.com/coat"
          ? {
              url,
              title: "A green coat",
              description: "Second hand, like new",
              image: null,
              siteName: "Example",
            }
          : null,
      ),
    );
    (getConversationWith as jest.Mock).mockResolvedValue(
      thread({
        messages: [
          message(1, 2, "Look: https://example.com/coat. Or https://none.org"),
        ],
      }),
    );
    await renderAt("/inbox/bob");
    expect(getLinkPreview).toHaveBeenCalledWith("https://example.com/coat");
    expect(getLinkPreview).toHaveBeenCalledWith("https://none.org");
    const card = screen.getByText("A green coat").closest("a");
    expect(card).toHaveAttribute("href", "https://example.com/coat");
    expect(screen.getByText("Second hand, like new")).toBeInTheDocument();
    // No preview for the other page: its address is shown instead
    expect(screen.getByText("none.org").closest("a")).toHaveAttribute(
      "href",
      "https://none.org",
    );
  });

  it("lets the sender remove the preview of a link", async () => {
    (postHideLinkPreview as jest.Mock).mockResolvedValue({});
    (getConversationWith as jest.Mock).mockResolvedValue(
      thread({
        messages: [
          message(1, 2, "From Bob: https://bob.com"),
          message(2, 1, "From me: https://me.com"),
          {
            ...message(3, 1, "Hidden: https://gone.com"),
            hiddenLinkPreviews: ["https://gone.com"],
          },
        ],
      }),
    );
    await renderAt("/inbox/bob");
    expect(screen.getByText("bob.com")).toBeInTheDocument();
    expect(screen.queryByText("gone.com")).toBeNull();
    // Only on my own message
    const remove = screen.getAllByLabelText("inbox.removePreview");
    expect(remove).toHaveLength(1);
    await act(async () => {
      fireEvent.click(remove[0]);
    });
    expect(postHideLinkPreview).toHaveBeenCalledWith(2, "https://me.com");
    expect(screen.queryByText("me.com")).toBeNull();
  });

  it("sends a message", async () => {
    (postMessage as jest.Mock).mockResolvedValue({});
    await renderAt("/inbox/bob");
    fireEvent.change(screen.getByLabelText("inbox.placeholder"), {
      target: { value: "  How are you? " },
    });
    await act(async () => {
      fireEvent.click(screen.getByLabelText("inbox.send"));
    });
    expect(postMessage).toHaveBeenCalledWith(2, "How are you?");
  });

  it("shows two rows of favorites at most", async () => {
    const many = Array.from({ length: 20 }, (_, i) =>
      String.fromCodePoint(0x1f600 + i),
    );
    const store = userStore as unknown as { favoriteEmojis: string[] };
    const before = store.favoriteEmojis;
    store.favoriteEmojis = many;
    try {
      await renderAt("/inbox/bob");
      fireEvent.click(screen.getByLabelText("inbox.emojis.open"));
      const favorites = screen.getByRole("region", {
        name: "inbox.emojis.favorites",
      });
      expect(within(favorites).getAllByRole("button")).toHaveLength(16);
    } finally {
      store.favoriteEmojis = before;
    }
  });

  it("adds emojis to the message, the favorites first", async () => {
    (postMessage as jest.Mock).mockResolvedValue({
      favoriteEmojis: ["😍", "🔥"],
    });
    await renderAt("/inbox/bob");
    const input = screen.getByLabelText("inbox.placeholder");
    fireEvent.change(input, { target: { value: "Nice" } });
    fireEvent.click(screen.getByLabelText("inbox.emojis.open"));

    const favorites = screen.getByRole("region", {
      name: "inbox.emojis.favorites",
    });
    const picked = within(favorites).getAllByRole("button");
    expect(picked.map((b) => b.textContent)).toEqual(["🔥", "😍"]);
    expect(
      screen.getByRole("region", { name: "inbox.emojis.fashion" }),
    ).toBeInTheDocument();

    fireEvent.click(picked[1]);
    expect(input).toHaveValue("Nice😍");

    await act(async () => {
      fireEvent.click(screen.getByLabelText("inbox.send"));
    });
    expect(postMessage).toHaveBeenCalledWith(2, "Nice😍");
    // The new favorites are kept
    expect(userStore.setFavoriteEmojis).toHaveBeenCalledWith(["😍", "🔥"]);
  });

  it("asks to accept a message from someone who is not a friend", async () => {
    (getConversationWith as jest.Mock).mockResolvedValue(
      thread({
        user: carol,
        isRequest: true,
        isFriend: false,
        conversation: { id: 8, status: "pending", requesterId: 3 },
        messages: [message(3, 3, "Hi, can we talk?", false)],
      }),
    );
    await renderAt("/inbox/carol");
    expect(
      screen.getByText("inbox.requestDescription:carol"),
    ).toBeInTheDocument();
    // No answer before accepting
    expect(screen.queryByLabelText("inbox.placeholder")).toBeNull();
    expect(screen.getByText("inbox.refuseAndBlock")).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByText("inbox.accept"));
    });
    expect(postAcceptRequest).toHaveBeenCalledWith(3);
  });

  it("tells that a first message to a stranger is a request", async () => {
    (getConversationWith as jest.Mock).mockResolvedValue(
      thread({
        user: carol,
        conversation: null,
        isFriend: false,
        messages: [],
      }),
    );
    await renderAt("/inbox/carol");
    expect(
      screen.getByText("inbox.firstMessageIsRequest:carol"),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("inbox.placeholder")).toBeInTheDocument();
  });

  it("hides the form when the user can't be written to", async () => {
    (getConversationWith as jest.Mock).mockResolvedValue(
      thread({ canWrite: false }),
    );
    await renderAt("/inbox/bob");
    expect(screen.getByText("inbox.cantWrite")).toBeInTheDocument();
    expect(screen.queryByLabelText("inbox.placeholder")).toBeNull();
  });

  describe("contact conversations resolved by the team", () => {
    const contactMessage = (
      id: number,
      text: string,
      fromAdmin = false,
      day = id,
    ) => ({
      id,
      text,
      fromAdmin,
      read: true,
      createdAt: `2026-12-0${day}T10:00:00Z`,
    });
    const resolvedConversation = {
      id: 4,
      resolved: true,
      messages: [
        contactMessage(1, "My picture won't upload"),
        contactMessage(2, "We fixed it!", true),
      ],
    };
    const newConversation = {
      id: 5,
      resolved: false,
      messages: [contactMessage(3, "It's broken again")],
    };
    const threadOf = () =>
      document.querySelector(".inboxThread__messages") as HTMLElement;

    it("is listed with the archived conversations, at its own page", async () => {
      (getContactConversations as jest.Mock).mockResolvedValue([
        resolvedConversation,
      ]);
      await renderAt("/inbox");
      const titles = screen
        .getAllByRole("heading", { level: 2 })
        .map((h) => h.textContent);
      expect(titles[titles.length - 1]).toBe("inbox.archived");
      const entry = screen.getByRole("link", { name: /@rewaer/ });
      expect(entry).toHaveAttribute("href", "/inbox/rewaer/4");
      expect(entry).toHaveClass("inboxEntry--archived");
      expect(
        within(entry).getByText("inbox.contact.resolvedShort"),
      ).toBeInTheDocument();
    });

    it("looks archived and can't be written in", async () => {
      (getContactConversations as jest.Mock).mockResolvedValue([
        resolvedConversation,
      ]);
      await renderAt("/inbox/rewaer/4");
      expect(within(threadOf()).getByText("We fixed it!")).toBeInTheDocument();
      expect(screen.getByText("inbox.contact.resolved")).toBeInTheDocument();
      expect(
        screen.getByText("inbox.contact.resolvedNotice"),
      ).toBeInTheDocument();
      expect(screen.queryByLabelText("inbox.placeholder")).toBeNull();
    });

    it("leaves a brand new conversation to write in at /inbox/rewaer", async () => {
      (getContactConversations as jest.Mock).mockResolvedValue([
        resolvedConversation,
      ]);
      (postContactMessage as jest.Mock).mockResolvedValue({});
      await renderAt("/inbox/rewaer");
      expect(screen.getByText("inbox.contact.intro")).toBeInTheDocument();
      expect(within(threadOf()).queryByText("We fixed it!")).toBeNull();
      expect(screen.queryByText("inbox.contact.resolved")).toBeNull();
      fireEvent.change(screen.getByLabelText("inbox.placeholder"), {
        target: { value: "A new question" },
      });
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "inbox.send" }));
      });
      expect(postContactMessage).toHaveBeenCalledWith("A new question");
    });

    it("lists the new conversation apart from the archived one", async () => {
      (getContactConversations as jest.Mock).mockResolvedValue([
        resolvedConversation,
        newConversation,
      ]);
      await renderAt("/inbox/rewaer");
      const entries = screen.getAllByRole("link", { name: /@rewaer/ });
      expect(entries.map((e) => e.getAttribute("href"))).toEqual([
        "/inbox/rewaer",
        "/inbox/rewaer/4",
      ]);
      expect(entries[0]).not.toHaveClass("inboxEntry--archived");
      expect(entries[1]).toHaveClass("inboxEntry--archived");
      // Only the new conversation, open to write in
      expect(
        within(threadOf()).getByText("It's broken again"),
      ).toBeInTheDocument();
      expect(within(threadOf()).queryByText("We fixed it!")).toBeNull();
      expect(screen.getByText("inbox.contact.notice")).toBeInTheDocument();
      expect(screen.getByLabelText("inbox.placeholder")).toBeInTheDocument();
    });
  });

  describe("archived conversations", () => {
    const archivedEntry = {
      ...conversations[1],
      id: 5,
      archived: true,
      lastMessage: message(4, 2, "An old chat"),
    };
    const archivedThread = (overrides = {}) =>
      thread({
        conversation: {
          id: 5,
          status: "accepted",
          requesterId: 1,
          archived: true,
          archivedBy: 2,
          archivedAt: "2026-12-05T10:00:00Z",
        },
        canWrite: false,
        messages: [message(4, 2, "An old chat")],
        ...overrides,
      });

    it("lists them after the others, linking to the archived one", async () => {
      (getConversations as jest.Mock).mockResolvedValue([
        archivedEntry,
        ...conversations,
      ]);
      await renderAt("/inbox");
      const titles = screen
        .getAllByRole("heading", { level: 2 })
        .map((h) => h.textContent);
      expect(titles[titles.length - 1]).toBe("inbox.archived");
      const entry = screen.getByRole("link", { name: /An old chat/ });
      expect(entry).toHaveAttribute("href", "/inbox/bob/5");
      expect(entry).toHaveClass("inboxEntry--archived");
    });

    it("can be read but not written in", async () => {
      (getConversationWith as jest.Mock).mockResolvedValue(archivedThread());
      await renderAt("/inbox/bob/5");
      expect(getConversationWith).toHaveBeenCalledWith("bob", 5);
      expect(screen.getByText("An old chat")).toBeInTheDocument();
      expect(screen.getByText("inbox.archivedNotice")).toBeInTheDocument();
      expect(screen.queryByLabelText("inbox.placeholder")).toBeNull();
      // the last line tells who archived it
      const lines = screen.getAllByRole("listitem");
      expect(lines[lines.length - 1]).toHaveTextContent("inbox.archivedBy:bob");
      expect(
        screen.queryByRole("button", { name: "inbox.archive" }),
      ).toBeNull();
    });

    it("tells when you archived it yourself", async () => {
      (getConversationWith as jest.Mock).mockResolvedValue(
        archivedThread({
          conversation: { id: 5, archived: true, archivedBy: 1 },
        }),
      );
      await renderAt("/inbox/bob/5");
      expect(screen.getByText("inbox.archivedByYou")).toBeInTheDocument();
    });

    it("archives the open conversation once confirmed", async () => {
      (postArchiveConversation as jest.Mock).mockResolvedValue({
        id: 7,
        archived: true,
      });
      await renderAt("/inbox/bob");
      const button = screen.getByRole("button", { name: "inbox.archive" });
      // the long text, and the short one for small screens
      expect(within(button).getByText("inbox.archive")).toBeInTheDocument();
      expect(
        within(button).getByText("inbox.archiveShort"),
      ).toBeInTheDocument();
      await act(async () => {
        fireEvent.click(button);
      });
      expect(mockConfirmTitles).toContain("inbox.archiveConfirmTitle:bob");
      expect(postArchiveConversation).toHaveBeenCalledWith(2);
      expect(getConversationWith).toHaveBeenLastCalledWith("bob", 7);
    });

    it("can't archive a conversation that doesn't exist yet", async () => {
      (getConversationWith as jest.Mock).mockResolvedValue(
        thread({ conversation: null, messages: [] }),
      );
      await renderAt("/inbox/bob");
      expect(
        screen.queryByRole("button", { name: "inbox.archive" }),
      ).toBeNull();
    });
  });
});
