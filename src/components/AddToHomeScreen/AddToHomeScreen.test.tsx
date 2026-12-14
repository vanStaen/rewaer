import React from "react";
import { act, render, screen, fireEvent } from "@testing-library/react";
import { AddToHomeScreen } from "./AddToHomeScreen";
import type { WindowWithCapacitor } from "@type/platformTypes";

// Mock icons to avoid rendering issues
jest.mock("@ant-design/icons", () => ({
  DownloadOutlined: () => <span>DownloadIcon</span>,
  CheckOutlined: () => <span>CheckIcon</span>,
}));

const mockStandalone = (matches: boolean) => {
  window.matchMedia = jest.fn().mockImplementation((query: string) => ({
    matches,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  }));
};

type Outcome = "accepted" | "dismissed";

const fireInstallPrompt = (outcome: Outcome) => {
  const event = new Event("beforeinstallprompt", { cancelable: true });
  const prompt = jest.fn(() => Promise.resolve());
  Object.assign(event, {
    prompt,
    userChoice: Promise.resolve({ outcome, platform: "web" }),
  });
  act(() => {
    window.dispatchEvent(event);
  });
  return { event, prompt };
};

describe("AddToHomeScreen", () => {
  beforeEach(() => {
    mockStandalone(false);
  });

  afterEach(() => {
    delete (window as WindowWithCapacitor).Capacitor;
  });

  it("renders nothing until the browser offers to install", () => {
    const { container } = render(<AddToHomeScreen />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the download button once beforeinstallprompt fires", () => {
    render(<AddToHomeScreen />);
    const { event } = fireInstallPrompt("accepted");
    expect(event.defaultPrevented).toBe(true);
    expect(screen.getByRole("button", { name: /Download App/ })).toBeVisible();
  });

  it("renders installed message when in standalone mode", () => {
    mockStandalone(true);
    render(<AddToHomeScreen />);
    expect(screen.getByText("App installed")).toBeInTheDocument();
    expect(screen.getByText("CheckIcon")).toBeInTheDocument();
  });

  it("prompts and hides the button when the install is accepted", async () => {
    render(<AddToHomeScreen />);
    const { prompt } = fireInstallPrompt("accepted");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Download App/ }));
    });
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Download App")).not.toBeInTheDocument();
  });

  it("keeps the button when the install is dismissed", async () => {
    render(<AddToHomeScreen />);
    const { prompt } = fireInstallPrompt("dismissed");
    await act(async () => {
      fireEvent.keyDown(screen.getByRole("button", { name: /Download App/ }), {
        key: "Enter",
      });
    });
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: /Download App/ })).toBeVisible();
  });

  it("renders nothing in the native app, even when installable", () => {
    (window as WindowWithCapacitor).Capacitor = {
      isNativePlatform: () => true,
    };
    const { container } = render(<AddToHomeScreen />);
    fireInstallPrompt("accepted");
    expect(container).toBeEmptyDOMElement();
  });

  it("renders nothing in the native app in standalone mode", () => {
    mockStandalone(true);
    (window as WindowWithCapacitor).Capacitor = {
      isNativePlatform: () => true,
    };
    const { container } = render(<AddToHomeScreen />);
    expect(container).toBeEmptyDOMElement();
  });
});
