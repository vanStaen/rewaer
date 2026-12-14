import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { PrivacyLegal } from "./PrivacyLegal";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: "en", changeLanguage: jest.fn() },
  }),
}));

jest.mock("@stores/authStore/authStore", () => ({
  authStore: { hasAccess: true },
}));

describe("PrivacyLegal", () => {
  it("links to the privacy policy, the terms and the legal notice", () => {
    render(
      <MemoryRouter>
        <PrivacyLegal />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("heading", { name: "settings.privacyLegal" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "legal.nav.privacy" }),
    ).toHaveAttribute("href", "/privacy");
    expect(
      screen.getByRole("link", { name: "legal.nav.terms" }),
    ).toHaveAttribute("href", "/terms");
    expect(
      screen.getByRole("link", { name: "legal.nav.impressum" }),
    ).toHaveAttribute("href", "/impressum");
  });
});
