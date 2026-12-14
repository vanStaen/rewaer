import React from "react";
import {
  act,
  fireEvent,
  render as rtlRender,
  screen,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { ErrorState } from "./ErrorState";
import { ApiError } from "@helpers/errors";
import { authStore } from "@stores/authStore/authStore.js";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

jest.mock("@stores/authStore/authStore.js", () => ({
  authStore: { checkAccess: jest.fn() },
}));

const mockCheckAccess = authStore.checkAccess as jest.Mock;

// The error state is shown on /looks, the home page is "/"
const render = (element: React.ReactElement) =>
  rtlRender(
    <MemoryRouter initialEntries={["/looks"]}>
      <Routes>
        <Route path="/" element={<p>home page</p>} />
        <Route path="/looks" element={element} />
      </Routes>
    </MemoryRouter>,
  );

describe("ErrorState", () => {
  beforeEach(() => mockCheckAccess.mockReset().mockResolvedValue(undefined));

  it("shows the title and text of the kind of error", () => {
    render(<ErrorState error={new ApiError("server")} />);
    expect(screen.getByRole("alert")).toHaveAttribute(
      "data-error-kind",
      "server",
    );
    expect(screen.getByText("errors.server.title")).toBeInTheDocument();
    expect(screen.getByText("errors.server.description")).toBeInTheDocument();
  });

  it("calls onRetry when clicking try again", () => {
    const onRetry = jest.fn();
    render(<ErrorState error={new ApiError("network")} onRetry={onRetry} />);
    fireEvent.click(screen.getByText("errors.tryAgain"));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("retries on its own when the connection comes back", () => {
    const onRetry = jest.fn();
    render(<ErrorState error={new ApiError("offline")} onRetry={onRetry} />);
    fireEvent(window, new Event("online"));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("offers to log in again when unauthorized", () => {
    render(<ErrorState error={new Error("Unauthorized!")} />);
    expect(screen.getByText("errors.unauthorized.title")).toBeInTheDocument();
    expect(screen.getByText("errors.logIn")).toBeInTheDocument();
  });

  it("checks the access again, then goes home, when logging in again", async () => {
    let finishCheck: () => void = () => undefined;
    mockCheckAccess.mockReturnValue(
      new Promise<void>((resolve) => {
        finishCheck = resolve;
      }),
    );
    render(<ErrorState error={new Error("Unauthorized!")} />);
    fireEvent.click(screen.getByText("errors.logIn"));
    expect(mockCheckAccess).toHaveBeenCalledTimes(1);
    // Still on the page until the app knows the user is logged out
    expect(screen.queryByText("home page")).not.toBeInTheDocument();
    await act(async () => finishCheck());
    expect(screen.getByText("home page")).toBeInTheDocument();
  });

  it("goes home through the router when the page is not found", () => {
    const hrefBefore = window.location.href;
    render(<ErrorState error={new ApiError("notFound")} />);
    fireEvent.click(screen.getByText("errors.goHome"));
    expect(screen.getByText("home page")).toBeInTheDocument();
    expect(window.location.href).toBe(hrefBefore);
    expect(mockCheckAccess).not.toHaveBeenCalled();
  });
});
