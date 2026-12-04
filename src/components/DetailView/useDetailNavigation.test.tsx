import React from "react";
import { render, fireEvent, act } from "@testing-library/react";
import { useDetailNavigation } from "./useDetailNavigation";
import * as switchElementModule from "./switchElement";

jest.mock("./switchElement.js", () => ({
  switchElement: jest.fn(),
}));

type TouchEventOptions = {
  targetTouches: Array<{ clientX: number }>;
};

interface HarnessProps {
  page: "items" | "looks";
  showPrivate: boolean;
  setSelectedElement: (element: unknown) => void;
}

/** Minimal detail page wiring the navigation handlers on its container */
const Harness: React.FC<HarnessProps> = ({
  page,
  showPrivate,
  setSelectedElement,
}) => {
  const handlers = useDetailNavigation({
    page,
    showPrivate,
    onClose: () => setSelectedElement(null),
  });
  return <div className="detailview__container" {...handlers} />;
};

const defaultProps = {
  page: "items" as const,
  setSelectedElement: jest.fn(),
  showPrivate: false,
};

describe("useDetailNavigation", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Mock history.pushState
    jest.spyOn(window.history, "pushState").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe("Keyboard Events", () => {
    it("calls setSelectedElement(null) when Escape key is pressed", () => {
      const setSelectedElement = jest.fn();
      render(
        <Harness {...defaultProps} setSelectedElement={setSelectedElement} />,
      );
      fireEvent.keyDown(window, { key: "Escape" });
      expect(setSelectedElement).toHaveBeenCalledWith(null);
    });

    it("calls switchElement(false, showPrivate) when ArrowLeft is pressed", () => {
      render(<Harness {...defaultProps} showPrivate={true} />);
      fireEvent.keyDown(window, { key: "ArrowLeft" });
      expect(switchElementModule.switchElement).toHaveBeenCalledWith(
        false,
        true,
        "items",
      );
    });

    it("calls switchElement(true, showPrivate) when ArrowRight is pressed", () => {
      render(<Harness {...defaultProps} showPrivate={false} />);
      fireEvent.keyDown(window, { key: "ArrowRight" });
      expect(switchElementModule.switchElement).toHaveBeenCalledWith(
        true,
        false,
        "items",
      );
    });

    it("does not call switchElement for other key presses", () => {
      render(<Harness {...defaultProps} />);
      fireEvent.keyDown(window, { key: "Enter" });
      expect(switchElementModule.switchElement).not.toHaveBeenCalled();
    });

    it("handles uppercase key names", () => {
      const setSelectedElement = jest.fn();
      render(
        <Harness {...defaultProps} setSelectedElement={setSelectedElement} />,
      );
      fireEvent.keyDown(window, { key: "ESCAPE" });
      expect(setSelectedElement).toHaveBeenCalledWith(null);
    });
  });

  describe("Touch Swipe Events", () => {
    it("handles right swipe gesture (swipe right with distance > MIN_SWIPE_DISTANCE)", () => {
      const { container } = render(
        <Harness {...defaultProps} showPrivate={true} />,
      );
      const detailviewContainer = container.querySelector(
        ".detailview__container",
      );

      if (detailviewContainer) {
        act(() => {
          fireEvent.touchStart(detailviewContainer, {
            targetTouches: [{ clientX: 100 }],
          } as unknown as TouchEventOptions);
        });
        act(() => {
          fireEvent.touchMove(detailviewContainer, {
            targetTouches: [{ clientX: 300 }],
          } as unknown as TouchEventOptions);
        });
        act(() => {
          fireEvent.touchEnd(detailviewContainer);
        });

        expect(switchElementModule.switchElement).toHaveBeenCalledWith(
          false,
          true,
          "items",
        );
      }
    });

    it("handles left swipe gesture (swipe left with distance > MIN_SWIPE_DISTANCE)", () => {
      const { container } = render(
        <Harness {...defaultProps} showPrivate={true} />,
      );
      const detailviewContainer = container.querySelector(
        ".detailview__container",
      );

      if (detailviewContainer) {
        act(() => {
          fireEvent.touchStart(detailviewContainer, {
            targetTouches: [{ clientX: 300 }],
          } as unknown as TouchEventOptions);
        });
        act(() => {
          fireEvent.touchMove(detailviewContainer, {
            targetTouches: [{ clientX: 100 }],
          } as unknown as TouchEventOptions);
        });
        act(() => {
          fireEvent.touchEnd(detailviewContainer);
        });

        expect(switchElementModule.switchElement).toHaveBeenCalledWith(
          true,
          true,
          "items",
        );
      }
    });

    it("does not call switchElement for small swipe distances", () => {
      const { container } = render(<Harness {...defaultProps} />);
      const detailviewContainer = container.querySelector(
        ".detailview__container",
      );

      if (detailviewContainer) {
        act(() => {
          fireEvent.touchStart(detailviewContainer, {
            targetTouches: [{ clientX: 100 }],
          } as unknown as TouchEventOptions);
        });
        act(() => {
          fireEvent.touchMove(detailviewContainer, {
            targetTouches: [{ clientX: 110 }],
          } as unknown as TouchEventOptions);
        });
        act(() => {
          fireEvent.touchEnd(detailviewContainer);
        });

        expect(switchElementModule.switchElement).not.toHaveBeenCalled();
      }
    });

    it("handles case when touchStart is null", () => {
      const { container } = render(<Harness {...defaultProps} />);
      const detailviewContainer = container.querySelector(
        ".detailview__container",
      );

      if (detailviewContainer) {
        act(() => {
          fireEvent.touchEnd(detailviewContainer);
        });

        expect(switchElementModule.switchElement).not.toHaveBeenCalled();
      }
    });

    it("handles case when touchEnd is null", () => {
      const { container } = render(<Harness {...defaultProps} />);
      const detailviewContainer = container.querySelector(
        ".detailview__container",
      );

      if (detailviewContainer) {
        act(() => {
          fireEvent.touchStart(detailviewContainer, {
            targetTouches: [{ clientX: 100 }],
          } as unknown as TouchEventOptions);
          fireEvent.touchEnd(detailviewContainer);
        });

        expect(switchElementModule.switchElement).not.toHaveBeenCalled();
      }
    });
  });

  describe("Swipe Throttling", () => {
    it("throttles swipe events to prevent multiple rapid calls", () => {
      jest.useFakeTimers();
      const { container } = render(<Harness {...defaultProps} />);
      const detailviewContainer = container.querySelector(
        ".detailview__container",
      );

      if (detailviewContainer) {
        // First swipe
        act(() => {
          fireEvent.touchStart(detailviewContainer, {
            targetTouches: [{ clientX: 300 }],
          } as unknown as TouchEventOptions);
        });
        act(() => {
          fireEvent.touchMove(detailviewContainer, {
            targetTouches: [{ clientX: 100 }],
          } as unknown as TouchEventOptions);
        });
        act(() => {
          fireEvent.touchEnd(detailviewContainer);
        });

        // Second swipe immediately after
        act(() => {
          fireEvent.touchStart(detailviewContainer, {
            targetTouches: [{ clientX: 300 }],
          } as unknown as TouchEventOptions);
        });
        act(() => {
          fireEvent.touchMove(detailviewContainer, {
            targetTouches: [{ clientX: 100 }],
          } as unknown as TouchEventOptions);
        });
        act(() => {
          fireEvent.touchEnd(detailviewContainer);
        });

        // Should only be called once due to throttling
        expect(switchElementModule.switchElement).toHaveBeenCalledTimes(1);

        // After timeout, swipe should work again
        act(() => {
          jest.advanceTimersByTime(500);
        });

        act(() => {
          fireEvent.touchStart(detailviewContainer, {
            targetTouches: [{ clientX: 300 }],
          } as unknown as TouchEventOptions);
        });
        act(() => {
          fireEvent.touchMove(detailviewContainer, {
            targetTouches: [{ clientX: 100 }],
          } as unknown as TouchEventOptions);
        });
        act(() => {
          fireEvent.touchEnd(detailviewContainer);
        });

        expect(switchElementModule.switchElement).toHaveBeenCalledTimes(2);
      }
      jest.useRealTimers();
    });
  });

  describe("Event Listeners", () => {
    it("adds keydown and popstate event listeners on mount", () => {
      const addEventListenerSpy = jest.spyOn(window, "addEventListener");
      render(<Harness {...defaultProps} />);
      expect(addEventListenerSpy).toHaveBeenCalledWith(
        "keydown",
        expect.any(Function),
      );
      expect(addEventListenerSpy).toHaveBeenCalledWith(
        "popstate",
        expect.any(Function),
      );
      addEventListenerSpy.mockRestore();
    });

    it("removes keydown and popstate event listeners on unmount", () => {
      const removeEventListenerSpy = jest.spyOn(window, "removeEventListener");
      const { unmount } = render(<Harness {...defaultProps} />);
      unmount();
      expect(removeEventListenerSpy).toHaveBeenCalledWith(
        "keydown",
        expect.any(Function),
      );
      expect(removeEventListenerSpy).toHaveBeenCalledWith(
        "popstate",
        expect.any(Function),
      );
      removeEventListenerSpy.mockRestore();
    });

    it("calls pushState on mount", () => {
      const pushStateSpy = jest.spyOn(window.history, "pushState");
      render(<Harness {...defaultProps} />);
      expect(pushStateSpy).toHaveBeenCalled();
      pushStateSpy.mockRestore();
    });

    it("calls setSelectedElement(null) on popstate event", () => {
      const setSelectedElement = jest.fn();
      render(
        <Harness {...defaultProps} setSelectedElement={setSelectedElement} />,
      );
      fireEvent.popState(window);
      expect(setSelectedElement).toHaveBeenCalledWith(null);
    });
  });

  describe("onSwitch and browser history", () => {
    const OptionsHarness: React.FC<{
      onSwitch: (element: { id: number | string }) => void;
      handleBrowserBack?: boolean;
      onClose?: () => void;
    }> = ({ onSwitch, handleBrowserBack, onClose = jest.fn() }) => {
      useDetailNavigation({
        page: "items",
        showPrivate: true,
        onClose,
        onSwitch,
        handleBrowserBack,
      });
      return null;
    };

    it("calls onSwitch with the element shown after an arrow key", () => {
      const next = { id: 64 };
      (switchElementModule.switchElement as jest.Mock).mockReturnValue(next);
      const onSwitch = jest.fn();
      render(<OptionsHarness onSwitch={onSwitch} />);
      fireEvent.keyDown(window, { key: "ArrowRight" });
      expect(switchElementModule.switchElement).toHaveBeenCalledWith(
        true,
        true,
        "items",
      );
      expect(onSwitch).toHaveBeenCalledWith(next);
    });

    it("leaves the history alone when handleBrowserBack is false", () => {
      const onClose = jest.fn();
      render(
        <OptionsHarness
          onSwitch={jest.fn()}
          onClose={onClose}
          handleBrowserBack={false}
        />,
      );
      expect(window.history.pushState).not.toHaveBeenCalled();
      window.dispatchEvent(new PopStateEvent("popstate"));
      expect(onClose).not.toHaveBeenCalled();
    });
  });
});
