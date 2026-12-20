import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { Admin } from "./Admin";
import { fetchAdminStats } from "./fetchAdminStats";
import { archiveUser } from "./archiveUser";
import { deleteUser } from "./deleteUser";
import { isDevMode } from "./helpers/isDevMode";
import { fetchDevUsers } from "./devUsers";
import { computeAdminStats } from "../../../server/lib/adminStats.js";

jest.mock("./fetchAdminStats");
jest.mock("./reports", () => ({
  fetchAdminReports: jest.fn(() =>
    Promise.resolve({
      reports: [],
      reportedUsers: [],
      reportedContent: [],
      openCount: 0,
    }),
  ),
  setReportStatus: jest.fn(),
}));
jest.mock("./archiveUser");
jest.mock("./deleteUser");
jest.mock("./helpers/isDevMode", () => ({ isDevMode: jest.fn(() => false) }));
jest.mock("./devUsers");
jest.mock("../../stores/authStore/authStore", () => ({
  authStore: { hasAccess: true, isCheckingAccess: false },
}));
jest.mock("../../stores/userStore/userStore", () => ({
  userStore: { id: 1, isLoading: false },
}));
jest.mock("../../stores/pageStore/pageStore", () => ({
  pageStore: { setMenuSelected: jest.fn() },
}));

const { userStore } = jest.requireMock("../../stores/userStore/userStore");
const mockFetch = fetchAdminStats as jest.MockedFunction<
  typeof fetchAdminStats
>;
const mockArchive = archiveUser as jest.MockedFunction<typeof archiveUser>;
const mockDelete = deleteUser as jest.MockedFunction<typeof deleteUser>;
const mockDevMode = isDevMode as jest.MockedFunction<typeof isDevMode>;
const mockDevUsers = fetchDevUsers as jest.MockedFunction<typeof fetchDevUsers>;

const NOW = new Date("2024-06-15T12:00:00Z");
const input = {
  users: [
    {
      id: 1,
      userName: "admin",
      firstName: "Ad",
      email: "admin@rewaer.com",
      language: "en",
      gender: 1,
      verifiedEmail: true,
      createdAt: new Date("2024-01-10T10:00:00Z"),
      lastActive: NOW,
    },
    {
      id: 2,
      userName: "newbie",
      firstName: "New",
      email: "new@rewaer.com",
      language: "de",
      gender: 2,
      verifiedEmail: false,
      createdAt: new Date("2024-06-01T10:00:00Z"),
      lastActive: new Date("2024-06-01T10:00:00Z"),
    },
  ],
  items: [
    {
      id: 1,
      userId: 1,
      category: "I1",
      colors: ["C1"],
      brand: "Acme",
      likes: [2],
      createdAt: new Date("2024-02-10T10:00:00Z"),
    },
  ],
  looks: [],
  conversations: [
    {
      userOneId: 1,
      userTwoId: 2,
      status: "accepted",
      createdAt: new Date("2024-06-10T10:00:00Z"),
    },
  ],
  messages: [
    {
      senderId: 1,
      recipientId: 2,
      read: true,
      createdAt: new Date("2024-06-10T10:00:00Z"),
    },
    {
      senderId: 2,
      recipientId: 1,
      read: false,
      createdAt: new Date("2024-06-11T10:00:00Z"),
    },
  ],
};
const stats = computeAdminStats(input, NOW);
// The same, once "newbie" (id 2) is archived
const statsArchived = computeAdminStats(
  {
    ...input,
    users: input.users.map((u) => (u.id === 2 ? { ...u, archived: true } : u)),
  },
  NOW,
);

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={["/admin"]}>
      <Routes>
        <Route path="/admin" element={<Admin />} />
        <Route path="/" element={<div>Home page</div>} />
      </Routes>
    </MemoryRouter>,
  );

describe("Admin page", () => {
  beforeEach(() => {
    mockFetch.mockReset();
    mockArchive.mockReset();
    mockDelete.mockReset();
    mockDevMode.mockReturnValue(false);
    mockDevUsers.mockResolvedValue({
      currentUserId: 1,
      users: [
        {
          id: 1,
          userName: "admin",
          firstName: "Ad",
          lastName: "Min",
          archived: false,
        },
      ],
    });
    userStore.id = 1;
    localStorage.clear();
  });

  it("redirects any other user to the home page, without fetching", () => {
    userStore.id = 2;
    renderPage();
    expect(screen.getByText("Home page")).toBeInTheDocument();
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("shows the KPIs and charts to the admin", async () => {
    mockFetch.mockResolvedValue(stats as never);
    renderPage();
    expect(
      await screen.findByRole("heading", { name: "Admin" }),
    ).toBeInTheDocument();
    expect(await screen.findByText("Total users")).toBeInTheDocument();
    const verification = screen.getByText("Email verification rate");
    expect(verification.parentElement).toHaveTextContent("50%");
    expect(screen.getByText("Activation funnel")).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "Signups per month" }),
    ).toBeInTheDocument();
  });

  it("shows the time range only on the tabs with monthly charts", async () => {
    mockFetch.mockResolvedValue(stats as never);
    renderPage();
    const range = () =>
      screen.queryByRole("radiogroup", {
        name: "Time range of the monthly charts",
      }) ?? screen.queryByText("All time");
    await screen.findByRole("tab", { name: "Users" });
    expect(range()).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Emails" }));
    expect(range()).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Users" }));
    expect(range()).toBeInTheDocument();
  });

  it("lists the users in the users tab", async () => {
    mockFetch.mockResolvedValue(stats as never);
    renderPage();
    fireEvent.click(await screen.findByRole("tab", { name: "Users" }));
    expect(await screen.findByText("newbie")).toBeInTheDocument();
    expect(screen.getByText("new@rewaer.com")).toBeInTheDocument();
    // The tag of the user, besides the "Unverified" filter
    expect(screen.getAllByText("Unverified")).toHaveLength(2);
  });

  it("shows every avatar, linked to the profile, in the users tab", async () => {
    mockFetch.mockResolvedValue(stats as never);
    renderPage();
    fireEvent.click(await screen.findByRole("tab", { name: "Users" }));
    expect(await screen.findByText("All avatars")).toBeInTheDocument();
    expect(screen.getByLabelText("Profile of admin")).toHaveAttribute(
      "href",
      "/user/admin",
    );
    expect(screen.getByLabelText("Profile of newbie")).toHaveAttribute(
      "href",
      "/user/newbie",
    );
  });

  it("hides the archived avatars until asked for", async () => {
    mockFetch.mockResolvedValue(statsArchived as never);
    renderPage();
    fireEvent.click(await screen.findByRole("tab", { name: "Users" }));
    expect(
      await screen.findByLabelText("Profile of admin"),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Profile of newbie")).toBeNull();

    // The users table comes first, then the avatars
    fireEvent.click(screen.getAllByRole("button", { name: "+ 1 archived" })[1]);
    expect(screen.getByLabelText("Profile of newbie")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "hide archived" }));
    expect(screen.queryByLabelText("Profile of newbie")).toBeNull();
  });

  it("shows the messaging usage in the messages tab", async () => {
    mockFetch.mockResolvedValue(stats as never);
    renderPage();
    fireEvent.click(await screen.findByRole("tab", { name: "Messages" }));
    const sent = await screen.findByText("Messages sent");
    expect(sent.parentElement).toHaveTextContent("2");
    expect(screen.getByText("Read rate").parentElement).toHaveTextContent(
      "50%",
    );
    expect(
      screen.getByRole("img", { name: "Messages per month" }),
    ).toBeInTheDocument();
  });

  it("hides the archived users in the table until asked for", async () => {
    mockFetch.mockResolvedValue(statsArchived as never);
    renderPage();
    fireEvent.click(await screen.findByRole("tab", { name: "Users" }));
    expect(await screen.findByText("admin@rewaer.com")).toBeInTheDocument();
    expect(screen.queryByText("newbie")).toBeNull();
    expect(screen.getByText("1 / 1 accounts")).toBeInTheDocument();

    // The users table comes first, then the avatars
    fireEvent.click(screen.getAllByRole("button", { name: "+ 1 archived" })[0]);
    expect(screen.getByText("newbie")).toBeInTheDocument();
    expect(screen.getByText("2 / 2 accounts")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "hide archived" }));
    expect(screen.queryByText("newbie")).toBeNull();

    // The "Archived" filter shows them too
    fireEvent.click(screen.getByTitle("Archived"));
    expect(screen.getByText("newbie")).toBeInTheDocument();
  });

  it("shows no unverified tag for an archived user", async () => {
    mockFetch.mockResolvedValue(statsArchived as never);
    renderPage();
    fireEvent.click(await screen.findByRole("tab", { name: "Users" }));
    fireEvent.click(
      (await screen.findAllByRole("button", { name: "+ 1 archived" }))[0],
    );
    expect(await screen.findByText("newbie")).toBeInTheDocument();
    // Only the "Unverified" filter is left, and the "Archived" tag shows
    expect(screen.getAllByText("Unverified")).toHaveLength(1);
    expect(screen.getAllByText("Archived").length).toBeGreaterThan(1);
  });

  it("archives a user from the users table", async () => {
    mockFetch
      .mockResolvedValueOnce(stats as never)
      .mockResolvedValueOnce(statsArchived as never);
    mockArchive.mockResolvedValue();
    renderPage();
    fireEvent.click(await screen.findByRole("tab", { name: "Users" }));
    await screen.findByText("newbie");
    // The admin can't be archived: a single archive button, for "newbie"
    const buttons = screen.getAllByRole("button", { name: /Archive/ });
    expect(buttons).toHaveLength(1);
    fireEvent.click(buttons[0]);
    fireEvent.click(await screen.findByRole("button", { name: "Archive" }));
    await waitFor(() => expect(mockArchive).toHaveBeenCalledWith(2, true));
    // The row is now hidden with the archived accounts, and can be restored
    await waitFor(() => expect(screen.queryByText("newbie")).toBeNull());
    fireEvent.click(
      (await screen.findAllByRole("button", { name: "+ 1 archived" }))[0],
    );
    expect(
      await screen.findByRole("button", { name: /Restore/ }),
    ).toBeInTheDocument();
    // The statistics are reloaded: newbie is no longer counted as a user
    await waitFor(() => expect(mockFetch).toHaveBeenCalledTimes(2));
    expect(await screen.findByText("1 user")).toBeInTheDocument();
  });

  it("deletes an archived user for good", async () => {
    // The same, once "newbie" (id 2) is deleted
    const statsDeleted = computeAdminStats(
      { ...input, users: input.users.filter((u) => u.id !== 2) },
      NOW,
    );
    mockFetch
      .mockResolvedValueOnce(statsArchived as never)
      .mockResolvedValueOnce(statsDeleted as never);
    mockDelete.mockResolvedValue();
    renderPage();
    fireEvent.click(await screen.findByRole("tab", { name: "Users" }));
    fireEvent.click(
      (await screen.findAllByRole("button", { name: "+ 1 archived" }))[0],
    );
    await screen.findByText("newbie");
    // Only archived accounts can be deleted
    const buttons = screen.getAllByRole("button", { name: /Delete/ });
    expect(buttons).toHaveLength(1);
    fireEvent.click(buttons[0]);
    expect(await screen.findByText(/This can't be undone/)).toBeInTheDocument();
    fireEvent.click(
      await screen.findByRole("button", { name: "Delete for good" }),
    );
    await waitFor(() => expect(mockDelete).toHaveBeenCalledWith(2));
    await waitFor(() =>
      expect(screen.queryByText("newbie")).not.toBeInTheDocument(),
    );
    await waitFor(() => expect(mockFetch).toHaveBeenCalledTimes(2));
  });

  it("lists the user names when hovering the signups per day", async () => {
    mockFetch.mockResolvedValue(stats as never);
    renderPage();
    fireEvent.click(await screen.findByRole("tab", { name: "Users" }));
    const chart = await screen.findByRole("img", { name: "Signups per day" });
    // Hit targets are the transparent rects of each day (90 days)
    const targets = chart.querySelectorAll('rect[fill="transparent"]');
    // newbie signed up on 2024-06-01, 14 days before the last day
    fireEvent.mouseEnter(targets[targets.length - 1 - 14]);
    const tooltip = await screen.findByRole("status");
    expect(tooltip).toHaveTextContent("1 Jun 2024");
    expect(tooltip).toHaveTextContent("newbie");
  });

  it("lists the users online in the last 7 days in the overview", async () => {
    mockFetch.mockResolvedValue(stats as never);
    renderPage();
    const card = (await screen.findByText("Online in the last 7 days")).closest(
      ".chartCard",
    ) as HTMLElement;
    // admin was active just now; newbie 14 days ago
    expect(card).toHaveTextContent("1 user, most recent first");
    expect(card).toHaveTextContent("admin");
    expect(card).toHaveTextContent("Just now");
    expect(card).not.toHaveTextContent("newbie");
  });

  it("can show a chart as a table", async () => {
    mockFetch.mockResolvedValue(stats as never);
    renderPage();
    await screen.findByText("Activation funnel");
    const toggles = screen.getAllByRole("button", { name: /Table/ });
    fireEvent.click(toggles[0]);
    expect(screen.getByRole("columnheader", { name: "Month" })).toBeVisible();
  });

  it("shows an error when the statistics can't be loaded", async () => {
    mockFetch.mockRejectedValue(new Error("Error! Status 403"));
    renderPage();
    await waitFor(() =>
      expect(
        screen.getByText("The statistics could not be loaded"),
      ).toBeInTheDocument(),
    );
  });

  it("has no Dev tab outside development", async () => {
    mockFetch.mockResolvedValue(stats as never);
    renderPage();
    await screen.findByRole("tab", { name: "Overview" });
    expect(screen.queryByRole("tab", { name: "Dev" })).not.toBeInTheDocument();
  });

  it("has a Dev tab in development", async () => {
    mockDevMode.mockReturnValue(true);
    mockFetch.mockResolvedValue(stats as never);
    renderPage();
    fireEvent.click(await screen.findByRole("tab", { name: "Dev" }));
    expect(await screen.findByText("Be another user")).toBeInTheDocument();
    expect(
      await screen.findByText("Ad Min (@admin) · id 1"),
    ).toBeInTheDocument();
  });

  it("shows only the Dev tab to another user in development", async () => {
    mockDevMode.mockReturnValue(true);
    userStore.id = 2;
    renderPage();
    expect(await screen.findByText("Be another user")).toBeInTheDocument();
    expect(screen.queryByText("Home page")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("tab", { name: "Overview" }),
    ).not.toBeInTheDocument();
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("opens the first tab when no tab was opened before", async () => {
    mockFetch.mockResolvedValue(stats as never);
    renderPage();
    expect(
      await screen.findByRole("tab", { name: "Overview", selected: true }),
    ).toBeInTheDocument();
  });

  it("reopens the last tab opened", async () => {
    mockFetch.mockResolvedValue(stats as never);
    const { unmount } = renderPage();
    fireEvent.click(await screen.findByRole("tab", { name: "Messages" }));
    unmount();

    renderPage();
    expect(
      await screen.findByRole("tab", { name: "Messages", selected: true }),
    ).toBeInTheDocument();
    expect(await screen.findByText("Messages sent")).toBeInTheDocument();
  });

  it("opens the Dev tab by default in development", async () => {
    localStorage.setItem("rewaer.admin.lastTab", "messages");
    mockDevMode.mockReturnValue(true);
    mockFetch.mockResolvedValue(stats as never);
    renderPage();
    await screen.findByRole("tab", { name: "Overview" });
    expect(
      screen.getByRole("tab", { name: "Dev", selected: true }),
    ).toBeInTheDocument();
  });
});
