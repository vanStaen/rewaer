import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";

import { authStore } from "@stores/authStore/authStore";
import { CONTACT_INBOX_PATH, CONTACT_PAGE_PATH } from "@lib/data/legal";
import { NEW_CONTACT_CONVERSATION_STATE } from "@pages/Inbox/contactApi";
import { LegalLinks } from "./LegalLinks";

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

const renderLinks = () =>
  render(
    <MemoryRouter>
      <LegalLinks />
    </MemoryRouter>,
  );

describe("LegalLinks", () => {
  beforeEach(() => {
    mockAuth.hasAccess = false;
  });

  it("opens a conversation with rewaer to contact us, once logged in", () => {
    mockAuth.hasAccess = true;
    renderLinks();
    expect(
      screen.getByRole("link", { name: "legal.nav.contact" }),
    ).toHaveAttribute("href", CONTACT_INBOX_PATH);
  });

  it("starts a new conversation with rewaer from the contact link", () => {
    mockAuth.hasAccess = true;
    const InboxState = () => <p>{JSON.stringify(useLocation().state)}</p>;
    render(
      <MemoryRouter>
        <Routes>
          <Route path="/" element={<LegalLinks />} />
          <Route path={CONTACT_INBOX_PATH} element={<InboxState />} />
        </Routes>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole("link", { name: "legal.nav.contact" }));
    expect(
      screen.getByText(JSON.stringify(NEW_CONTACT_CONVERSATION_STATE)),
    ).toBeInTheDocument();
  });

  it("links visitors to the legal pages and the contact page", () => {
    render(
      <MemoryRouter>
        <LegalLinks />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole("link", { name: "legal.nav.impressum" }),
    ).toHaveAttribute("href", "/impressum");
    expect(
      screen.getByRole("link", { name: "legal.nav.privacy" }),
    ).toHaveAttribute("href", "/privacy");
    expect(
      screen.getByRole("link", { name: "legal.nav.terms" }),
    ).toHaveAttribute("href", "/terms");
    expect(
      screen.getByRole("link", { name: "legal.nav.contact" }),
    ).toHaveAttribute("href", CONTACT_PAGE_PATH);
  });

  it("opens a legal text in a modal, without leaving the page", async () => {
    renderLinks();
    fireEvent.click(screen.getByRole("link", { name: "legal.nav.privacy" }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("legal.privacy.title");
    expect(
      screen.getByRole("heading", { level: 1, name: "legal.privacy.title" }),
    ).toBeInTheDocument();
  });

  it("opens the contact form in a modal for visitors", async () => {
    renderLinks();
    fireEvent.click(screen.getByRole("link", { name: "legal.nav.contact" }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("inbox.contact.title");
  });

  it("keeps the link's own page for a new tab", () => {
    renderLinks();
    fireEvent.click(screen.getByRole("link", { name: "legal.nav.terms" }), {
      ctrlKey: true,
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("leaves the contact link to the inbox once logged in", () => {
    mockAuth.hasAccess = true;
    renderLinks();
    fireEvent.click(screen.getByRole("link", { name: "legal.nav.contact" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
