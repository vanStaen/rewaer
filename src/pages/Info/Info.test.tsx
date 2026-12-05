import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { pageStore } from "@stores/pageStore/pageStore";
import { Info, CONTACT_EMAIL } from "./Info";

jest.mock("@stores/pageStore/pageStore", () => ({
  pageStore: { setMenuSelected: jest.fn() },
}));

const renderInfo = () =>
  render(
    <MemoryRouter>
      <Info />
    </MemoryRouter>,
  );

describe("Info", () => {
  it("selects the info entry of the menu", () => {
    renderInfo();
    expect(pageStore.setMenuSelected).toHaveBeenCalledWith("info");
  });

  it("explains the principle, the wardrobe and the social features", () => {
    renderInfo();
    expect(
      screen.getByRole("heading", { level: 1, name: "info.title" }),
    ).toBeInTheDocument();
    expect(screen.getByText("info.principle")).toBeInTheDocument();
    expect(screen.getByText("info.how.items.title")).toBeInTheDocument();
    expect(screen.getByText("info.how.looks.title")).toBeInTheDocument();
    expect(screen.getByText("info.social.share.title")).toBeInTheDocument();
    expect(screen.getByText("info.social.inspire.title")).toBeInTheDocument();
  });

  it("marks styling friends as coming soon", () => {
    renderInfo();
    expect(screen.getAllByText("info.comingSoon")).toHaveLength(1);
  });

  it("links to the wardrobe pages", () => {
    renderInfo();
    expect(
      screen.getByRole("link", { name: /info\.how\.items\.link/ }),
    ).toHaveAttribute("href", "/items");
    expect(
      screen.getByRole("link", { name: /info\.how\.moodboard\.link/ }),
    ).toHaveAttribute("href", "/moodboard");
  });

  it("shows the contact email as a mailto link", () => {
    renderInfo();
    expect(screen.getByRole("link", { name: CONTACT_EMAIL })).toHaveAttribute(
      "href",
      `mailto:${CONTACT_EMAIL}`,
    );
  });
});
