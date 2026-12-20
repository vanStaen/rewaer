import React from "react";
import {
  render,
  screen,
  fireEvent,
  waitFor,
  within,
} from "@testing-library/react";
import "@testing-library/jest-dom";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { Profile } from "./Profile";
import {
  addInspiration,
  fetchMoodboard,
  fetchComments,
  fetchUserMoodboard,
  repostInspiration,
} from "../Moodboard/moodboardApi";
import { postFriendRequest } from "./ProfileActions/postFriendRequest";
import {
  acceptSuggestion,
  declineSuggestion,
  fetchPendingSuggestions,
  fetchSentSuggestions,
} from "../Looks/lookSuggestionApi";
import {
  deleteBlock,
  postBlock,
  postReport,
} from "../../helpers/moderationApi";
import { profileStore as profileStoreModule } from "../../stores/profileStore/profileStore";
import { userStore as userStoreModule } from "../../stores/userStore/userStore.js";

// Columns the gallery grid shows: null when not measured, as in jsdom
let mockColumns: number | null = null;
jest.mock("./ProfileGallery/useColumnCount", () => ({
  useColumnCount: () => [() => undefined, mockColumns],
}));
jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));
jest.mock("../../hooks/useMediaUrl", () => ({
  useMediaUrl: () => [null, false, false],
}));
jest.mock("../../components/MenuBar/MenuBar", () => ({
  MenuBar: () => null,
}));
jest.mock("../../components/LikeDislikeButton/LikeDislikeButton", () => ({
  LikeDislikeButton: ({ id, type }: { id: number; type: string }) => (
    <div data-testid="likeDislike">{`${type}-${id}`}</div>
  ),
}));
jest.mock("../UserWardrobe/userWardrobeApi", () => ({
  fetchWardrobeLinks: jest.fn(() =>
    Promise.resolve([{ id: 20, title: "Red shoes", mediaId: "item.jpg" }]),
  ),
}));
jest.mock("../Moodboard/moodboardApi", () => ({
  fetchMoodboard: jest.fn(() => Promise.resolve([])),
  addInspiration: jest.fn(() => Promise.resolve({ id: "9" })),
  fetchUserMoodboard: jest.fn(() => Promise.resolve([])),
  repostInspiration: jest.fn(() => Promise.resolve({ id: "11" })),
  fetchSavedLookIds: jest.fn(() => Promise.resolve([])),
  saveLookToMoodboard: jest.fn(() => Promise.resolve({ id: "12" })),
  fetchComments: jest.fn(() => Promise.resolve([])),
  addComment: jest.fn(),
  deleteComment: jest.fn(),
}));
jest.mock("../Looks/lookSuggestionApi", () => ({
  fetchPendingSuggestions: jest.fn(() => Promise.resolve([])),
  fetchSentSuggestions: jest.fn(() => Promise.resolve([])),
  acceptSuggestion: jest.fn(() => Promise.resolve({ id: "42" })),
  declineSuggestion: jest.fn(() => Promise.resolve({ success: true })),
}));
jest.mock("../Looks/looksStore", () => ({
  looksStore: { setIsOutOfDate: jest.fn() },
}));
jest.mock("../../helpers/picture/postPicture", () => ({
  postPicture: jest.fn(() => Promise.resolve({ path: "1/uuid" })),
}));
jest.mock("../../helpers/picture/deletePicture", () => ({
  deletePicture: jest.fn(),
}));
jest.mock("./ProfileActions/postFriendRequest", () => ({
  postFriendRequest: jest.fn(() => Promise.resolve()),
}));
jest.mock("../../helpers/moderationApi", () => ({
  postBlock: jest.fn(() => Promise.resolve()),
  deleteBlock: jest.fn(() => Promise.resolve()),
  postReport: jest.fn(() => Promise.resolve()),
}));
jest.mock("../../stores/authStore/authStore.js", () => ({
  authStore: { hasAccess: true, isCheckingAccess: false },
}));
jest.mock("../../stores/userStore/userStore.js", () => ({
  userStore: {
    id: 1,
    userName: "me",
    avatar: null,
    friends: [],
    friendsPending: [],
    followed: [],
    blockedUsers: [],
    fetchUserData: jest.fn(() => Promise.resolve()),
    fetchBlockedUsers: jest.fn(() => Promise.resolve()),
  },
}));
jest.mock("../../stores/profileStore/profileStore", () => ({
  profileStore: {
    isLoading: false,
    error: null,
    id: 2,
    userName: "jdoe",
    avatar: null,
    firstName: "John",
    lastName: "Doe",
    friends: [{ id: 3, userName: "friend", avatar: null }],
    followers: [],
    followed: [],
    lastActive: null,
    profilSettings: { showLastName: true },
    looks: [{ id: 10, title: "Summer look", mediaId: "look.jpg", likes: [1] }],
    items: [{ id: 20, title: "Red shoes", mediaId: "item.jpg", likes: [] }],
    looksCount: 1,
    itemsCount: 1,
    elementsLoading: { looks: false, items: false },
    elementsError: { looks: null, items: null },
    fetchProfileData: jest.fn(() => Promise.resolve()),
    loadElements: jest.fn(() => Promise.resolve()),
  },
}));

// The stores are mocked above: their fields can be changed per test
const profileStore = profileStoreModule as any;
const userStore = userStoreModule as any;

const renderProfile = (path = "/user/jdoe") =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/profile" element={<Profile />} />
        <Route path="/user/:username" element={<Profile />} />
        <Route
          path="/looks/:userName"
          element={<div data-testid="full-page">looks page</div>}
        />
        <Route
          path="/items/:userName"
          element={<div data-testid="full-page">items page</div>}
        />
        <Route
          path="/moodboard/:userName"
          element={<div data-testid="full-page">moodboard page</div>}
        />
        <Route path="/user/:username/style" element={<div>style page</div>} />
      </Routes>
    </MemoryRouter>,
  );

describe("Profile page", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockColumns = null;
    profileStore.id = 2;
    userStore.blockedUsers = [];
    userStore.friends = [];
    userStore.profilSettings = {};
    profileStore.profilSettings = { showLastName: true };
    profileStore.looks = [
      { id: 10, title: "Summer look", mediaId: "look.jpg", likes: [1] },
    ];
    profileStore.looksCount = 1;
    profileStore.itemsCount = 1;
    profileStore.isLoading = false;
    profileStore.elementsError = { looks: null, items: null };
  });

  it("shows a skeleton with the user name while the profile loads", () => {
    profileStore.isLoading = true;
    renderProfile();
    expect(screen.getByTestId("profile-skeleton")).toBeInTheDocument();
    expect(screen.getByText("@jdoe")).toBeInTheDocument();
    expect(screen.queryByText("Summer look")).not.toBeInTheDocument();
  });

  it("tells the user how other users see their own profile", () => {
    profileStore.id = 1;
    renderProfile("/profile");
    expect(screen.getByText("profile.publicOnlyHint")).toBeInTheDocument();
    expect(
      screen.queryByText(/profile.privateToFriendsHint/),
    ).not.toBeInTheDocument();
  });

  it("tells the user their friends see their private looks and items", () => {
    profileStore.id = 1;
    userStore.profilSettings = { showPrivateToFriends: true };
    renderProfile("/profile");
    expect(
      screen.getByText(/profile.privateToFriendsHint/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "profile.changeInSettings" }),
    ).toHaveAttribute("href", "/editsettings#showPrivateToFriends");
  });

  it("does not show the hint on the profile of another user", () => {
    renderProfile();
    expect(
      screen.queryByText(/profile.publicOnlyHint/),
    ).not.toBeInTheDocument();
  });

  it("fetches the profile of the user in the url", () => {
    renderProfile();
    expect(profileStore.fetchProfileData).toHaveBeenCalledWith("jdoe");
  });

  it("shows the name, looks and friends", () => {
    renderProfile();
    expect(
      screen.getByRole("heading", { level: 1, name: "John Doe" }),
    ).toBeInTheDocument();
    expect(screen.getByText("@jdoe")).toBeInTheDocument();
    expect(screen.getByText("Summer look")).toBeInTheDocument();
    expect(screen.queryByText("Red shoes")).not.toBeInTheDocument();
  });

  it("shows the network counts and reveals the users on hover", async () => {
    renderProfile();
    const friends = screen.getByRole("button", { name: "1 profile.friends" });
    expect(
      screen.getByRole("button", { name: "0 profile.followers" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("friend")).not.toBeInTheDocument();
    fireEvent.mouseEnter(friends);
    expect(await screen.findByRole("link", { name: /friend/ })).toHaveAttribute(
      "href",
      "/user/friend",
    );
  });

  it("reveals the users on click too", async () => {
    renderProfile();
    fireEvent.click(
      screen.getByRole("button", { name: "0 profile.followers" }),
    );
    expect(await screen.findByText("profile.noFollowers")).toBeInTheDocument();
  });

  it("lets visitors create a look for another user", async () => {
    renderProfile();
    expect(screen.getByText("profile.styleThem")).toBeInTheDocument();
    await waitFor(() =>
      expect(fetchSentSuggestions).toHaveBeenCalledWith("jdoe"),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "profile.createLookFor" }),
    );
    expect(await screen.findByText("style page")).toBeInTheDocument();
  });

  it("shows the card of the new profile only, after visiting another one", () => {
    // A new element each time, so that the profile renders again
    const tree = () => (
      <MemoryRouter initialEntries={["/user/jdoe"]}>
        <Routes>
          <Route path="/user/:username" element={<Profile />} />
        </Routes>
      </MemoryRouter>
    );
    const { rerender } = render(tree());
    expect(screen.getByText("profile.styleThem")).toBeInTheDocument();
    profileStore.id = 4;
    rerender(tree());
    expect(screen.getAllByText("profile.styleThem")).toHaveLength(1);
    expect(screen.getAllByText("profile.inspireThem")).toHaveLength(1);
  });

  it("shows no empty placeholder before the visitor created a look", async () => {
    const { container } = renderProfile();
    await waitFor(() => expect(fetchSentSuggestions).toHaveBeenCalled());
    expect(container.querySelector(".profileStylist__preview")).toBeNull();
    expect(screen.queryByTestId("sent-suggestion")).not.toBeInTheDocument();
  });

  it.each([
    [4, 4, null],
    [5, 3, "+2"],
  ])(
    "previews a look of %i items on one line: %i pictures, the rest counted",
    async (count, pictures, counter) => {
      (fetchSentSuggestions as jest.Mock).mockResolvedValueOnce([
        {
          id: "5",
          title: "Stroll in Berlin",
          status: "pending",
          lookId: null,
          createdAt: 0,
          stylist: null,
          items: Array.from({ length: count }, (_, i) => ({
            id: String(i + 1),
            title: `Item ${i + 1}`,
            mediaId: `${i + 1}.jpg`,
          })),
        },
      ]);
      renderProfile();
      const preview = await screen.findByTestId("suggestion-preview");
      expect(preview.children).toHaveLength(4);
      expect(within(preview).queryAllByTestId("suggestion-item")).toHaveLength(
        pictures,
      );
      if (counter) {
        expect(within(preview).getByText(counter)).toBeInTheDocument();
      }
    },
  );

  it("shows all the items of a look on a click on the counter, and folds them back", async () => {
    (fetchSentSuggestions as jest.Mock).mockResolvedValueOnce([
      {
        id: "5",
        title: "Stroll in Berlin",
        status: "pending",
        lookId: null,
        createdAt: 0,
        stylist: null,
        items: Array.from({ length: 5 }, (_, i) => ({
          id: String(i + 1),
          title: `Item ${i + 1}`,
          mediaId: `${i + 1}.jpg`,
        })),
      },
    ]);
    renderProfile();
    const preview = await screen.findByTestId("suggestion-preview");
    const pictures = () => within(preview).queryAllByTestId("suggestion-item");

    fireEvent.click(within(preview).getByText("+2"));
    expect(pictures()).toHaveLength(5);
    expect(
      within(preview).getByRole("button", { name: "profile.showFewerItems" }),
    ).toHaveAttribute("aria-expanded", "true");

    fireEvent.click(within(preview).getByText("profile.less"));
    expect(pictures()).toHaveLength(3);
    expect(within(preview).getByText("+2")).toBeInTheDocument();
  });

  it("shows a picture bigger on hover", async () => {
    (fetchSentSuggestions as jest.Mock).mockResolvedValueOnce([
      {
        id: "5",
        title: "Stroll in Berlin",
        status: "pending",
        lookId: null,
        createdAt: 0,
        stylist: null,
        items: [{ id: "1", title: "Pleated skirt", mediaId: "1.jpg" }],
      },
    ]);
    renderProfile();
    fireEvent.mouseEnter(await screen.findByTestId("suggestion-item"));
    const zoom = await screen.findByTestId("item-zoom");
    expect(zoom).toHaveTextContent("Pleated skirt");
  });

  it("shows the visitor the looks they created for the user, and their status", async () => {
    (fetchSentSuggestions as jest.Mock).mockResolvedValueOnce([
      {
        id: "5",
        title: "Sunday",
        status: "pending",
        lookId: null,
        createdAt: 0,
        stylist: null,
        items: [{ id: "20", title: "Red shoes", mediaId: "item.jpg" }],
      },
    ]);
    renderProfile();
    expect(await screen.findByTestId("sent-suggestion")).toHaveTextContent(
      "Sunday",
    );
    expect(
      screen.getByText("profile.suggestionStatus.pending"),
    ).toBeInTheDocument();
  });

  it("collapses and expands the side panel, and remembers the choice", () => {
    window.localStorage.removeItem("profileAsideCollapsed");
    const { container, unmount } = renderProfile();
    const layout = container.querySelector(".profile__layout");
    const toggle = screen.getByRole("button", {
      name: "profile.collapseSidePanel",
    });
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(layout).not.toHaveClass("profile__layout--asideCollapsed");

    fireEvent.click(toggle);
    expect(layout).toHaveClass("profile__layout--asideCollapsed");
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveAccessibleName("profile.expandSidePanel");
    expect(window.localStorage.getItem("profileAsideCollapsed")).toBe("true");

    // Still collapsed on the next visit
    unmount();
    const { container: next } = renderProfile();
    expect(next.querySelector(".profile__layout")).toHaveClass(
      "profile__layout--asideCollapsed",
    );
    fireEvent.click(
      screen.getByRole("button", { name: "profile.expandSidePanel" }),
    );
    expect(next.querySelector(".profile__layout")).not.toHaveClass(
      "profile__layout--asideCollapsed",
    );
    expect(window.localStorage.getItem("profileAsideCollapsed")).toBe("false");
  });

  it("sends an inspiration to the visited user", async () => {
    URL.createObjectURL = jest.fn(() => "blob:preview");
    URL.revokeObjectURL = jest.fn();
    renderProfile();
    expect(screen.getByText("profile.inspireThem")).toBeInTheDocument();
    const send = screen.getByRole("button", {
      name: "profile.sendInspiration",
    });
    // A picture is mandatory
    expect(send).toBeDisabled();
    fireEvent.change(screen.getByTestId("profile-inspiration-file-input"), {
      target: { files: [new File(["x"], "a.png", { type: "image/png" })] },
    });
    await waitFor(() => expect(send).toBeEnabled());
    fireEvent.change(
      screen.getByRole("textbox", {
        name: "profile.inspirationLinkPlaceholder",
      }),
      { target: { value: "example.com" } },
    );
    // Link one of their items: all of them are loaded when the picker opens
    fireEvent.click(screen.getByTestId("linked-elements-add"));
    expect(profileStore.loadElements).toHaveBeenCalledWith("items", 1);
    // Only their items, no looks
    expect(screen.queryByText("inspirationLinks.looks")).toBeNull();
    fireEvent.click(await screen.findByTestId("linked-picker-item-20"));
    fireEvent.click(screen.getByTestId("linked-picker-confirm"));
    fireEvent.click(send);
    await waitFor(() =>
      expect(addInspiration).toHaveBeenCalledWith({
        userId: 2,
        mediaId: "1/uuid",
        link: "example.com",
        text: null,
        items: [20],
      }),
    );
  });

  it("lets the user accept or decline the looks created for them", async () => {
    profileStore.id = 1;
    const suggestion = (id: string, title: string) => ({
      id,
      title,
      status: "pending",
      lookId: null,
      createdAt: 0,
      stylist: { id: "3", userName: "friend", avatar: null },
      items: [{ id: "20", title: "Red shoes", mediaId: "item.jpg" }],
    });
    (fetchPendingSuggestions as jest.Mock).mockResolvedValueOnce([
      { ...suggestion("5", "Sunday"), season: "S1", note: "With sneakers" },
      suggestion("6", "Monday"),
    ]);
    renderProfile("/user/me");
    expect(await screen.findAllByTestId("pending-suggestion")).toHaveLength(2);
    // The note of the stylist, and the season of the look
    expect(screen.getByText("With sneakers")).toBeInTheDocument();
    expect(screen.getByText("Summer")).toBeInTheDocument();

    const [sunday] = screen.getAllByTestId("pending-suggestion");
    // Accepting asks whether the look is public or private
    fireEvent.click(
      within(sunday).getByRole("button", { name: "profile.acceptLook" }),
    );
    expect(acceptSuggestion).not.toHaveBeenCalled();
    const visibility = await screen.findByTestId("accept-visibility");
    fireEvent.click(
      within(visibility).getByRole("button", { name: /profile.privateLook/ }),
    );
    await waitFor(() =>
      expect(acceptSuggestion).toHaveBeenCalledWith("5", true),
    );
    await waitFor(() =>
      expect(screen.getAllByTestId("pending-suggestion")).toHaveLength(1),
    );

    const [monday] = screen.getAllByTestId("pending-suggestion");
    fireEvent.click(
      within(monday).getByRole("button", { name: "profile.declineLook" }),
    );
    await waitFor(() => expect(declineSuggestion).toHaveBeenCalledWith("6"));
    expect(
      await screen.findByText("profile.noSuggestedLooks"),
    ).toBeInTheDocument();
  });

  it("shows what visitors suggested on one's own profile", async () => {
    profileStore.id = 1;
    renderProfile("/user/me");
    expect(screen.getByText("profile.styledForYou")).toBeInTheDocument();
    expect(
      await screen.findByText("profile.noSuggestedLooks"),
    ).toBeInTheDocument();
    expect(screen.getByText("profile.inspiredForYou")).toBeInTheDocument();
    expect(
      await screen.findByText("profile.noInspirations"),
    ).toBeInTheDocument();
    expect(fetchMoodboard).toHaveBeenCalled();
    expect(screen.queryByText("profile.styleThem")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "profile.sendInspiration" }),
    ).not.toBeInTheDocument();
  });

  it("only lets friends send inspirations and create looks when the user chose so", () => {
    profileStore.profilSettings = {
      inspirationsFromFriendsOnly: true,
      looksFromFriendsOnly: true,
    };
    renderProfile();
    expect(
      screen.getByText("profile.inspirationsFriendsOnly"),
    ).toBeInTheDocument();
    expect(screen.getByText("profile.looksFriendsOnly")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "profile.sendInspiration" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "profile.createLookFor" }),
    ).not.toBeInTheDocument();
  });

  it("lets friends send inspirations and create looks when the user chose friends only", () => {
    profileStore.profilSettings = {
      inspirationsFromFriendsOnly: true,
      looksFromFriendsOnly: true,
    };
    userStore.friends = [{ id: 2, userName: "jdoe", avatar: null }];
    renderProfile();
    expect(
      screen.queryByText("profile.inspirationsFriendsOnly"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText("profile.looksFriendsOnly"),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "profile.sendInspiration" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "profile.createLookFor" }),
    ).toBeInTheDocument();
  });

  it("keeps each setting separate", () => {
    profileStore.profilSettings = { looksFromFriendsOnly: true };
    renderProfile();
    expect(screen.getByText("profile.looksFriendsOnly")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "profile.sendInspiration" }),
    ).toBeInTheDocument();
  });

  it("shows the latest inspirations visitors sent on one's own profile", async () => {
    (fetchMoodboard as jest.Mock).mockResolvedValueOnce([
      {
        id: "1",
        source: "mine",
        private: false,
        mediaId: "1/a",
        uploaderId: "1",
        uploader: { id: "1", userName: "me" },
      },
      {
        id: "2",
        source: "visitors",
        private: true,
        mediaId: "3/b",
        uploaderId: "3",
        uploader: { id: "3", userName: "vic" },
      },
    ]);
    profileStore.id = 1;
    renderProfile("/user/me");
    expect(await screen.findAllByTestId("received-inspiration")).toHaveLength(
      1,
    );
    // Empty frames fill the four thumbnails
    expect(
      screen.getAllByTestId("received-inspiration-placeholder"),
    ).toHaveLength(3);
    expect(screen.getByText("profile.seeMoodboard")).toHaveAttribute(
      "href",
      "/moodboard",
    );
  });

  it.each(["looks", "items", "moodboard"])(
    "opens the %s of the user on their full page",
    async (tab) => {
      renderProfile();
      fireEvent.click(screen.getByTestId(`profile-tab-${tab}`));
      fireEvent.click(screen.getByTestId("profile-full-page"));
      expect(await screen.findByTestId("full-page")).toHaveTextContent(
        `${tab} page`,
      );
    },
  );

  it("switches to the items tab", () => {
    renderProfile();
    fireEvent.click(screen.getByRole("tab", { name: /profile.items/ }));
    expect(screen.getByText("Red shoes")).toBeInTheDocument();
    expect(screen.queryByText("Summer look")).not.toBeInTheDocument();
  });

  it("marks the private looks a friend is shown as private", () => {
    profileStore.looks = [
      { id: 10, title: "Summer look", mediaId: "look.jpg", likes: [1] },
      {
        id: 11,
        title: "Secret look",
        mediaId: "secret.jpg",
        likes: [],
        private: true,
      },
    ];
    profileStore.looksCount = 2;
    renderProfile();
    const badges = screen.getAllByTestId("profileCard-private");
    expect(badges).toHaveLength(1);
    expect(badges[0]).toHaveTextContent("main.private");
    const [publicCard, privateCard] = screen.getAllByTestId("profileCard");
    expect(within(publicCard).getByText("Summer look")).toBeInTheDocument();
    expect(
      within(publicCard).queryByTestId("profileCard-private"),
    ).not.toBeInTheDocument();
    expect(
      within(privateCard).getByTestId("profileCard-private"),
    ).toBeInTheDocument();
  });

  it("shows the public moodboard of the user in its own tab", async () => {
    (fetchUserMoodboard as jest.Mock).mockResolvedValue([
      {
        id: "5",
        private: false,
        source: "mine",
        uploaderId: "2",
        uploader: { id: "2", userName: "jdoe" },
        mediaId: "2/a",
        text: "Linen and denim",
        linkedItems: [{ id: "20", title: "Red shoes" }],
        linkedLooks: [],
        createdAt: Date.UTC(2026, 5, 1),
      },
    ]);
    renderProfile();
    expect(fetchUserMoodboard).toHaveBeenCalledWith("jdoe");
    const tab = screen.getByRole("tab", { name: /profile.moodboard/ });
    await waitFor(() => expect(tab).toHaveTextContent("1"));
    fireEvent.click(tab);
    expect(screen.getByText("Linen and denim")).toBeInTheDocument();
    expect(screen.queryByText("Summer look")).not.toBeInTheDocument();
    expect(screen.getByTestId("inspiration-item-count")).toHaveTextContent("1");
    fireEvent.click(screen.getByTestId("inspiration-repost"));
    expect(repostInspiration).toHaveBeenCalledWith("5");
    await waitFor(() =>
      expect(screen.getByTestId("inspiration-repost")).toBeDisabled(),
    );
    // A click on the picture opens the viewer, with the comments
    fireEvent.click(
      screen.getByRole("button", { name: "moodboard.viewer.open" }),
    );
    expect(await screen.findByTestId("inspiration-viewer")).toBeInTheDocument();
    expect(fetchComments).toHaveBeenCalledWith("5");
  });

  it("shows an empty moodboard tab", async () => {
    (fetchUserMoodboard as jest.Mock).mockResolvedValue([]);
    renderProfile();
    fireEvent.click(screen.getByRole("tab", { name: /profile.moodboard/ }));
    expect(
      await screen.findByText("profile.noPublicInspirations"),
    ).toBeInTheDocument();
    expect(screen.getAllByTestId("gallery-placeholder")).toHaveLength(3);
  });

  it("fills a short gallery with placeholders up to one row", () => {
    renderProfile();
    expect(screen.getAllByTestId("profileCard")).toHaveLength(1);
    const placeholders = screen.getAllByTestId("gallery-placeholder");
    expect(placeholders).toHaveLength(3);
    placeholders.forEach((placeholder) =>
      expect(placeholder).toHaveAttribute("aria-hidden", "true"),
    );
  });

  it("shows placeholders under the message when there are no looks", () => {
    profileStore.looks = [];
    profileStore.looksCount = 0;
    renderProfile();
    expect(screen.getByText("profile.noPublicLooks")).toBeInTheDocument();
    expect(screen.queryByTestId("profileCard")).not.toBeInTheDocument();
    expect(screen.getAllByTestId("gallery-placeholder")).toHaveLength(4);
  });

  it("fills only the columns a narrow screen shows", () => {
    mockColumns = 2;
    renderProfile();
    expect(screen.getAllByTestId("gallery-placeholder")).toHaveLength(1);
  });

  it("shows no placeholders when the inspirations fill the columns shown", async () => {
    mockColumns = 2;
    (fetchUserMoodboard as jest.Mock).mockResolvedValue(
      ["5", "6"].map((id) => ({
        id,
        private: false,
        source: "mine",
        uploaderId: "2",
        uploader: { id: "2", userName: "jdoe" },
        mediaId: `2/${id}`,
        text: `Inspiration ${id}`,
        linkedItems: [],
        linkedLooks: [],
        createdAt: Date.UTC(2026, 5, 1),
      })),
    );
    renderProfile();
    const tab = screen.getByRole("tab", { name: /profile.moodboard/ });
    await waitFor(() => expect(tab).toHaveTextContent("2"));
    fireEvent.click(tab);
    expect(screen.getByText("Inspiration 5")).toBeInTheDocument();
    expect(screen.queryByTestId("gallery-placeholder")).not.toBeInTheDocument();
  });

  it("shows no placeholders when the gallery fills a row", () => {
    profileStore.looks = Array.from({ length: 4 }, (_, index) => ({
      id: 100 + index,
      title: `Look ${index + 1}`,
      mediaId: null,
      likes: [],
    }));
    profileStore.looksCount = 4;
    renderProfile();
    expect(screen.queryByTestId("gallery-placeholder")).not.toBeInTheDocument();
  });

  it("does not link looks of other users", () => {
    renderProfile();
    expect(
      screen.queryByRole("link", { name: "Summer look" }),
    ).not.toBeInTheDocument();
  });

  it("opens the looks and items of other users in a viewer", () => {
    renderProfile();
    fireEvent.click(screen.getByRole("button", { name: "Summer look" }));
    const viewer = screen.getByTestId("element-viewer");
    expect(viewer).toHaveTextContent("Summer look");
    expect(viewer).toHaveTextContent("jdoe");
    expect(
      within(viewer).getByTestId("element-viewer-likes"),
    ).toBeInTheDocument();
    // No comments and no repost, unlike the moodboard
    expect(
      screen.queryByPlaceholderText("moodboard.viewer.addComment"),
    ).toBeNull();
    fireEvent.click(screen.getByLabelText("moodboard.viewer.close"));
    expect(screen.queryByTestId("element-viewer")).toBeNull();
  });

  it("opens an item of a look from the viewer, in the items tab", async () => {
    renderProfile("/user/jdoe?look=10");
    const viewer = screen.getByTestId("element-viewer");
    fireEvent.click(
      await within(viewer).findByRole("link", { name: "Red shoes" }),
    );
    expect(screen.getByTestId("profile-tab-items")).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByTestId("element-viewer")).toHaveTextContent("Red shoes");
  });

  it("opens the item of a link in the items tab", () => {
    renderProfile("/user/jdoe?item=20");
    expect(screen.getByTestId("profile-tab-items")).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByTestId("element-viewer")).toHaveTextContent("Red shoes");
  });

  it("sends a friend request and refreshes the stores", async () => {
    renderProfile();
    fireEvent.click(screen.getByText("profile.sendFriendRequest"));
    await waitFor(() => expect(postFriendRequest).toHaveBeenCalledWith(2));
    await waitFor(() =>
      expect(userStore.fetchUserData).toHaveBeenCalledWith(false),
    );
    expect(profileStore.fetchProfileData).toHaveBeenCalledWith("jdoe", false);
  });

  it("links own looks and shows the settings link on your own profile", () => {
    profileStore.id = 1;
    renderProfile("/profile");
    expect(profileStore.fetchProfileData).toHaveBeenCalledWith("me");
    expect(screen.getByRole("link", { name: "Summer look" })).toHaveAttribute(
      "href",
      "/look/10",
    );
    expect(screen.getByText("profile.editSettings")).toBeInTheDocument();
    expect(screen.queryByText("profile.styleThem")).not.toBeInTheDocument();
    expect(
      screen.queryByText("profile.sendFriendRequest"),
    ).not.toBeInTheDocument();
  });

  it("hides the content of a private profile to non friends", () => {
    profileStore.profilSettings = { hideProfilToStrangers: true };
    renderProfile();
    expect(screen.getByText("profile.privateProfile")).toBeInTheDocument();
    expect(screen.queryByText("Summer look")).not.toBeInTheDocument();
    expect(screen.queryByText("profile.friends")).not.toBeInTheDocument();
  });

  it("lets visitors like and dislike looks and items", () => {
    renderProfile();
    expect(screen.getByTestId("likeDislike")).toHaveTextContent("look-10");
    fireEvent.click(screen.getByRole("tab", { name: /profile.items/ }));
    expect(screen.getByTestId("likeDislike")).toHaveTextContent("item-20");
  });

  it("paginates looks, 12 per page", () => {
    profileStore.looks = Array.from({ length: 30 }, (_, index) => ({
      id: 100 + index,
      title: `Look ${index + 1}`,
      mediaId: null,
      likes: [],
    }));
    renderProfile();
    expect(screen.getAllByTestId("profileCard")).toHaveLength(12);
    expect(screen.getByText("Look 1")).toBeInTheDocument();

    // Same control above and under the gallery
    expect(document.querySelectorAll(".ant-pagination")).toHaveLength(2);
    fireEvent.click(screen.getAllByTitle("3")[0]);
    expect(screen.getAllByTestId("profileCard")).toHaveLength(6);
    expect(screen.getByText("Look 25")).toBeInTheDocument();
    expect(screen.queryByText("Look 1")).not.toBeInTheDocument();

    // The control under the gallery changes the page too, and both follow
    fireEvent.click(screen.getAllByTitle("2")[1]);
    expect(screen.getByText("Look 13")).toBeInTheDocument();
    document
      .querySelectorAll(".ant-pagination-item-active")
      .forEach((item) => expect(item).toHaveAttribute("title", "2"));

    // The items tab has its own page, and no pagination with a single page
    fireEvent.click(screen.getByRole("tab", { name: /profile.items/ }));
    expect(screen.getByText("Red shoes")).toBeInTheDocument();
    expect(document.querySelector(".ant-pagination")).toBeNull();
  });

  it("loads the looks of a page that is not loaded yet", () => {
    profileStore.looks = Array.from({ length: 12 }, (_, index) => ({
      id: 100 + index,
      title: `Look ${index + 1}`,
      mediaId: null,
      likes: [],
    }));
    profileStore.looksCount = 30;
    renderProfile();
    // The tab counts all the looks, not only the loaded ones
    expect(
      screen.getByRole("tab", { name: /profile.looks/ }),
    ).toHaveTextContent("30");
    expect(screen.getAllByTestId("profileCard")).toHaveLength(12);
    expect(profileStore.loadElements).not.toHaveBeenCalled();

    fireEvent.click(screen.getAllByTitle("3")[0]);
    expect(screen.getByTestId("profile-page-loading")).toBeInTheDocument();
    expect(profileStore.loadElements).toHaveBeenCalledWith("looks", 36);
  });

  it("offers to retry when loading a page failed", () => {
    profileStore.looks = [];
    profileStore.looksCount = 20;
    profileStore.elementsError = {
      looks: new Error("Server error"),
      items: null,
    };
    renderProfile();
    expect(profileStore.loadElements).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /errors.tryAgain/ }));
    expect(profileStore.loadElements).toHaveBeenCalledWith("looks", 12);
  });

  it("has no pagination when everything fits on one page", () => {
    renderProfile();
    expect(document.querySelector(".ant-pagination")).toBeNull();
  });

  it("blocks a user after confirmation", async () => {
    renderProfile();
    fireEvent.click(
      screen.getByRole("button", { name: "profile.moreActions" }),
    );
    fireEvent.click(await screen.findByText("profile.block"));
    expect(
      await screen.findByText("profile.blockConfirmDescription"),
    ).toBeInTheDocument();
    const confirm = screen
      .getAllByRole("button", { name: /profile.block/ })
      .find((button) => button.closest(".ant-modal"));
    fireEvent.click(confirm!);
    await waitFor(() => expect(postBlock).toHaveBeenCalledWith(2));
    await waitFor(() => expect(userStore.fetchBlockedUsers).toHaveBeenCalled());
  });

  it("hides the profile of a blocked user and lets you unblock them", async () => {
    userStore.blockedUsers = [{ id: 2, userName: "jdoe" }];
    renderProfile();
    expect(screen.getByText("profile.blockedProfile")).toBeInTheDocument();
    expect(screen.queryByText("Summer look")).not.toBeInTheDocument();
    expect(
      screen.queryByText("profile.sendFriendRequest"),
    ).not.toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "profile.moreActions" }),
    );
    fireEvent.click(await screen.findByText("profile.unblock"));
    await waitFor(() => expect(deleteBlock).toHaveBeenCalledWith(2));
  });

  it("reports a user with a reason and an explanation", async () => {
    renderProfile();
    fireEvent.click(
      screen.getByRole("button", { name: "profile.moreActions" }),
    );
    fireEvent.click(await screen.findByText("profile.report"));
    const send = await screen.findByRole("button", { name: "report.send" });
    expect(send).toBeDisabled();

    fireEvent.mouseDown(screen.getByRole("combobox"));
    fireEvent.click(await screen.findByText("report.reasons.harassment"));
    expect(
      screen.getByText("report.reasonsHint.harassment"),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText("report.detailsPlaceholder"), {
      target: { value: "Insults under every look" },
    });
    // Still needs the statement of good faith
    expect(send).toBeDisabled();
    fireEvent.click(screen.getByText("report.goodFaith"));
    expect(send).toBeEnabled();

    fireEvent.click(send);
    await waitFor(() =>
      expect(postReport).toHaveBeenCalledWith(
        2,
        "harassment",
        "Insults under every look",
        undefined,
      ),
    );
    expect(postBlock).not.toHaveBeenCalled();
  });
});
