import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { Admin } from "./Admin";
import { fetchAdminStats } from "./fetchAdminStats";
import { computeAdminStats } from "../../../server/lib/adminStats.js";

jest.mock("./fetchAdminStats");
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

const NOW = new Date("2024-06-15T12:00:00Z");
const stats = computeAdminStats(
  {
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
    userStore.id = 1;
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
    expect(await screen.findByText("Admin dashboard")).toBeInTheDocument();
    expect(await screen.findByText("Total users")).toBeInTheDocument();
    const verification = screen.getByText("Email verification rate");
    expect(verification.parentElement).toHaveTextContent("50%");
    expect(screen.getByText("Activation funnel")).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "Signups per month" }),
    ).toBeInTheDocument();
  });

  it("lists the users in the users tab", async () => {
    mockFetch.mockResolvedValue(stats as never);
    renderPage();
    fireEvent.click(await screen.findByText("Users (2)"));
    expect(await screen.findByText("newbie")).toBeInTheDocument();
    expect(screen.getByText("new@rewaer.com")).toBeInTheDocument();
    // The tag of the user, besides the "Unverified" filter
    expect(screen.getAllByText("Unverified")).toHaveLength(2);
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
});
