import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { ReportsTab } from "./ReportsTab";
import { deleteReportedContent, fetchAdminReports } from "../reports";
import { AdminReports, ReportUser } from "../adminTypes";

jest.mock("../reports", () => ({
  deleteReportedContent: jest.fn(),
  fetchAdminReports: jest.fn(),
  setReportStatus: jest.fn(),
}));

jest.mock("@hooks/useMediaUrl", () => ({
  useMediaUrl: (media: string | null) => [
    media ? `https://cdn.test/${media}` : null,
    false,
    false,
  ],
}));

const eve: ReportUser = {
  id: 5,
  userName: "eve",
  firstName: "Eve",
  lastName: null,
  avatar: null,
  archived: false,
};

const reports: AdminReports = {
  reports: [],
  reportedUsers: [],
  openCount: 2,
  reportedContent: [
    {
      key: "item-7",
      type: "item",
      id: 7,
      author: eve,
      text: "Red coat",
      mediaId: "abc",
      exists: true,
      contentRemovedAt: null,
      total: 2,
      open: 2,
      reporters: 2,
      reasons: { fraud: 2 },
      lastReportAt: "2026-04-01T10:00:00Z",
      lastReportId: 12,
      lastOpenReportId: 12,
    },
    {
      key: "inspiration-3",
      type: "inspiration",
      id: 3,
      author: eve,
      text: "Summer mood",
      mediaId: null,
      exists: false,
      contentRemovedAt: "2026-03-02T10:00:00Z",
      total: 1,
      open: 0,
      reporters: 1,
      reasons: { privacy: 1 },
      lastReportAt: "2026-03-01T10:00:00Z",
      lastReportId: 4,
      lastOpenReportId: null,
    },
  ],
};

const renderTab = async () => {
  render(
    <MemoryRouter>
      <ReportsTab
        now={new Date("2026-04-02T10:00:00Z")}
        onArchive={jest.fn()}
      />
    </MemoryRouter>,
  );
  await screen.findByText("Reported items, looks and inspirations");
};

beforeEach(() => {
  jest.mocked(fetchAdminReports).mockResolvedValue(reports);
  jest.mocked(deleteReportedContent).mockResolvedValue();
});

describe("ReportsTab: reported content", () => {
  it("lists the reported items, looks and inspirations", async () => {
    await renderTab();
    const link = screen.getByRole("link", { name: "item #7" });
    expect(link).toHaveAttribute("href", "/item/7");
    expect(screen.getByAltText("Red coat")).toHaveAttribute(
      "src",
      "https://cdn.test/abc",
    );
    expect(screen.getByText("Spam, scam or fraud · 2")).toBeInTheDocument();
    // A deleted one is no longer linked, but keeps its text
    expect(
      screen.queryByRole("link", { name: "inspiration #3" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("inspiration #3")).toBeInTheDocument();
    expect(screen.getByText("Summer mood")).toBeInTheDocument();
    expect(screen.getByText("deleted")).toBeInTheDocument();
  });

  it("deletes a reported content once confirmed", async () => {
    await renderTab();
    // Only the content that still exists can be deleted
    const buttons = screen.getAllByRole("button", { name: /Delete content/ });
    expect(buttons).toHaveLength(1);
    fireEvent.click(buttons[0]);
    expect(
      (await screen.findAllByText("Delete this item?"))[0],
    ).toBeInTheDocument();
    expect(deleteReportedContent).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(deleteReportedContent).toHaveBeenCalledWith(12));
  });
});
