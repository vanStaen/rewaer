import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { pageStore } from "@stores/pageStore/pageStore";
import { authStore } from "@stores/authStore/authStore";
import {
  CONTACT_EMAIL,
  CONTACT_INBOX_PATH,
  CONTACT_PAGE_PATH,
} from "@lib/data/legal";
import { Info, CARD_PICTURES, INITIATIVES } from "./Info";

jest.mock("@stores/pageStore/pageStore", () => ({
  pageStore: { setMenuSelected: jest.fn() },
}));

jest.mock("@stores/authStore/authStore", () => ({
  authStore: { hasAccess: false },
}));
const mockAuth = authStore as { hasAccess: boolean };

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

  it("gives every card a picture, or a placeholder until it has one", () => {
    renderInfo();
    const placeholders = screen.getAllByTestId(/^info-picture-placeholder-/);
    // 4 wardrobe cards, 4 social cards and 4 initiatives
    expect(placeholders).toHaveLength(12);
    placeholders.forEach((placeholder) =>
      expect(placeholder).toHaveAttribute("aria-hidden", "true"),
    );
  });

  it("shows the picture of a card once it has one", () => {
    CARD_PICTURES["how.items"] = "items-screenshot.png";
    const { container } = renderInfo();
    expect(
      screen.queryByTestId("info-picture-placeholder-how.items"),
    ).not.toBeInTheDocument();
    expect(
      container.querySelector(
        'img.info__cardPicture[src="items-screenshot.png"]',
      ),
    ).toBeInTheDocument();
    delete CARD_PICTURES["how.items"];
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

  it("links to the conversation with rewaer once logged in", () => {
    mockAuth.hasAccess = true;
    renderInfo();
    expect(
      screen.getByRole("link", { name: "info.contact.link" }),
    ).toHaveAttribute("href", CONTACT_INBOX_PATH);
    mockAuth.hasAccess = false;
  });

  it("opens the contact form in a modal for visitors", async () => {
    renderInfo();
    const link = screen.getByRole("link", { name: "info.contact.link" });
    expect(link).toHaveAttribute("href", CONTACT_PAGE_PATH);
    fireEvent.click(link);
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });

  it("does not show the contact email", () => {
    renderInfo();
    expect(screen.queryByText(CONTACT_EMAIL)).not.toBeInTheDocument();
  });
});
