import React from "react";
import {
  render,
  screen,
  fireEvent,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { SearchPage } from "./SearchPage";
import { postSearch, SearchResults } from "./postSearch";
import { postSearchMore } from "./postSearchMore";
import { userStore } from "../../stores/userStore/userStore";
import { useKeyboardOpen } from "../../hooks/useKeyboardOpen";

jest.mock("./postSearch", () => ({
  ...jest.requireActual("./postSearch"),
  postSearch: jest.fn(),
}));
jest.mock("./postSearchMore");
jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options ? `${key} ${JSON.stringify(options)}` : key,
  }),
}));
jest.mock("../../stores/userStore/userStore", () => ({
  userStore: { id: 7, language: "en", gender: null, profilSettings: {} },
}));
jest.mock("../../stores/pageStore/pageStore", () => ({
  pageStore: { setMenuSelected: jest.fn() },
}));
jest.mock("../../hooks/useKeyboardOpen", () => ({
  useKeyboardOpen: jest.fn(() => false),
}));
jest.mock("../../hooks/useMediaUrl", () => ({
  useMediaUrl: () => [null, false, false],
}));

const mockPostSearch = postSearch as jest.MockedFunction<typeof postSearch>;
const mockPostSearchMore = postSearchMore as jest.MockedFunction<
  typeof postSearchMore
>;

const results: SearchResults = {
  count: 5,
  users: [
    {
      id: 1,
      userName: "redsonja",
      firstName: "Sonja",
      lastName: "Red",
      avatar: "avatar.jpg",
    },
  ],
  items: [
    {
      id: 2,
      title: "Red shoes",
      brand: "Brand",
      mediaId: "item.jpg",
      colors: [],
      user: { id: 7, userName: "me" },
    },
    {
      id: 3,
      title: "Red dress",
      mediaId: "dress.jpg",
      colors: [],
      user: { id: 1, userName: "redsonja" },
    },
  ],
  inspirations: [],
  looks: [
    {
      id: 4,
      title: "Red look",
      mediaId: "look.jpg",
      items: [2],
      user: { id: 7, userName: "me" },
    },
    {
      id: 5,
      title: "Red party",
      mediaId: null,
      items: [],
      user: { id: 1, userName: "redsonja" },
    },
  ],
};

const renderPage = (url = "/search") =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <SearchPage />
    </MemoryRouter>,
  );

const typeQuery = (value: string) =>
  fireEvent.change(screen.getByPlaceholderText("search.placeholder"), {
    target: { value },
  });

describe("SearchPage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPostSearch.mockResolvedValue(results);
    mockPostSearchMore.mockResolvedValue(results);
  });

  it("shows a hint before searching", () => {
    renderPage();
    expect(screen.getByText("search.startTyping")).toBeInTheDocument();
    expect(mockPostSearch).not.toHaveBeenCalled();
  });

  it("searches as you type", async () => {
    renderPage();
    typeQuery("red");
    await waitFor(() => expect(mockPostSearch).toHaveBeenCalledWith("red"));
    expect(
      await screen.findByRole("tab", { name: /search.all/ }),
    ).toHaveTextContent("5");
  });

  it("runs the full search with the query of the URL", async () => {
    renderPage("/search?q=red");
    await waitFor(() => expect(mockPostSearchMore).toHaveBeenCalledWith("red"));
    expect(screen.getByPlaceholderText("search.placeholder")).toHaveValue(
      "red",
    );
  });

  it("runs the full search on Enter", async () => {
    renderPage();
    const input = screen.getByPlaceholderText("search.placeholder");
    fireEvent.change(input, { target: { value: "red" } });
    fireEvent.keyDown(input, { key: "Enter", code: "Enter", keyCode: 13 });
    await waitFor(() => expect(mockPostSearchMore).toHaveBeenCalledWith("red"));
  });

  it("links users to their profile", async () => {
    renderPage("/search?q=red");
    const user = await screen.findByTestId("search-user");
    expect(user).toHaveAttribute("href", "/user/redsonja");
  });

  it("links own items and looks to their detail view", async () => {
    renderPage("/search?q=red");
    const items = await screen.findAllByTestId("search-item");
    expect(items[0]).toHaveAttribute("href", "/item/2");
    const looks = screen.getAllByTestId("search-look");
    expect(looks[0]).toHaveAttribute("href", "/look/4");
  });

  it("links items and looks of other users to the viewer of their owner", async () => {
    renderPage("/search?q=red");
    const items = await screen.findAllByTestId("search-item");
    expect(items[1]).toHaveAttribute("href", "/user/redsonja?item=3");
    expect(
      within(items[1]).getByText('search.by {"userName":"redsonja"}'),
    ).toBeInTheDocument();
    const looks = screen.getAllByTestId("search-look");
    expect(looks[1]).toHaveAttribute("href", "/user/redsonja?look=5");
  });

  describe("inspirations", () => {
    const inspirations = [
      {
        id: 8,
        text: "Summer mood",
        mediaId: "7/a",
        private: true,
        user: { id: 7, userName: "me" },
        matchedTags: ["Red shoes"],
        matchedComment: null,
      },
      {
        id: 9,
        text: null,
        mediaId: "1/b",
        private: false,
        user: { id: 1, userName: "redsonja" },
        matchedTags: [],
        matchedComment: "Love this red",
      },
    ];

    beforeEach(() => {
      mockPostSearchMore.mockResolvedValue({
        ...results,
        count: 7,
        inspirations,
      });
    });

    afterEach(() => {
      (userStore as { profilSettings: object }).profilSettings = {};
    });

    it("link to the viewer of the moodboard or of their owner", async () => {
      renderPage("/search?q=red");
      const [own, other] = await screen.findAllByTestId("search-inspiration");
      expect(own).toHaveAttribute("href", "/moodboard?inspiration=8");
      expect(within(own).getByText("search.private")).toBeInTheDocument();
      expect(other).toHaveAttribute("href", "/user/redsonja?inspiration=9");
    });

    it("show the tag or comment they were found by", async () => {
      renderPage("/search?q=red");
      const [own, other] = await screen.findAllByTestId("search-inspiration");
      expect(own).toHaveTextContent("Summer mood");
      expect(own).toHaveTextContent("Red shoes");
      expect(other).toHaveTextContent("search.inspiration");
      expect(other).toHaveTextContent("Love this red");
    });

    it("have their own filter", async () => {
      renderPage("/search?q=red");
      fireEvent.click(
        await screen.findByRole("tab", { name: /search.inspirations/ }),
      );
      expect(screen.getAllByTestId("search-inspiration")).toHaveLength(2);
      expect(screen.queryByTestId("search-item")).not.toBeInTheDocument();
    });

    it("leave out one's own when the moodboard is hidden", async () => {
      (userStore as { profilSettings: object }).profilSettings = {
        hideMoodboard: true,
      };
      renderPage("/search?q=red");
      const found = await screen.findAllByTestId("search-inspiration");
      expect(found).toHaveLength(1);
      expect(found[0]).toHaveAttribute("href", "/user/redsonja?inspiration=9");
    });
  });

  it("filters the results by type", async () => {
    renderPage("/search?q=red");
    await screen.findByTestId("search-user");
    fireEvent.click(screen.getByRole("tab", { name: /search.items/ }));
    expect(screen.queryByTestId("search-user")).not.toBeInTheDocument();
    expect(screen.queryByTestId("search-look")).not.toBeInTheDocument();
    expect(screen.getAllByTestId("search-item")).toHaveLength(2);
  });

  it("highlights the matches", async () => {
    renderPage("/search?q=red");
    await screen.findByTestId("search-user");
    const marks = document.querySelectorAll("mark.search__highlight");
    expect(marks.length).toBeGreaterThan(0);
    expect(marks[0]).toHaveTextContent(/red/i);
  });

  it("does not break on regex characters", async () => {
    mockPostSearchMore.mockResolvedValue({
      ...results,
      count: 1,
      users: [],
      looks: [],
      items: [{ ...results.items[0], title: "Shirt (blue" }],
    });
    renderPage("/search?q=(blue");
    expect(await screen.findByText("(blue")).toBeInTheDocument();
  });

  it("shows a message when nothing is found", async () => {
    mockPostSearchMore.mockResolvedValue({
      count: 0,
      users: [],
      items: [],
      looks: [],
      inspirations: [],
    });
    renderPage("/search?q=zzz");
    expect(await screen.findByTestId("search-no-results")).toHaveTextContent(
      'search.noResults {"query":"zzz"}',
    );
  });

  it("shows an error when the search fails", async () => {
    mockPostSearchMore.mockRejectedValue(new Error("Status 500"));
    jest.spyOn(console, "error").mockImplementation(() => {});
    renderPage("/search?q=red");
    expect(await screen.findByText("search.error")).toBeInTheDocument();
  });

  it("clears the results when the input is emptied", async () => {
    renderPage();
    typeQuery("red");
    await screen.findByTestId("search-user");
    typeQuery("");
    expect(screen.getByText("search.startTyping")).toBeInTheDocument();
    expect(screen.queryByTestId("search-user")).not.toBeInTheDocument();
  });

  it("keeps the place in the results when the keyboard closes", async () => {
    const scrollTo = jest.spyOn(window, "scrollTo").mockImplementation();
    const mockKeyboardOpen = useKeyboardOpen as jest.Mock;
    mockKeyboardOpen.mockReturnValue(true);
    const page = (
      <MemoryRouter initialEntries={["/search?q=red"]}>
        <SearchPage />
      </MemoryRouter>
    );
    const { container, rerender } = render(page);
    await screen.findByTestId("search-user");
    const content = container.querySelector(".search__content") as HTMLElement;
    fireEvent.scroll(content, { target: { scrollTop: 240 } });
    expect(scrollTo).not.toHaveBeenCalled();

    mockKeyboardOpen.mockReturnValue(false);
    fireEvent.change(screen.getByPlaceholderText("search.placeholder"), {
      target: { value: "red " },
    });
    rerender(page);
    expect(scrollTo).toHaveBeenCalledWith(0, 240);
  });

  it("only shows the answer of the latest search", async () => {
    let resolveFirst: (value: SearchResults) => void = () => {};
    mockPostSearch
      .mockImplementationOnce(
        () => new Promise((resolve) => (resolveFirst = resolve)),
      )
      .mockResolvedValueOnce({
        ...results,
        count: 0,
        users: [],
        items: [],
        looks: [],
        inspirations: [],
      });
    renderPage();
    typeQuery("r");
    await waitFor(() => expect(mockPostSearch).toHaveBeenCalledTimes(1));
    typeQuery("rz");
    await screen.findByTestId("search-no-results");
    resolveFirst(results);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.getByTestId("search-no-results")).toBeInTheDocument();
  });
});
