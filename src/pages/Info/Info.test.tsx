import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { pageStore } from "@stores/pageStore/pageStore";
import { Info, CONTACT_EMAIL, INITIATIVES } from "./Info";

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

  it("shows a picture of clothes with an alt text", () => {
    renderInfo();
    expect(
      screen.getByRole("img", { name: "info.heroAlt" }),
    ).toBeInTheDocument();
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

  it("links to initiatives that share Rewaer's goal in a new tab", () => {
    renderInfo();
    expect(screen.getByText("info.movement.title")).toBeInTheDocument();
    const urls = screen
      .getAllByRole("link", { name: /info\.movement\.visit/ })
      .map((link) => {
        expect(link).toHaveAttribute("target", "_blank");
        expect(link).toHaveAttribute("rel", "noopener noreferrer");
        return link.getAttribute("href");
      });
    expect(urls).toEqual(INITIATIVES.map(({ url }) => url));
    expect(urls).toContain("https://www.fashionrevolution.org");
    expect(urls).toContain("https://wearme30times.com/");
  });

  it("shows the contact email as a mailto link", () => {
    renderInfo();
    expect(screen.getByRole("link", { name: CONTACT_EMAIL })).toHaveAttribute(
      "href",
      `mailto:${CONTACT_EMAIL}`,
    );
  });
});
