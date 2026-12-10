import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import i18n from "@lib/i18n";
import { LEGAL_OPERATOR, LEGAL_PAGES } from "@lib/data/legal";
import dataDe from "@lib/languages/de/translation.json";
import dataEn from "@lib/languages/en/translation.json";
import dataFr from "@lib/languages/fr/translation.json";
import { authStore } from "@stores/authStore/authStore";
import { Legal } from "./Legal";

jest.mock("@stores/authStore/authStore", () => ({
  authStore: { hasAccess: false },
}));
const mockAuth = authStore as { hasAccess: boolean };

const renderLegal = (page: "impressum" | "privacy" | "terms") =>
  render(
    <MemoryRouter>
      <Legal page={page} />
    </MemoryRouter>,
  );

describe("Legal", () => {
  beforeAll(() => {
    window.scrollTo = jest.fn();
  });

  beforeEach(async () => {
    mockAuth.hasAccess = false;
    await act(() => i18n.changeLanguage("de"));
  });

  it("shows the impressum with the operator's name and address", () => {
    renderLegal("impressum");
    expect(
      screen.getByRole("heading", { level: 1, name: "Impressum" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Angaben gemäß § 5 DDG" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText((_, element) =>
        Boolean(
          element?.tagName === "P" &&
          element.textContent?.includes(LEGAL_OPERATOR.name) &&
          element.textContent?.includes(LEGAL_OPERATOR.street),
        ),
      ),
    ).toBeInTheDocument();
  });

  it("renders the bulleted lists of a text", () => {
    renderLegal("privacy");
    expect(
      screen.getByRole("heading", { level: 1, name: "Datenschutzerklärung" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Auskunft (Art. 15 DSGVO),")).toBeInTheDocument();
  });

  it("says that only the German version is binding in other languages", async () => {
    await act(() => i18n.changeLanguage("en"));
    renderLegal("terms");
    expect(
      screen.getByRole("heading", { level: 1, name: "Terms of Service" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Only the German version is legally binding/),
    ).toBeInTheDocument();
  });

  it("links visitors to the other legal pages and back home", () => {
    renderLegal("terms");
    expect(screen.getByRole("link", { name: "Impressum" })).toHaveAttribute(
      "href",
      "/impressum",
    );
    expect(screen.getByRole("link", { name: /rewaer/ })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("switches the language from the codes next to the title", async () => {
    await act(() => i18n.changeLanguage("en"));
    renderLegal("privacy");
    expect(
      screen.getByRole("heading", { level: 1, name: "Privacy Policy" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "English" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: "Deutsch" }));
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Datenschutzerklärung",
      }),
    ).toBeInTheDocument();
  });

  it("leaves the links to the app footer once logged in", () => {
    mockAuth.hasAccess = true;
    renderLegal("terms");
    expect(
      screen.queryByRole("link", { name: "Impressum" }),
    ).not.toBeInTheDocument();
  });

  it("has the same sections in every language", () => {
    type LegalTexts = Record<
      string,
      { sections: { content: (string | string[])[] }[] }
    >;
    const shape = (data: { legal: unknown }) =>
      LEGAL_PAGES.map(({ key }) =>
        (data.legal as LegalTexts)[key].sections.map(({ content }) =>
          content.map((block) => (Array.isArray(block) ? block.length : 1)),
        ),
      );
    expect(shape(dataEn)).toEqual(shape(dataDe));
    expect(shape(dataFr)).toEqual(shape(dataDe));
  });
});
