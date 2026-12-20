import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { useIsStandalonePage } from "./useIsStandalonePage";

const Probe = () => (
  <p>{useIsStandalonePage() ? "standalone" : "with menu bar"}</p>
);

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Probe />
    </MemoryRouter>,
  );

describe("useIsStandalonePage", () => {
  it("is true on the email verification page", () => {
    renderAt("/emailverify/code-123");
    expect(screen.getByText("standalone")).toBeInTheDocument();
  });

  it("is true on the password reset page", () => {
    renderAt("/recoverpwd/key-123");
    expect(screen.getByText("standalone")).toBeInTheDocument();
  });

  it("is false on the other pages", () => {
    renderAt("/looks");
    expect(screen.getByText("with menu bar")).toBeInTheDocument();
  });
});
