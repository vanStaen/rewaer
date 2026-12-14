import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

import { DangerTab } from "./DangerTab";
import { maintenanceStore } from "@stores/maintenanceStore/maintenanceStore";
import {
  fetchMaintenance,
  setMaintenance,
} from "@stores/maintenanceStore/maintenanceApi";

jest.mock("@stores/maintenanceStore/maintenanceApi");
jest.mock("../archivedUsers", () => ({
  ...jest.requireActual("../archivedUsers"),
  fetchArchivedCounts: jest.fn(() => new Promise(() => {})),
}));
jest.mock("../backups", () => ({
  ...jest.requireActual("../backups"),
  fetchBackups: jest.fn(() => new Promise(() => {})),
}));

const mockFetch = fetchMaintenance as jest.MockedFunction<
  typeof fetchMaintenance
>;
const mockSet = setMaintenance as jest.MockedFunction<typeof setMaintenance>;

const OFF = { enabled: false, message: "", since: null };

describe("DangerTab", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    maintenanceStore.setState(OFF);
    maintenanceStore.setCanBypass(true);
    maintenanceStore.setIsChecked(true);
  });

  it("puts the app offline once confirmed, with the message", async () => {
    mockFetch.mockResolvedValue({ ...OFF, canBypass: true });
    mockSet.mockResolvedValue({
      enabled: true,
      message: "Back soon",
      since: "2026-12-06T10:00:00.000Z",
    });
    render(<DangerTab />);
    expect(screen.getByText("The app is online")).toBeInTheDocument();

    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Back soon" },
    });
    fireEvent.click(screen.getByText("Put offline for maintenance"));
    // Nothing happens before the confirmation
    expect(mockSet).not.toHaveBeenCalled();
    fireEvent.click(await screen.findByText("Go offline"));

    await waitFor(() =>
      expect(mockSet).toHaveBeenCalledWith(true, "Back soon"),
    );
    expect(await screen.findByText("The app is offline")).toBeInTheDocument();
    expect(maintenanceStore.enabled).toBe(true);
  });

  it("brings the app back online", async () => {
    const on = { enabled: true, message: "", since: "2026-12-06T10:00:00Z" };
    maintenanceStore.setState(on);
    mockFetch.mockResolvedValue({ ...on, canBypass: true });
    mockSet.mockResolvedValue(OFF);
    render(<DangerTab />);

    fireEvent.click(screen.getByText("Bring the app back online"));
    await waitFor(() => expect(mockSet).toHaveBeenCalledWith(false, ""));
    expect(await screen.findByText("The app is online")).toBeInTheDocument();
  });

  it("shows why the change failed", async () => {
    const on = { enabled: true, message: "", since: null };
    maintenanceStore.setState(on);
    mockFetch.mockResolvedValue({ ...on, canBypass: true });
    mockSet.mockRejectedValue(new Error("Forbidden!"));
    render(<DangerTab />);

    fireEvent.click(screen.getByText("Bring the app back online"));
    expect(await screen.findByText("Forbidden!")).toBeInTheDocument();
    expect(maintenanceStore.enabled).toBe(true);
  });
});
