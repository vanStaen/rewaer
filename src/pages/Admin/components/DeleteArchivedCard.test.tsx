import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

import { DeleteArchivedCard } from "./DeleteArchivedCard";
import { deleteArchivedUsers, fetchArchivedCounts } from "../archivedUsers";

jest.mock("../archivedUsers", () => ({
  ...jest.requireActual("../archivedUsers"),
  fetchArchivedCounts: jest.fn(),
  deleteArchivedUsers: jest.fn(),
}));

const mockFetch = fetchArchivedCounts as jest.MockedFunction<
  typeof fetchArchivedCounts
>;
const mockDelete = deleteArchivedUsers as jest.MockedFunction<
  typeof deleteArchivedUsers
>;

const COUNTS = { total: 9, counts: { 30: 5, 60: 3, 120: 1, 365: 0 } };

describe("DeleteArchivedCard", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFetch.mockResolvedValue(COUNTS);
  });

  it("shows how many accounts each age concerns", async () => {
    render(<DeleteArchivedCard />);
    expect(await screen.findByText("5 archived accounts")).toBeInTheDocument();
    expect(screen.getByText("60 days (3)")).toBeInTheDocument();

    fireEvent.click(screen.getByText("120 days (1)"));
    expect(screen.getByText("1 archived account")).toBeInTheDocument();

    fireEvent.click(screen.getByText("365 days (0)"));
    expect(
      screen.getByRole("button", { name: /Delete 0 archived accounts/ }),
    ).toBeDisabled();
  });

  it("deletes the chosen accounts once confirmed", async () => {
    mockDelete.mockResolvedValue({ days: 60, deleted: 3, failed: [] });
    render(<DeleteArchivedCard />);
    fireEvent.click(await screen.findByText("60 days (3)"));

    fireEvent.click(screen.getByText("Delete 3 archived accounts"));
    // Nothing happens before the confirmation
    expect(
      (await screen.findAllByText("Delete 3 archived accounts for good?"))[0],
    ).toBeInTheDocument();
    expect(mockDelete).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("Delete for good"));

    await waitFor(() => expect(mockDelete).toHaveBeenCalledWith(60));
    expect(await screen.findByText("3 accounts deleted")).toBeInTheDocument();
    // The counts are loaded again
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it("shows why the deletion failed", async () => {
    mockDelete.mockRejectedValue(new Error("Forbidden!"));
    render(<DeleteArchivedCard />);
    fireEvent.click(await screen.findByText("Delete 5 archived accounts"));
    fireEvent.click(await screen.findByText("Delete for good"));
    expect(await screen.findByText("Forbidden!")).toBeInTheDocument();
  });
});
