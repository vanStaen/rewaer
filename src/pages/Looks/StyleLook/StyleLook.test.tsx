import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { StyleLook } from "./StyleLook";
import { postSuggestion } from "../lookSuggestionApi";
import { fetchUserWardrobe } from "@pages/UserWardrobe/userWardrobeApi";
import { getProfileInfo } from "@stores/profileStore/getProfileInfo";
import { profileStore as profileStoreModule } from "@stores/profileStore/profileStore";
import en from "@lib/languages/en/translation.json";

/** The value of a translation key, as "a.b.c" */
const translation = (key: string): unknown =>
  key
    .split(".")
    .reduce<unknown>(
      (node, part) => (node as Record<string, unknown> | undefined)?.[part],
      en,
    );

// Every call of t, to check the texts get the values they need. The texts
// given a name show it: "key:name"
const mockTranslate = jest.fn(
  (key: string, options?: { count?: number; name?: string }) =>
    options?.count !== undefined
      ? `${key}:${options.count}`
      : options?.name !== undefined
        ? `${key}:${options.name}`
        : key,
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
  profileStore: {
    id: 2,
    isLoading: false,
    userName: "theresa",
    firstName: "Theresa",
    gender: 1,
  },
}));
jest.mock("@stores/profileStore/getProfileInfo", () => ({
  getProfileInfo: jest.fn(() =>
    Promise.resolve({ userName: "theresa", firstName: "Theresa", gender: 1 }),
  ),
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

const profileStore = profileStoreModule as any;

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={["/user/theresa/style"]}>
      <Routes>
        <Route path="/user/:username/style" element={<StyleLook />} />
        <Route path="/user/:username" element={<div>profile page</div>} />
      </Routes>
    </MemoryRouter>,
  );

const heading = (name: string) => ({ level: 1, name });

describe("StyleLook", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    profileStore.userName = "theresa";
  });

  it("offers the items of the user, a title, category, season and note", () => {
    renderPage();
    expect(
      screen.getByRole("heading", heading("profile.createLookFor:Theresa")),
    ).toBeInTheDocument();
    expect(fetchUserWardrobe).toHaveBeenCalledWith("items", "theresa");
    expect(getProfileInfo).not.toHaveBeenCalled();
    // No photo mode
    expect(
      screen.queryByTestId("create-look-dropzone"),
    ).not.toBeInTheDocument();
    expect(screen.getByText("createLook.category")).toBeInTheDocument();
    expect(screen.getByText("createLook.season")).toBeInTheDocument();
    expect(screen.getByLabelText("styleLook.note:Theresa")).toBeInTheDocument();
    expect(screen.getByTestId("style-look-submit")).toBeDisabled();
  });

  it("calls the user by their first name when their profile isn't loaded", async () => {
    // e.g. the page was opened directly, or another profile was visited
    profileStore.userName = "duchess";
    renderPage();
    expect(
      await screen.findByRole(
        "heading",
        heading("profile.createLookFor:Theresa"),
      ),
    ).toBeInTheDocument();
    expect(getProfileInfo).toHaveBeenCalledWith("theresa");
  });

  it("falls back on the user name when the profile can't be loaded", async () => {
    profileStore.userName = "duchess";
    (getProfileInfo as jest.Mock).mockRejectedValueOnce(new Error("offline"));
    renderPage();
    expect(
      await screen.findByRole(
        "heading",
        heading("profile.createLookFor:theresa"),
      ),
    ).toBeInTheDocument();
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
    fireEvent.change(screen.getByLabelText("styleLook.note:Theresa"), {
      target: { value: " Perfect with your new boots " },
    });

    const submit = screen.getByTestId("style-look-submit");
    expect(submit).toBeEnabled();
    fireEvent.click(submit);

    await waitFor(() =>
      expect(postSuggestion).toHaveBeenCalledWith({
        userName: "theresa",
        title: "Sunday walk",
        items: [8, 7],
        category: null,
        season: null,
        note: "Perfect with your new boots",
      }),
    );
    expect(await screen.findByText("profile page")).toBeInTheDocument();
  });
});
