import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";

import { useNativeLinks } from "./useNativeLinks";
import { openInAppBrowser } from "@helpers/externalLinks";
import type { WindowWithCapacitor } from "@type/platformTypes";

jest.mock("@helpers/externalLinks", () => ({
  ...jest.requireActual("@helpers/externalLinks"),
  openInAppBrowser: jest.fn(),
}));
const mockOpenInAppBrowser = openInAppBrowser as jest.MockedFunction<
  typeof openInAppBrowser
>;

const win = window as WindowWithCapacitor;

const Links: React.FC = () => {
  useNativeLinks();
  return (
    <>
      <a href="https://example.com/shop" target="_blank" rel="noreferrer">
        Shop
      </a>
      <a href="/terms" target="_blank" rel="noreferrer">
        Terms
      </a>
      <Link to="/help">Help</Link>
      <a href="mailto:info@example.com">Mail</a>
    </>
  );
};

const renderLinks = () =>
  render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route path="/" element={<Links />} />
        <Route path="/terms" element={<p>Terms page</p>} />
        <Route path="/help" element={<p>Help page</p>} />
      </Routes>
    </MemoryRouter>,
  );

/** Clicks a link; returns whether the default action (navigation) was kept */
const click = (name: string): boolean =>
  fireEvent.click(screen.getByRole("link", { name }));

describe("useNativeLinks", () => {
  beforeEach(() => mockOpenInAppBrowser.mockClear());
  afterEach(() => {
    delete win.Capacitor;
  });

  describe("in the native app", () => {
    beforeEach(() => {
      win.Capacitor = { isNativePlatform: () => true };
    });

    it("opens external links in the in-app browser", () => {
      renderLinks();
      expect(click("Shop")).toBe(false);
      expect(mockOpenInAppBrowser).toHaveBeenCalledWith(
        "https://example.com/shop",
      );
    });

    it("routes links to app pages inside the app", () => {
      renderLinks();
      expect(click("Terms")).toBe(false);
      expect(screen.getByText("Terms page")).toBeInTheDocument();
      expect(mockOpenInAppBrowser).not.toHaveBeenCalled();
    });

    it("leaves router links and other schemes alone", () => {
      renderLinks();
      expect(click("Mail")).toBe(true);
      click("Help");
      expect(screen.getByText("Help page")).toBeInTheDocument();
      expect(mockOpenInAppBrowser).not.toHaveBeenCalled();
    });
  });

  it("does nothing on the website", () => {
    renderLinks();
    expect(click("Shop")).toBe(true);
    expect(click("Terms")).toBe(true);
    expect(mockOpenInAppBrowser).not.toHaveBeenCalled();
  });
});
