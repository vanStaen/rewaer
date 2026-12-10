import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { CONTACT_EMAIL } from "@lib/data/legal";
import { LegalLinks } from "./LegalLinks";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

describe("LegalLinks", () => {
  it("links to the impressum, the privacy policy and the terms", () => {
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
