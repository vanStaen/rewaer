import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

import { DevTab, devUserLabel } from "./DevTab";
import { fetchDevUsers, setDevUser } from "../devUsers";

jest.mock("../devUsers");

const mockFetch = fetchDevUsers as jest.MockedFunction<typeof fetchDevUsers>;
const mockSet = setDevUser as jest.MockedFunction<typeof setDevUser>;

const users = [
  {
    id: 1,
    userName: "admin",
    firstName: "Ad",
    lastName: "Min",
    archived: false,
  },
  {
    id: 2,
    userName: "newbie",
    firstName: "New",
    lastName: null,
    archived: false,
  },
  {
    id: 3,
    userName: "gone",
    firstName: "Gone",
    lastName: null,
    archived: true,
  },
];

describe("DevTab", () => {
  beforeEach(() => {
    mockFetch.mockReset();
    mockSet.mockReset();
  });

  it("labels a user with their name and id", () => {
    expect(devUserLabel(users[0])).toBe("Ad Min (@admin) · id 1");
    expect(devUserLabel(users[1])).toBe("New (@newbie) · id 2");
    expect(devUserLabel(users[2])).toBe("Gone (@gone) · id 3 · archived");
  });

  it("changes the user, then calls back", async () => {
    mockFetch.mockResolvedValue({ currentUserId: 1, users });
    mockSet.mockResolvedValue({ currentUserId: 2 });
    const onUserChanged = jest.fn();
    render(<DevTab onUserChanged={onUserChanged} />);
    expect(
      await screen.findByText("Ad Min (@admin) · id 1"),
    ).toBeInTheDocument();
    fireEvent.mouseDown(screen.getByRole("combobox"));
    fireEvent.click(await screen.findByText("New (@newbie) · id 2"));
    await waitFor(() => expect(mockSet).toHaveBeenCalledWith(2));
    await waitFor(() => expect(onUserChanged).toHaveBeenCalled());
  });

  it("hides the archived users, unless being one", async () => {
    mockFetch.mockResolvedValue({ currentUserId: 1, users });
    const { unmount } = render(<DevTab onUserChanged={jest.fn()} />);
    await screen.findByText("Ad Min (@admin) · id 1");
    fireEvent.mouseDown(screen.getByRole("combobox"));
    await screen.findByText("New (@newbie) · id 2");
    expect(screen.queryByText(/@gone/)).not.toBeInTheDocument();
    unmount();

    mockFetch.mockResolvedValue({ currentUserId: 3, users });
    render(<DevTab onUserChanged={jest.fn()} />);
    expect(
      await screen.findByText("Gone (@gone) · id 3 · archived"),
    ).toBeInTheDocument();
  });

  it("explains when the dev backend is not running", async () => {
    mockFetch.mockRejectedValue(new Error("Not found"));
    render(<DevTab onUserChanged={jest.fn()} />);
    expect(
      await screen.findByText("The dev user could not be loaded or changed"),
    ).toBeInTheDocument();
  });
});
