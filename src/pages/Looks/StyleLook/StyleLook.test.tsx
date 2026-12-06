import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { StyleLook } from "./StyleLook";
import { postSuggestion } from "../lookSuggestionApi";
import { fetchUserWardrobe } from "@pages/UserWardrobe/userWardrobeApi";
import en from "@lib/languages/en/translation.json";

/** The value of a translation key, as "a.b.c" */
const translation = (key: string): unknown =>
  key
    .split(".")
    .reduce<unknown>(
      (node, part) => (node as Record<string, unknown> | undefined)?.[part],
      en,
    );

// Every call of t, to check the texts get the values they need
const mockTranslate = jest.fn(
  (key: string, options?: { count?: number; name?: string }) =>
    options?.count !== undefined ? `${key}:${options.count}` : key,
);
jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: mockTranslate }),
}));

jest.mock("@stores/authStore/authStore.js", () => ({
  authStore: { hasAccess: true, isCheckingAccess: false },
}));
jest.mock("@stores/pageStore/pageStore.js", () => ({
  pageStore: { setMenuSelected: jest.fn() },
}));
jest.mock("@stores/userStore/userStore.js", () => ({
  userStore: { id: 1, userName: "me", language: "en", gender: null },
}));
jest.mock("@stores/profileStore/profileStore", () => ({
  profileStore: { userName: "theresa", firstName: "Theresa", gender: 1 },
}));
jest.mock("@pages/UserWardrobe/userWardrobeApi", () => ({
  fetchUserWardrobe: jest.fn(() =>
    Promise.resolve([
      { id: "7", title: "Linen shirt", brand: "Arket", category: null },
      { id: "8", title: "Wide jeans", brand: null, category: null },
    ]),
  ),
}));
jest.mock("../lookSuggestionApi", () => ({
  postSuggestion: jest.fn(() => Promise.resolve({ id: "5" })),
}));
jest.mock("@hooks/useMediaUrl", () => ({
  useMediaUrl: () => ["https://example.com/item.jpg", false, false],
}));

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={["/user/theresa/style"]}>
      <Routes>
        <Route path="/user/:username/style" element={<StyleLook />} />
        <Route path="/user/:username" element={<div>profile page</div>} />
      </Routes>
    </MemoryRouter>,
  );

describe("StyleLook", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("only offers the items of the visited user, and a title", async () => {
    renderPage();
    expect(
      screen.getByRole("heading", { level: 1, name: "profile.createLookFor" }),
    ).toBeInTheDocument();
    expect(fetchUserWardrobe).toHaveBeenCalledWith("items", "theresa");
    // No photo mode, no category nor season
    expect(
      screen.queryByTestId("create-look-dropzone"),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("createLook.category")).not.toBeInTheDocument();
    expect(screen.getByTestId("style-look-submit")).toBeDisabled();
  });

  it("gives the name of the user to every text that shows it", async () => {
    renderPage();
    await screen.findByTestId("style-look-submit");
    const missing = mockTranslate.mock.calls
      .filter(([key, options]) => {
        const text = translation(key);
        return (
          typeof text === "string" &&
          text.includes("{{name}}") &&
          options?.name !== "Theresa"
        );
      })
      .map(([key]) => key);
    expect(missing).toEqual([]);
  });

  it("sends the look to the user for validation", async () => {
    renderPage();
    fireEvent.click(screen.getByTestId("create-look-add-items"));
    fireEvent.click(await screen.findByTestId("create-look-picker-item-8"));
    fireEvent.click(screen.getByTestId("create-look-picker-item-7"));
    fireEvent.click(screen.getByTestId("create-look-picker-confirm"));
    fireEvent.change(screen.getByLabelText("createLook.title"), {
      target: { value: "  Sunday walk " },
    });

    const submit = screen.getByTestId("style-look-submit");
    expect(submit).toBeEnabled();
    fireEvent.click(submit);

    await waitFor(() =>
      expect(postSuggestion).toHaveBeenCalledWith({
        userName: "theresa",
        title: "Sunday walk",
        items: [8, 7],
      }),
    );
    expect(await screen.findByText("profile page")).toBeInTheDocument();
  });
});
