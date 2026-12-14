import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { authStore } from "@stores/authStore/authStore";
import { CONTACT_INBOX_PATH, CONTACT_PAGE_PATH } from "@lib/data/legal";
import { ContactLink } from "./ContactLink";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: "en", changeLanguage: jest.fn() },
  }),
}));

jest.mock("@stores/authStore/authStore", () => ({
  authStore: { hasAccess: false },
}));
const mockAuth = authStore as { hasAccess: boolean };

const renderLink = () =>
  render(
    <MemoryRouter>
      <ContactLink className="custom">Contact</ContactLink>
    </MemoryRouter>,
  );

describe("ContactLink", () => {
  beforeEach(() => {
    mockAuth.hasAccess = false;
  });

  it("links to the conversation with rewaer once logged in", () => {
    mockAuth.hasAccess = true;
    renderLink();
    const link = screen.getByRole("link", { name: "Contact" });
    expect(link).toHaveAttribute("href", CONTACT_INBOX_PATH);
    expect(link).toHaveClass("custom");
    fireEvent.click(link);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens the contact form in a modal for visitors", async () => {
    renderLink();
    const link = screen.getByRole("link", { name: "Contact" });
    expect(link).toHaveAttribute("href", CONTACT_PAGE_PATH);
    fireEvent.click(link);
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("inbox.contact.title");
  });

  it("keeps the contact page for a new tab", () => {
    renderLink();
    fireEvent.click(screen.getByRole("link", { name: "Contact" }), {
      metaKey: true,
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
