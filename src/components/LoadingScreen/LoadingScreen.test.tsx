import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";

import {
  FINISH_FALLBACK_MS,
  LEAVE_FALLBACK_MS,
  LoadingScreen,
  WRITING_PASS_MS,
} from "./LoadingScreen";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

describe("LoadingScreen", () => {
  it("tells screen readers that the app is loading", () => {
    render(<LoadingScreen />);
    expect(screen.getByRole("status")).toHaveTextContent("main.loadingApp");
  });

  it("shows the wordmark, drawn with a normalised path length", () => {
    const { container } = render(<LoadingScreen />);
    expect(container.querySelector("svg")).toHaveClass(
      "loadingScreen__wordmark",
    );
    expect(container.querySelector("path")).toHaveAttribute("pathLength", "1");
  });
});

describe("LoadingScreen closing", () => {
  const writePass = () =>
    fireEvent.animationIteration(
      screen.getByTestId("loadingScreen").querySelector("path") as Element,
    );

  afterEach(() => {
    jest.useRealTimers();
  });

  it("waits for the wordmark to be fully written once the app is ready", () => {
    const onFinished = jest.fn();
    const { rerender } = render(<LoadingScreen onFinished={onFinished} />);

    // The app is not ready: writing passes do not close the screen
    writePass();
    writePass(); // erased again
    expect(onFinished).not.toHaveBeenCalled();

    // Ready while the wordmark is being written: not closed yet
    rerender(<LoadingScreen isReady onFinished={onFinished} />);
    expect(onFinished).not.toHaveBeenCalled();

    // The writing pass ends: now it closes, once
    writePass();
    writePass();
    writePass();
    expect(onFinished).toHaveBeenCalledTimes(1);
  });

  it("does not close at the end of an erasing pass", () => {
    const onFinished = jest.fn();
    const { rerender } = render(<LoadingScreen onFinished={onFinished} />);
    writePass(); // written, now erasing
    rerender(<LoadingScreen isReady onFinished={onFinished} />);

    writePass(); // erased
    expect(onFinished).not.toHaveBeenCalled();
    writePass(); // written
    expect(onFinished).toHaveBeenCalledTimes(1);
  });

  it("closes anyway when no animation event comes", () => {
    jest.useFakeTimers();
    const onFinished = jest.fn();
    render(<LoadingScreen isReady onFinished={onFinished} />);
    act(() => {
      jest.advanceTimersByTime(FINISH_FALLBACK_MS - 1);
    });
    expect(onFinished).not.toHaveBeenCalled();
    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(onFinished).toHaveBeenCalledTimes(1);
  });

  it("closes as soon as the app is ready when motion is reduced", () => {
    const matchMedia = window.matchMedia;
    window.matchMedia = jest.fn().mockImplementation((query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      media: query,
    }));
    const onFinished = jest.fn();
    render(<LoadingScreen isReady onFinished={onFinished} />);
    expect(onFinished).toHaveBeenCalledTimes(1);
    window.matchMedia = matchMedia;
  });
});

describe("LoadingScreen subtext", () => {
  const writePass = () =>
    fireEvent.animationIteration(
      screen.getByTestId("loadingScreen").querySelector("path") as Element,
    );

  it("pulses a loading subtext once the wordmark is written and the app is not ready", () => {
    render(<LoadingScreen />);
    expect(screen.queryByText("main.loadingSubtext")).not.toBeInTheDocument();
    writePass();
    expect(screen.getByText("main.loadingSubtext")).toHaveClass(
      "loadingScreen__subtext",
    );
  });

  it("does not show the subtext when the app was ready before", () => {
    render(<LoadingScreen isReady onFinished={jest.fn()} />);
    writePass();
    expect(screen.queryByText("main.loadingSubtext")).not.toBeInTheDocument();
  });

  it("does not count the subtext's pulse as a writing pass", () => {
    const onFinished = jest.fn();
    const { rerender } = render(<LoadingScreen onFinished={onFinished} />);
    writePass(); // written, now erasing
    rerender(<LoadingScreen isReady onFinished={onFinished} />);
    fireEvent.animationIteration(screen.getByText("main.loadingSubtext"));
    writePass(); // erased
    expect(onFinished).not.toHaveBeenCalled();
  });

  it("shows the subtext after one pass's time when motion is reduced", () => {
    jest.useFakeTimers();
    const matchMedia = window.matchMedia;
    window.matchMedia = jest.fn().mockImplementation((query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      media: query,
    }));
    render(<LoadingScreen />);
    expect(screen.queryByText("main.loadingSubtext")).not.toBeInTheDocument();
    act(() => {
      jest.advanceTimersByTime(WRITING_PASS_MS);
    });
    expect(screen.getByText("main.loadingSubtext")).toBeInTheDocument();
    window.matchMedia = matchMedia;
    jest.useRealTimers();
  });
});

describe("LoadingScreen leaving", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it("fades out when leaving and is done once its own fade ends", () => {
    const onLeft = jest.fn();
    const { rerender } = render(<LoadingScreen isReady onLeft={onLeft} />);
    const loadingScreen = screen.getByTestId("loadingScreen");
    expect(loadingScreen).not.toHaveClass("loadingScreen--leaving");

    rerender(<LoadingScreen isReady isLeaving onLeft={onLeft} />);
    expect(loadingScreen).toHaveClass("loadingScreen--leaving");

    // A transition inside the screen is not its fade
    fireEvent.transitionEnd(loadingScreen.querySelector("svg") as Element);
    expect(onLeft).not.toHaveBeenCalled();

    fireEvent.transitionEnd(loadingScreen);
    fireEvent.transitionEnd(loadingScreen);
    expect(onLeft).toHaveBeenCalledTimes(1);
  });

  it("is done anyway when no transition event comes", () => {
    jest.useFakeTimers();
    const onLeft = jest.fn();
    render(<LoadingScreen isReady isLeaving onLeft={onLeft} />);
    act(() => {
      jest.advanceTimersByTime(LEAVE_FALLBACK_MS - 1);
    });
    expect(onLeft).not.toHaveBeenCalled();
    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(onLeft).toHaveBeenCalledTimes(1);
  });
});
