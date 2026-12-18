import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { pageStore } from "@stores/pageStore/pageStore";
import { authStore } from "@stores/authStore/authStore.js";
import { isNativeApp } from "@helpers/platform";
import { Help, FAQ_SECTIONS } from "./Help";

jest.mock("@stores/pageStore/pageStore", () => ({
  pageStore: { setMenuSelected: jest.fn() },
}));
jest.mock("@stores/authStore/authStore.js", () => ({
  authStore: { hasAccess: true },
}));
jest.mock("@helpers/platform", () => ({
  isNativeApp: jest.fn(() => false),
  isNativeBuild: jest.fn(() => false),
}));
jest.mock("mobx-react", () => ({
  observer: (comp: unknown) => comp,
}));

const renderHelp = () =>
  render(
    <MemoryRouter>
      <Help />
    </MemoryRouter>,
  );

describe("Help", () => {
  beforeEach(() => {
    (authStore as { hasAccess: boolean }).hasAccess = true;
    (isNativeApp as jest.Mock).mockReturnValue(false);
  });

  it("selects the help entry of the menu", () => {
    renderHelp();
    expect(pageStore.setMenuSelected).toHaveBeenCalledWith("help");
  });

  it("shows a heading and a quick link for every section", () => {
    renderHelp();
    expect(
      screen.getByRole("heading", { level: 1, name: "help.title" }),
    ).toBeInTheDocument();
    FAQ_SECTIONS.forEach(({ key }) => {
      expect(
        screen.getByRole("heading", {
          level: 2,
          name: `help.sections.${key}.title`,
        }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: `help.sections.${key}.title` }),
      ).toHaveAttribute("href", `#help-${key}`);
    });
  });

  it("reveals the answer when a question is opened", () => {
    renderHelp();
    expect(
      screen.queryByText("help.sections.account.password.a"),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("help.sections.account.password.q"));
    expect(
      screen.getByText("help.sections.account.password.a"),
    ).toBeInTheDocument();
  });

  it("sends logged-in users to their conversation with rewaer", () => {
    renderHelp();
    expect(
      screen.getByRole("link", { name: "help.contact.button" }),
    ).toHaveAttribute("href", "/inbox/rewaer");
  });

  it("sends visitors to the contact form", () => {
    (authStore as { hasAccess: boolean }).hasAccess = false;
    renderHelp();
    expect(
      screen.getByRole("link", { name: "help.contact.button" }),
    ).toHaveAttribute("href", "/contact");
  });

  it("explains how to install the web app in a browser", () => {
    renderHelp();
    expect(
      screen.getByText("help.sections.start.install.q"),
    ).toBeInTheDocument();
  });

  it("hides the install question in the iPhone app", () => {
    (isNativeApp as jest.Mock).mockReturnValue(true);
    renderHelp();
    expect(
      screen.queryByText("help.sections.start.install.q"),
    ).not.toBeInTheDocument();
    expect(screen.getByText("help.sections.start.what.q")).toBeInTheDocument();
  });
});
