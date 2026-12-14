import React from "react";
import {
  render,
  screen,
  fireEvent,
  within,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { Moodboard } from "./Moodboard";
import {
  addComment,
  deleteInspiration,
  fetchComments,
  fetchMoodboard,
  updateInspiration,
} from "./moodboardApi";
import { Inspiration } from "@type/inspirationTypes";

const mockSetMenuSelected = jest.fn();

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock("@stores/pageStore/pageStore.js", () => ({
  pageStore: { setMenuSelected: (key: string) => mockSetMenuSelected(key) },
}));
jest.mock("@stores/userStore/userStore.js", () => ({
  userStore: { language: "en", id: "1", userName: "me", avatar: null },
}));
jest.mock("@stores/authStore/authStore.js", () => ({
  authStore: { hasAccess: true, isCheckingAccess: false },
}));
jest.mock("@hooks/useMediaUrl", () => ({
  useMediaUrl: (mediaId: string) => [`https://s3/${mediaId}`, false, false],
}));
// The shared edit tools: a button that gives a new picture
jest.mock("@components/ImageEditBar/ImageEditBar", () => ({
  ImageEditBar: ({
    onMediaChange,
  }: {
    onMediaChange: (mediaId: string) => Promise<void>;
  }) => (
    <button type="button" onClick={() => onMediaChange("1/rotated")}>
      rotate
    </button>
  ),
}));
jest.mock("@pages/Items/itemsStore", () => ({
  itemsStore: {
    items: [
      {
        id: "4",
        title: "Linen shirt",
        mediaId: "1/shirt",
        category: null,
        active: true,
        user: { id: "1" },
      },
      {
        id: "5",
        title: "Chinos",
        mediaId: "1/chinos",
        category: null,
        active: true,
        user: { id: "1" },
      },
    ],
    isOutOfDate: false,
    isLoading: false,
    loadItems: jest.fn(),
  },
}));
jest.mock("@pages/Looks/looksStore", () => ({
  looksStore: {
    looks: [{ id: "8", title: "Summer", mediaId: "1/summer", active: true }],
    isOutOfDate: false,
    isLoading: false,
    loadLooks: jest.fn(),
  },
}));
jest.mock("./moodboardApi", () => ({
  fetchMoodboard: jest.fn(),
  updateInspiration: jest.fn(),
  deleteInspiration: jest.fn(),
  fetchComments: jest.fn(),
  addComment: jest.fn(),
  deleteComment: jest.fn(),
}));

const INSPIRATIONS: Inspiration[] = [
  {
    id: "1",
    private: false,
    source: "mine",
    uploaderId: "1",
    uploader: { id: "1", userName: "me" },
    mediaId: "1/a",
    items: [4],
    looks: [8],
    linkedItems: [{ id: "4", title: "Linen shirt", mediaId: "1/shirt" }],
    linkedLooks: [{ id: "8", title: "Summer", mediaId: "1/summer" }],
    text: "Linen shirt tucked in, rolled sleeves.",
    link: "https://www.example.com/summer-linen",
    createdAt: Date.UTC(2026, 5, 1),
  },
  {
    id: "2",
    private: true,
    source: "visitors",
    mediaId: "2/b",
    uploaderId: "2",
    uploader: { id: "2", userName: "vic" },
    commentCount: 2,
  },
  {
    id: "3",
    private: true,
    source: "mine",
    uploaderId: "1",
    uploader: { id: "1", userName: "me" },
    mediaId: "1/c",
  },
];

const renderMoodboard = (path = "/moodboard") =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="moodboard/" element={<Moodboard />} />
        <Route path="moodboard/add" element={<div>add page</div>} />
        <Route path="vic" element={<div>profile of vic</div>} />
      </Routes>
    </MemoryRouter>,
  );

const cards = () => screen.getAllByTestId("inspiration-card");

describe("Moodboard", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (fetchMoodboard as jest.Mock).mockResolvedValue(INSPIRATIONS);
  });

  it("loads the moodboard and selects the menu entry", async () => {
    renderMoodboard();
    expect(await screen.findAllByTestId("inspiration-card")).toHaveLength(3);
    expect(screen.getByText("moodboard.yourMoodboard")).toBeInTheDocument();
    expect(screen.getByTestId("moodboard-count")).toHaveTextContent(
      "moodboard.inspirationsCount",
    );
    expect(mockSetMenuSelected).toHaveBeenCalledWith("moodboard");
    expect(
      within(cards()[0]).getByAltText("Linen shirt tucked in, rolled sleeves."),
    ).toHaveAttribute("src", "https://s3/1/a");
  });

  it("shows an empty moodboard", async () => {
    (fetchMoodboard as jest.Mock).mockResolvedValue([]);
    renderMoodboard();
    expect(
      await screen.findByText("moodboard.noInspirationYet"),
    ).toBeInTheDocument();
  });

  it("shows an error when the moodboard can't be loaded", async () => {
    (fetchMoodboard as jest.Mock).mockRejectedValue(new Error("down"));
    renderMoodboard();
    await waitFor(() =>
      expect(screen.queryByTestId("moodboard-grid")).toBeNull(),
    );
    expect(fetchMoodboard).toHaveBeenCalledTimes(1);
  });

  it("shows the creation date in the footer of the cards", async () => {
    renderMoodboard();
    const [card] = await screen.findAllByTestId("inspiration-card");
    const date = within(card).getByTestId("inspiration-date");
    expect(date).toHaveTextContent("June 1, 2026");
    expect(date).toHaveAttribute("dateTime", "2026-06-01T00:00:00.000Z");
  });

  it("opens the add inspiration page", async () => {
    renderMoodboard();
    fireEvent.click(
      screen.getByRole("button", { name: /moodboard.addInspiration/ }),
    );
    expect(screen.getByText("add page")).toBeInTheDocument();
  });

  it("filters by who uploaded them and shows the sender", async () => {
    renderMoodboard();
    await screen.findAllByTestId("inspiration-card");
    fireEvent.click(screen.getByText("moodboard.fromMe"));
    expect(cards()).toHaveLength(2);
    fireEvent.click(screen.getByText("moodboard.fromVisitors"));
    expect(cards()).toHaveLength(1);
    expect(
      within(cards()[0]).getByRole("link", { name: "vic" }),
    ).toHaveAttribute("href", "/user/vic");
  });

  it("counts the linked items and looks, shows the text and the link", async () => {
    renderMoodboard();
    const [card] = await screen.findAllByTestId("inspiration-card");
    expect(
      within(card).getByTestId("inspiration-item-count"),
    ).toHaveTextContent("1");
    expect(
      within(card).getByTestId("inspiration-look-count"),
    ).toHaveTextContent("1");
    expect(
      within(card).getByText("Linen shirt tucked in, rolled sleeves."),
    ).toBeInTheDocument();
    const link = within(card).getByRole("link", { name: /example.com/ });
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("filters on public or private inspirations", async () => {
    renderMoodboard();
    await screen.findAllByTestId("inspiration-card");
    expect(screen.getAllByTestId("inspiration-private")).toHaveLength(2);
    fireEvent.mouseDown(
      screen.getByRole("combobox", { name: "moodboard.visibility" }),
    );
    fireEvent.click(
      screen
        .getAllByText("moodboard.publicInspirations")
        .find((el) => el.closest(".ant-select-item-option"))!,
    );
    expect(cards()).toHaveLength(1);
  });

  // Opens the menu of a card and clicks one of its entries
  const clickCardMenuEntry = async (card: HTMLElement, label: string) => {
    fireEvent.click(within(card).getByTestId("inspiration-card-menu"));
    const menu = await waitFor(() => {
      const el = document.querySelector(".ant-dropdown-menu");
      if (!el) throw new Error("no menu");
      return el as HTMLElement;
    });
    fireEvent.click(within(menu).getByText(label));
  };

  it("makes an own inspiration private", async () => {
    (updateInspiration as jest.Mock).mockResolvedValue({
      ...INSPIRATIONS[0],
      private: true,
    });
    renderMoodboard();
    const [card] = await screen.findAllByTestId("inspiration-card");
    await clickCardMenuEntry(card, "moodboard.makePrivate");
    expect(updateInspiration).toHaveBeenCalledWith("1", { private: true });
    expect(
      await within(card).findByTestId("inspiration-private"),
    ).toBeInTheDocument();
  });

  it("makes an inspiration sent by a visitor public", async () => {
    (updateInspiration as jest.Mock).mockResolvedValue({
      ...INSPIRATIONS[1],
      private: false,
    });
    renderMoodboard();
    await screen.findAllByTestId("inspiration-card");
    const card = cards()[1];
    expect(within(card).getByTestId("inspiration-private")).toBeInTheDocument();
    await clickCardMenuEntry(card, "moodboard.makePublic");
    expect(updateInspiration).toHaveBeenCalledWith("2", { private: false });
    await waitFor(() =>
      expect(within(card).queryByTestId("inspiration-private")).toBeNull(),
    );
  });

  it("deletes an inspiration after confirmation", async () => {
    (deleteInspiration as jest.Mock).mockResolvedValue({ success: true });
    renderMoodboard();
    const [, card] = await screen.findAllByTestId("inspiration-card");
    await clickCardMenuEntry(card, "moodboard.delete");
    // The confirmation dialog of the app
    const dialog = await waitFor(() => {
      const el = document.querySelector(".rwConfirm");
      if (!el) throw new Error("no confirmation dialog");
      return el as HTMLElement;
    });
    expect(deleteInspiration).not.toHaveBeenCalled();
    fireEvent.click(
      within(dialog).getByRole("button", { name: "moodboard.delete" }),
    );
    await waitFor(() => expect(cards()).toHaveLength(2));
    expect(deleteInspiration).toHaveBeenCalledWith("2");
  });

  describe("inspiration viewer", () => {
    const COMMENT = {
      id: "10",
      inspirationId: "1",
      authorId: "2",
      author: { id: "2", userName: "vic", avatar: null },
      text: "Great look!",
      createdAt: Date.now() - 3 * 3600 * 1000,
    };
    const viewer = () => screen.getByTestId("inspiration-viewer");
    const openMenu = async () => {
      fireEvent.click(
        within(viewer()).getByRole("button", {
          name: "moodboard.viewer.moreActions",
        }),
      );
      return waitFor(() => {
        const menu = document.querySelector(".ant-dropdown-menu");
        if (!menu) throw new Error("no menu");
        return menu as HTMLElement;
      });
    };

    beforeEach(() => {
      (fetchComments as jest.Mock).mockResolvedValue([COMMENT]);
    });

    it("opens a picture with its data and comments, and closes", async () => {
      renderMoodboard();
      const [card] = await screen.findAllByTestId("inspiration-card");
      fireEvent.click(
        within(card).getByRole("button", { name: "moodboard.viewer.open" }),
      );
      expect(
        within(viewer()).getByAltText("Linen shirt tucked in, rolled sleeves."),
      ).toHaveAttribute("src", "https://s3/1/a");
      // The note, by its author (the owner: "me")
      expect(
        within(viewer()).getByText("Linen shirt tucked in, rolled sleeves.", {
          selector: "p",
        }),
      ).toHaveTextContent("me Linen shirt");
      const details = within(viewer()).getByTestId("inspiration-caption");
      expect(
        within(viewer()).getByRole("link", { name: "Linen shirt" }),
      ).toHaveAttribute("href", "/item/4");
      expect(
        within(details).getByRole("link", { name: /example.com/ }),
      ).toHaveAttribute("target", "_blank");
      expect(
        within(details).getByText("moodboard.viewer.addedOn"),
      ).toBeInTheDocument();
      expect(
        within(details).getByText("moodboard.viewer.public"),
      ).toBeInTheDocument();

      expect(
        await within(viewer()).findByText("Great look!"),
      ).toBeInTheDocument();
      expect(
        within(viewer()).getAllByRole("link", { name: "vic" })[0],
      ).toHaveAttribute("href", "/user/vic");
      expect(fetchComments).toHaveBeenCalledWith("1");
      expect(document.body.style.overflow).toBe("hidden");

      fireEvent.click(
        within(viewer()).getByRole("button", {
          name: "moodboard.viewer.close",
        }),
      );
      await waitFor(() =>
        expect(screen.queryByTestId("inspiration-viewer")).toBeNull(),
      );
      expect(document.body.style.overflow).toBe("");
    });

    it("shows who sent an inspiration from a visitor", async () => {
      renderMoodboard("/moodboard?inspiration=2");
      await screen.findByTestId("inspiration-viewer");
      // Nothing linked: no linked items and looks section
      expect(
        within(viewer()).queryByTestId("inspiration-linked-elements"),
      ).toBeNull();
      expect(
        within(viewer()).getByText("moodboard.sentBy"),
      ).toBeInTheDocument();
      expect(
        within(viewer()).getByText("moodboard.private"),
      ).toBeInTheDocument();
    });

    it("shows the note as the first comment, without the empty state", async () => {
      (fetchComments as jest.Mock).mockResolvedValue([]);
      renderMoodboard();
      const found = await screen.findAllByTestId("inspiration-card");
      fireEvent.click(
        within(found[0]).getByRole("button", { name: "moodboard.viewer.open" }),
      );
      await waitFor(() => expect(fetchComments).toHaveBeenCalledWith("1"));
      await waitFor(() =>
        expect(within(viewer()).queryByRole("progressbar")).toBeNull(),
      );
      expect(
        within(viewer()).getByText("Linen shirt tucked in, rolled sleeves.", {
          selector: "p",
        }),
      ).toBeInTheDocument();
      expect(
        within(viewer()).queryByText("moodboard.viewer.noCommentTitle"),
      ).toBeNull();

      // Without a note, the empty state invites to comment
      fireEvent.click(
        within(viewer()).getByRole("button", { name: "moodboard.viewer.next" }),
      );
      expect(
        await within(viewer()).findByText("moodboard.viewer.noCommentTitle"),
      ).toBeInTheDocument();
    });

    it("adds a comment and counts it", async () => {
      (addComment as jest.Mock).mockResolvedValue({
        ...COMMENT,
        id: "11",
        authorId: "1",
        author: { id: "1", userName: "me", avatar: null },
        text: "Thanks!",
      });
      renderMoodboard("/moodboard?inspiration=1");
      await within(await screen.findByTestId("inspiration-viewer")).findByText(
        "Great look!",
      );
      const count = () =>
        screen.getByTestId("inspiration-viewer-comment-count");
      expect(count()).toHaveTextContent("1");
      const input = within(viewer()).getByRole("textbox", {
        name: "moodboard.viewer.addComment",
      });
      fireEvent.change(input, { target: { value: "  Thanks!  " } });
      fireEvent.keyDown(input, { key: "Enter" });
      expect(addComment).toHaveBeenCalledWith("1", "Thanks!");
      expect(await within(viewer()).findByText("Thanks!")).toBeInTheDocument();
      expect(count()).toHaveTextContent("2");
      expect(input).toHaveValue("");
      // The count of the card follows
      expect(
        within(cards()[0]).getByTestId("inspiration-comment-count"),
      ).toHaveTextContent("2");
    });

    it("goes to the next and previous inspiration", async () => {
      renderMoodboard("/moodboard?inspiration=1");
      await screen.findByTestId("inspiration-viewer");
      expect(
        within(viewer()).queryByRole("button", {
          name: "moodboard.viewer.previous",
        }),
      ).toBeNull();
      fireEvent.click(
        within(viewer()).getByRole("button", { name: "moodboard.viewer.next" }),
      );
      await waitFor(() => expect(fetchComments).toHaveBeenCalledWith("2"));
      fireEvent.keyDown(window, { key: "ArrowRight" });
      await waitFor(() => expect(fetchComments).toHaveBeenCalledWith("3"));
      expect(
        within(viewer()).queryByRole("button", {
          name: "moodboard.viewer.next",
        }),
      ).toBeNull();
      fireEvent.keyDown(window, { key: "ArrowLeft" });
      await waitFor(() =>
        expect(
          within(viewer()).getByText("moodboard.sentBy"),
        ).toBeInTheDocument(),
      );
      fireEvent.keyDown(window, { key: "Escape" });
      await waitFor(() =>
        expect(screen.queryByTestId("inspiration-viewer")).toBeNull(),
      );
    });

    it("makes the inspiration private from its menu", async () => {
      (updateInspiration as jest.Mock).mockResolvedValue({
        ...INSPIRATIONS[0],
        private: true,
      });
      renderMoodboard("/moodboard?inspiration=1");
      await screen.findByTestId("inspiration-viewer");
      const menu = await openMenu();
      fireEvent.click(within(menu).getByText("moodboard.makePrivate"));
      expect(updateInspiration).toHaveBeenCalledWith("1", { private: true });
      expect(
        await within(viewer()).findByText("moodboard.private"),
      ).toBeInTheDocument();
    });

    it("deletes the inspiration from its menu and shows the next one", async () => {
      (deleteInspiration as jest.Mock).mockResolvedValue({ success: true });
      renderMoodboard("/moodboard?inspiration=1");
      await screen.findByTestId("inspiration-viewer");
      const menu = await openMenu();
      fireEvent.click(within(menu).getByText("moodboard.delete"));
      const dialog = await screen.findByRole("dialog", {
        name: "moodboard.deleteConfirm",
      });
      fireEvent.click(
        within(dialog).getByRole("button", { name: "moodboard.delete" }),
      );
      await waitFor(() => expect(deleteInspiration).toHaveBeenCalledWith("1"));
      await waitFor(() => expect(cards()).toHaveLength(2));
      expect(
        within(viewer()).getByText("moodboard.sentBy"),
      ).toBeInTheDocument();
    });

    it("edits the picture from the menu", async () => {
      (updateInspiration as jest.Mock).mockResolvedValue({
        ...INSPIRATIONS[0],
        mediaId: "1/rotated",
        originalMediaId: "1/a",
      });
      renderMoodboard("/moodboard?inspiration=1");
      await screen.findByTestId("inspiration-viewer");
      expect(screen.queryByTestId("inspiration-edit-bar")).toBeNull();
      const menu = await openMenu();
      fireEvent.click(within(menu).getByText("moodboard.viewer.editPicture"));
      fireEvent.click(
        within(screen.getByTestId("inspiration-edit-bar")).getByText("rotate"),
      );
      expect(updateInspiration).toHaveBeenCalledWith("1", {
        mediaId: "1/rotated",
      });
      await waitFor(() =>
        expect(
          within(viewer()).getByAltText(
            "Linen shirt tucked in, rolled sleeves.",
          ),
        ).toHaveAttribute("src", "https://s3/1/rotated"),
      );
      // The card of the moodboard shows it too
      expect(
        within(cards()[0]).getByAltText(
          "Linen shirt tucked in, rolled sleeves.",
        ),
      ).toHaveAttribute("src", "https://s3/1/rotated");
      fireEvent.click(
        within(viewer()).getByRole("button", { name: /moodboard.viewer.done/ }),
      );
      expect(screen.queryByTestId("inspiration-edit-bar")).toBeNull();
    });

    it("changes the linked items and looks from the menu", async () => {
      (updateInspiration as jest.Mock).mockResolvedValue({
        ...INSPIRATIONS[0],
        items: [4, 5],
        looks: [],
        linkedItems: [
          { id: "4", title: "Linen shirt", mediaId: "1/shirt" },
          { id: "5", title: "Chinos", mediaId: "1/chinos" },
        ],
        linkedLooks: [],
      });
      renderMoodboard("/moodboard?inspiration=1");
      await screen.findByTestId("inspiration-viewer");
      const menu = await openMenu();
      fireEvent.click(within(menu).getByText("inspirationLinks.edit"));
      fireEvent.click(await screen.findByTestId("linked-picker-item-5"));
      fireEvent.click(screen.getByText(/inspirationLinks.looks/));
      fireEvent.click(screen.getByTestId("linked-picker-look-8"));
      fireEvent.click(screen.getByTestId("linked-picker-confirm"));
      expect(updateInspiration).toHaveBeenCalledWith("1", {
        items: [4, 5],
        looks: [],
      });
      expect(
        await within(viewer()).findByRole("link", { name: "Chinos" }),
      ).toHaveAttribute("href", "/item/5");
      // The card only counts them
      expect(
        within(cards()[0]).getByTestId("inspiration-item-count"),
      ).toHaveTextContent("2");
      expect(
        within(cards()[0]).queryByTestId("inspiration-look-count"),
      ).toBeNull();
    });

    it("shows the comment count on the cards", async () => {
      renderMoodboard();
      await screen.findAllByTestId("inspiration-card");
      expect(
        within(cards()[1]).getByTestId("inspiration-comment-count"),
      ).toHaveTextContent("2");
      expect(
        within(cards()[0]).queryByTestId("inspiration-comment-count"),
      ).toBeNull();
    });

    it("counts the linked items and looks, hidden when there are none", async () => {
      renderMoodboard();
      await screen.findAllByTestId("inspiration-card");
      expect(
        within(cards()[0]).getByTestId("inspiration-item-count"),
      ).toHaveTextContent("1");
      expect(
        within(cards()[0]).getByTestId("inspiration-look-count"),
      ).toHaveTextContent("1");
      expect(
        within(cards()[1]).queryByTestId("inspiration-item-count"),
      ).toBeNull();
      expect(
        within(cards()[1]).queryByTestId("inspiration-look-count"),
      ).toBeNull();
      // No thumbnails on the cards, only the counts
      expect(
        within(cards()[0]).queryByTestId("inspiration-linked-elements"),
      ).toBeNull();
      // No repost on one's own moodboard
      expect(screen.queryByTestId("inspiration-repost")).toBeNull();
    });
  });
});
