import React, { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";

import { AppErrorBoundary } from "./AppErrorBoundary";

let shouldCrash = true;

const Page: React.FC = () => {
  if (shouldCrash) {
    throw new Error("Boom");
  }
  return <p>page content</p>;
};

const fallback = (error: unknown, reset: () => void) => (
  <div>
    <p>crashed: {(error as Error).message}</p>
    <button onClick={reset}>try again</button>
  </div>
);

describe("AppErrorBoundary", () => {
  beforeEach(() => {
    shouldCrash = true;
    jest.spyOn(console, "error").mockImplementation(() => undefined);
  });

  afterEach(() => (console.error as jest.Mock).mockRestore());

  it("shows its children when nothing crashes", () => {
    shouldCrash = false;
    render(
      <AppErrorBoundary fallback={fallback}>
        <Page />
      </AppErrorBoundary>,
    );
    expect(screen.getByText("page content")).toBeInTheDocument();
  });

  it("shows the fallback instead of a blank page when a page crashes", () => {
    render(
      <AppErrorBoundary fallback={fallback}>
        <Page />
      </AppErrorBoundary>,
    );
    expect(screen.getByText("crashed: Boom")).toBeInTheDocument();
  });

  it("renders the page again on try again", () => {
    render(
      <AppErrorBoundary fallback={fallback}>
        <Page />
      </AppErrorBoundary>,
    );
    shouldCrash = false;
    fireEvent.click(screen.getByText("try again"));
    expect(screen.getByText("page content")).toBeInTheDocument();
  });

  it("renders again when the reset key changes (navigation)", () => {
    const Navigating: React.FC = () => {
      const [path, setPath] = useState("/looks");
      return (
        <>
          <button onClick={() => setPath("/items")}>navigate</button>
          <AppErrorBoundary fallback={fallback} resetKey={path}>
            <Page />
          </AppErrorBoundary>
        </>
      );
    };
    render(<Navigating />);
    expect(screen.getByText("crashed: Boom")).toBeInTheDocument();
    shouldCrash = false;
    fireEvent.click(screen.getByText("navigate"));
    expect(screen.getByText("page content")).toBeInTheDocument();
  });
});
