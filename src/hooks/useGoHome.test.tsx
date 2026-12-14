import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";

import { useGoHome } from "./useGoHome";

const GoHomeButtons: React.FC = () => {
  const goHome = useGoHome();
  return (
    <>
      <button onClick={() => goHome()}>push</button>
      <button onClick={() => goHome({ replace: true })}>replace</button>
    </>
  );
};

const BackButton: React.FC = () => {
  const navigate = useNavigate();
  return <button onClick={() => navigate(-1)}>back</button>;
};

const renderAt = (entries: string[]) =>
  render(
    <MemoryRouter initialEntries={entries} initialIndex={entries.length - 1}>
      <Routes>
        <Route
          path="/"
          element={
            <>
              <p>home page</p>
              <BackButton />
            </>
          }
        />
        <Route path="/previous" element={<p>previous page</p>} />
        <Route path="/looks" element={<GoHomeButtons />} />
      </Routes>
    </MemoryRouter>,
  );

describe("useGoHome", () => {
  it("shows the home page without reloading", () => {
    const hrefBefore = window.location.href;
    renderAt(["/looks"]);
    fireEvent.click(screen.getByText("push"));
    expect(screen.getByText("home page")).toBeInTheDocument();
    // The router changed the page, not the browser
    expect(window.location.href).toBe(hrefBefore);
  });

  it("adds a history entry by default: back returns to the page", () => {
    renderAt(["/previous", "/looks"]);
    fireEvent.click(screen.getByText("push"));
    fireEvent.click(screen.getByText("back"));
    expect(screen.getByText("push")).toBeInTheDocument();
  });

  it("replaces the history entry when asked: back skips the page", () => {
    renderAt(["/previous", "/looks"]);
    fireEvent.click(screen.getByText("replace"));
    expect(screen.getByText("home page")).toBeInTheDocument();
    fireEvent.click(screen.getByText("back"));
    expect(screen.getByText("previous page")).toBeInTheDocument();
  });
});
