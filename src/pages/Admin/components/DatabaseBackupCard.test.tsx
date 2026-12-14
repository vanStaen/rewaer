import React from "react";
import {
  render,
  screen,
  fireEvent,
  waitFor,
  within,
} from "@testing-library/react";

import { DatabaseBackupCard, backupLabel } from "./DatabaseBackupCard";
import {
  createBackup,
  deleteBackup,
  fetchBackups,
  restoreBackup,
} from "../backups";

jest.mock("../backups", () => ({
  ...jest.requireActual("../backups"),
  fetchBackups: jest.fn(),
  createBackup: jest.fn(),
  restoreBackup: jest.fn(),
  deleteBackup: jest.fn(),
}));

const mockFetch = fetchBackups as jest.MockedFunction<typeof fetchBackups>;
const mockCreate = createBackup as jest.MockedFunction<typeof createBackup>;
const mockDelete = deleteBackup as jest.MockedFunction<typeof deleteBackup>;
const mockRestore = restoreBackup as jest.MockedFunction<typeof restoreBackup>;

const NEWEST = {
  key: "rewaer/2026-12-07T10-00-00Z.json",
  size: 2 * 1024 * 1024,
  lastModified: "2026-12-07T10:00:00.000Z",
};
const BEFORE_RESTORE = {
  key: "rewaer/2026-12-01T10-00-00Z_before-restore.json",
  size: 300 * 1024,
  lastModified: "2026-12-01T10:00:00.000Z",
};

const chooseBackup = async (label: string) => {
  fireEvent.mouseDown(await screen.findByRole("combobox"));
  const options = await screen.findAllByText(label);
  fireEvent.click(options[options.length - 1]);
};

describe("DatabaseBackupCard", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFetch.mockResolvedValue([NEWEST, BEFORE_RESTORE]);
  });

  it("labels each backup with its date, size and origin", () => {
    expect(backupLabel(NEWEST)).toMatch(/· 2 MB$/);
    expect(backupLabel(BEFORE_RESTORE)).toMatch(/· 300 KB · before a restore$/);
  });

  it("saves a backup, and loads the list again", async () => {
    mockCreate.mockResolvedValue({
      key: NEWEST.key,
      createdAt: NEWEST.lastModified,
      rows: { users: 3, items: 10 },
    });
    render(<DatabaseBackupCard />);
    expect(await screen.findByText(/2 saved/)).toBeInTheDocument();

    fireEvent.click(screen.getByText("Back up the database now"));
    expect(await screen.findByText("Backup saved")).toBeInTheDocument();
    expect(
      screen.getByText(`13 rows from 2 tables, in ${NEWEST.key}`),
    ).toBeInTheDocument();
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it("restores the chosen backup once confirmed", async () => {
    mockRestore.mockResolvedValue({
      key: BEFORE_RESTORE.key,
      restored: { users: 3 },
      skipped: [],
      safetyBackup: "rewaer/safety.json",
    });
    render(<DatabaseBackupCard />);
    const restoreButton = await screen.findByRole("button", {
      name: /Restore the backup/,
    });
    expect(restoreButton).toBeDisabled();

    await chooseBackup(backupLabel(BEFORE_RESTORE));
    expect(restoreButton).toBeEnabled();
    fireEvent.click(restoreButton);

    // Nothing happens before the confirmation
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getAllByText("Restore this backup?")[0],
    ).toBeInTheDocument();
    expect(mockRestore).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole("button", { name: "Restore" }));

    await waitFor(() =>
      expect(mockRestore).toHaveBeenCalledWith(BEFORE_RESTORE.key),
    );
    expect(await screen.findByText("Backup restored")).toBeInTheDocument();
    expect(
      screen.getByText(/saved in rewaer\/safety\.json/),
    ).toBeInTheDocument();
  });

  it("deletes the chosen backup once confirmed in the dialog of the app", async () => {
    mockDelete.mockResolvedValue({ key: NEWEST.key });
    render(<DatabaseBackupCard />);
    const deleteButton = await screen.findByRole("button", {
      name: /^delete Delete$/i,
    });
    expect(deleteButton).toBeDisabled();

    await chooseBackup(backupLabel(NEWEST));
    expect(deleteButton).toBeEnabled();
    fireEvent.click(deleteButton);

    // Nothing happens before the confirmation
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getAllByText("Delete this backup?")[0],
    ).toBeInTheDocument();
    expect(dialog.closest(".rwConfirm")).not.toBeNull();
    expect(mockDelete).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));

    await waitFor(() => expect(mockDelete).toHaveBeenCalledWith(NEWEST.key));
    expect(await screen.findByText("Backup deleted")).toBeInTheDocument();
    // The list is loaded again
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it("shows why the backups can't be loaded", async () => {
    mockFetch.mockRejectedValue(new Error("Access Denied"));
    render(<DatabaseBackupCard />);
    expect(await screen.findByText("Access Denied")).toBeInTheDocument();
  });
});
