import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { Assistant } from "./Assistant";
import { postNewLook } from "@pages/Looks/lookApi";
import { looksStore } from "@pages/Looks/looksStore";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    i18n: { language: "en" },
    t: (key: string, options?: { count?: number; title?: string }) =>
      options?.count !== undefined
        ? `${key}:${options.count}`
        : options?.title !== undefined
          ? `${key}:${options.title}`
          : key,
  }),
}));

function mockItem(id: number, title: string, category: string | null) {
  return {
    id,
    title,
    brand: null,
    category,
    colors: [],
    pattern: null,
    mediaId: `1/${id}`,
    active: true,
    favorite: false,
    private: false,
    status: "S0",
    user: { id: 1 },
  };
}

jest.mock("@pages/Items/itemsStore", () => ({
  itemsStore: {
    items: [
      mockItem(1, "Striped tee", "I3"),
      mockItem(2, "Blue jeans", "I5"),
      mockItem(3, "Sneakers", "I1"),
      mockItem(4, "Mystery", null),
    ],
    isLoading: false,
    error: null,
    loadItems: jest.fn(),
    retryItems: jest.fn(),
  },
}));

jest.mock("@pages/Looks/looksStore", () => ({
  looksStore: {
    looks: [],
    isLoading: false,
    isOutOfDate: false,
    error: null,
    loadLooks: jest.fn(),
    retryLooks: jest.fn(),
    setIsOutOfDate: jest.fn(),
  },
}));

jest.mock("@pages/Looks/lookApi", () => ({
  postNewLook: jest.fn(() => Promise.resolve({ id: 10 })),
}));

jest.mock("@stores/authStore/authStore.js", () => ({
  authStore: { hasAccess: true, isCheckingAccess: false },
}));

jest.mock("@stores/pageStore/pageStore.js", () => ({
  pageStore: { setMenuSelected: jest.fn() },
}));

jest.mock("@stores/userStore/userStore.js", () => ({
  userStore: { id: 1, language: "en", gender: null },
}));

jest.mock("@hooks/useMediaUrl", () => ({
  useMediaUrl: (mediaId: string) => [`https://pic/${mediaId}`, false, false],
}));

jest.mock("@components/LookPatchwork/LookPatchwork", () => ({
  LookPatchwork: () => <div data-testid="patchwork" />,
}));

const renderAssistant = () =>
  render(
    <MemoryRouter>
      <Assistant />
    </MemoryRouter>,
  );

describe("Assistant", () => {
  beforeAll(() => {
    window.scroll = jest.fn();
  });
  beforeEach(() => jest.clearAllMocks());

  it("proposes a look out of the user's items", () => {
    renderAssistant();
    expect(screen.getByText("assistant.title")).toBeInTheDocument();
    const proposals = screen.getAllByTestId("assistant-proposal");
    expect(proposals).toHaveLength(1);
    expect(screen.getByText("Striped tee")).toBeInTheDocument();
    expect(screen.getByText("Blue jeans")).toBeInTheDocument();
    expect(screen.getByText("Sneakers")).toBeInTheDocument();
    // None of the items is in a look yet
    expect(screen.getByText("assistant.unusedItems:3")).toBeInTheDocument();
  });

  it("lists the items to build around with their pictures", () => {
    renderAssistant();
    fireEvent.mouseDown(screen.getByRole("combobox"));
    expect(
      document.querySelector('img[src="https://pic/1/2"]'),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Blue jeans").length).toBeGreaterThan(1);
    // Uncategorized items can't be built around
    expect(
      document.querySelector('img[src="https://pic/1/4"]'),
    ).not.toBeInTheDocument();
  });

  it("names the looks again for another season", () => {
    // One item in a look: the proposals aren't all "rediscovered" items
    const mockedLooksStore = looksStore as unknown as { looks: unknown[] };
    mockedLooksStore.looks = [{ id: 9, items: [1], active: true }];
    renderAssistant();
    const title = () =>
      (screen.getByLabelText("assistant.titleLabel") as HTMLInputElement).value;
    expect(title()).toMatch(/^assistant\.names\.casual\./);
    fireEvent.click(screen.getByText("Summer"));
    expect(title()).toMatch(/^assistant\.names\.summer\./);
    mockedLooksStore.looks = [];
  });

  it("tells about the items it can't use", () => {
    renderAssistant();
    expect(screen.getByText("assistant.uncategorized:1")).toBeInTheDocument();
  });

  it("saves a proposal as a look", async () => {
    renderAssistant();
    const input = screen.getByLabelText("assistant.titleLabel");
    // Named after its mood: none of its items is in a look yet
    expect((input as HTMLInputElement).value).toMatch(
      /^assistant\.names\.(rediscovered|casual)\.plain\./,
    );
    fireEvent.change(input, { target: { value: "Weekend" } });
    fireEvent.click(screen.getByRole("button", { name: /assistant.save/ }));
    await waitFor(() =>
      expect(postNewLook).toHaveBeenCalledWith({
        title: "Weekend",
        season: undefined,
        private: false,
        items: expect.arrayContaining([1, 2, 3]),
      }),
    );
    expect(await screen.findByText("assistant.saved")).toBeInTheDocument();
    expect(looksStore.setIsOutOfDate).toHaveBeenCalledWith(true);
  });

  it("shows another idea, or none, once a proposal is skipped", () => {
    renderAssistant();
    fireEvent.click(screen.getByRole("button", { name: /assistant.dismiss/ }));
    expect(screen.queryByTestId("assistant-proposal")).not.toBeInTheDocument();
    expect(screen.getByText("assistant.noMoreTitle")).toBeInTheDocument();
  });
});
