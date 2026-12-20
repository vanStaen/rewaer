import React from "react";
import { render, screen } from "@testing-library/react";

import { HoneypotCatches } from "./HoneypotCatches";
import { fetchHoneypots } from "../honeypots";

jest.mock("../honeypots", () => ({ fetchHoneypots: jest.fn() }));

const mockFetch = fetchHoneypots as jest.MockedFunction<typeof fetchHoneypots>;

describe("HoneypotCatches", () => {
  beforeEach(() => mockFetch.mockReset());

  it("lists the date, IP and value of each catch", async () => {
    mockFetch.mockResolvedValue([
      {
        id: 2,
        ip: "9.9.9.9",
        honeypotValue: "http://spam.example",
        createdAt: "2026-12-02T09:05:00.000Z",
      },
      {
        id: 1,
        ip: "1.2.3.4",
        honeypotValue: "bot",
        createdAt: "2026-11-15T23:40:00.000Z",
      },
    ]);
    render(<HoneypotCatches />);

    const rows = await screen.findAllByRole("row");
    expect(rows).toHaveLength(3);
    expect(rows[1]).toHaveTextContent("2 Dec 2026, 09:05 UTC");
    expect(rows[1]).toHaveTextContent("9.9.9.9");
    expect(rows[1]).toHaveTextContent("http://spam.example");
    expect(rows[2]).toHaveTextContent("15 Nov 2026, 23:40 UTC");
    expect(rows[2]).toHaveTextContent("1.2.3.4");
    expect(mockFetch).toHaveBeenCalledWith(50);
  });

  it("says when no bot was caught", async () => {
    mockFetch.mockResolvedValue([]);
    render(<HoneypotCatches />);
    expect(await screen.findByText("No bot caught yet")).toBeInTheDocument();
  });

  it("shows an error when the catches can't be loaded", async () => {
    mockFetch.mockRejectedValue(new Error("Forbidden"));
    render(<HoneypotCatches />);
    expect(
      await screen.findByText("The honeypot catches could not be loaded"),
    ).toBeInTheDocument();
    expect(screen.getByText("Forbidden")).toBeInTheDocument();
  });
});
