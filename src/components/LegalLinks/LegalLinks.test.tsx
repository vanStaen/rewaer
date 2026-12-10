import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { authStore } from "@stores/authStore/authStore";
import { CONTACT_EMAIL, CONTACT_INBOX_PATH } from "@lib/data/legal";
import { LegalLinks } from "./LegalLinks";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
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

  it("links visitors to the legal pages and our email address", () => {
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
    ).toHaveAttribute("href", `mailto:${CONTACT_EMAIL}`);
  });
});
