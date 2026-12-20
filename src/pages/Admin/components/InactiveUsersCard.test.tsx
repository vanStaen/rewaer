import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

import { InactiveUsersCard, periodLabel } from "./InactiveUsersCard";
import { fetchInactiveCounts, sendInactiveReminders } from "../inactiveUsers";

jest.mock("../inactiveUsers");

const mockFetch = fetchInactiveCounts as jest.MockedFunction<
  typeof fetchInactiveCounts
>;
const mockSend = sendInactiveReminders as jest.MockedFunction<
  typeof sendInactiveReminders
>;

const COUNTS = {
  total: 50,
  periods: [
    { months: 1, count: 30 },
    { months: 6, count: 12 },
    { months: 12, count: 0 },
  ],
};

describe("InactiveUsersCard", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFetch.mockResolvedValue(COUNTS);
  });

  it("names the periods", () => {
    expect(periodLabel(1)).toBe("1 month");
    expect(periodLabel(6)).toBe("6 months");
    expect(periodLabel(12)).toBe("1 year");
    expect(periodLabel(24)).toBe("2 years");
  });

  it("shows the accounts of each period, 6 months chosen first", async () => {
    render(<InactiveUsersCard />);
    expect(await screen.findByText("30")).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getByText(/out of 50/)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Email 12 accounts/ }),
    ).toBeEnabled();

    fireEvent.click(screen.getByText("1 month"));
    expect(
      screen.getByRole("button", { name: /Email 30 accounts/ }),
    ).toBeInTheDocument();

    // No one to email
    fireEvent.click(screen.getByText("1 year"));
    expect(
      screen.getByRole("button", { name: /Email 0 accounts/ }),
    ).toBeDisabled();
  });

  it("sends the emails once confirmed, and tells the outcome", async () => {
    mockSend.mockResolvedValue({
      months: 6,
      total: 12,
      sent: 11,
      failed: 1,
      deletionDate: "January 19, 2027",
    });
    render(<InactiveUsersCard />);
    fireEvent.click(
      await screen.findByRole("button", { name: /Email 12 accounts/ }),
    );
    // Nothing is sent before the confirmation
    expect(mockSend).not.toHaveBeenCalled();
    fireEvent.click(await screen.findByText("Send"));

    await waitFor(() => expect(mockSend).toHaveBeenCalledWith(6));
    expect(await screen.findByText("11 accounts emailed")).toBeInTheDocument();
    expect(
      screen.getByText(/1 account could not be emailed/),
    ).toBeInTheDocument();
  });

  it("shows why the counts could not be loaded", async () => {
    mockFetch.mockRejectedValue(new Error("Forbidden!"));
    render(<InactiveUsersCard />);
    expect(await screen.findByText("Forbidden!")).toBeInTheDocument();
  });
});
