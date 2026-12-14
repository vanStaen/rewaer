import React from "react";
import { act, render, screen } from "@testing-library/react";

import { OfflineBanner } from "./OfflineBanner";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const goOffline = (online: boolean) => {
  Object.defineProperty(window.navigator, "onLine", {
    configurable: true,
    get: () => online,
  });
  act(() => {
    window.dispatchEvent(new Event(online ? "online" : "offline"));
  });
};

describe("OfflineBanner", () => {
  afterEach(() => goOffline(true));

  it("shows nothing while online", () => {
    render(<OfflineBanner />);
    expect(screen.queryByTestId("offlineBanner")).not.toBeInTheDocument();
  });

  it("shows while offline and hides once back online", () => {
    render(<OfflineBanner />);
    goOffline(false);
    expect(screen.getByRole("status")).toHaveTextContent(
      "errors.offlineBanner.title",
    );
    goOffline(true);
    expect(screen.queryByTestId("offlineBanner")).not.toBeInTheDocument();
  });
});
