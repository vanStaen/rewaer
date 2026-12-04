import React from "react";
import {
  render,
  screen,
  fireEvent,
  within,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { Moodboard } from "./Moodboard";
import {
  deleteInspiration,
  fetchMoodboard,
  updateInspiration,
} from "./moodboardApi";
import { Inspiration } from "@type/inspirationTypes";

const mockSetMenuSelected = jest.fn();

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock("@stores/pageStore/pageStore.js", () => ({
  pageStore: { setMenuSelected: (key: string) => mockSetMenuSelected(key) },
}));
jest.mock("@stores/userStore/userStore.js", () => ({
  userStore: { language: "en" },
}));
jest.mock("@stores/authStore/authStore.js", () => ({
  authStore: { hasAccess: true, isCheckingAccess: false },
}));
jest.mock("@hooks/useMediaUrl", () => ({
  useMediaUrl: (mediaId: string) => [`https://s3/${mediaId}`, false, false],
}));
jest.mock("./moodboardApi", () => ({
  fetchMoodboard: jest.fn(),
  updateInspiration: jest.fn(),
  deleteInspiration: jest.fn(),
}));

const INSPIRATIONS: Inspiration[] = [
  {
    id: "1",
    private: false,
    source: "mine",
    mediaId: "1/a",
    category: "L5",
    season: "S1",
    text: "Linen shirt tucked in, rolled sleeves.",
    link: "https://www.example.com/summer-linen",
  },
  {
    id: "2",
    private: true,
    source: "visitors",
    mediaId: "2/b",
    category: "L2",
    season: "S2",
    uploader: { id: "2", userName: "vic" },
  },
  {
    id: "3",
    private: true,
    source: "mine",
    mediaId: "1/c",
    category: "L5",
    season: null,
  },
];

const renderMoodboard = (path = "/moodboard") =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="moodboard/" element={<Moodboard />} />
        <Route path="moodboard/add" element={<div>add page</div>} />
      </Routes>
    </MemoryRouter>,
  );

const cards = () => screen.getAllByTestId("inspiration-card");

describe("Moodboard", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (fetchMoodboard as jest.Mock).mockResolvedValue(INSPIRATIONS);
  });

  it("loads the moodboard and selects the menu entry", async () => {
    renderMoodboard();
    expect(await screen.findAllByTestId("inspiration-card")).toHaveLength(3);
    expect(screen.getByText("moodboard.yourMoodboard")).toBeInTheDocument();
    expect(screen.getByTestId("moodboard-count")).toHaveTextContent(
      "moodboard.inspirationsCount",
    );
    expect(mockSetMenuSelected).toHaveBeenCalledWith("moodboard");
    expect(
      within(cards()[0]).getByAltText("Linen shirt tucked in, rolled sleeves."),
    ).toHaveAttribute("src", "https://s3/1/a");
  });

  it("shows an empty moodboard", async () => {
    (fetchMoodboard as jest.Mock).mockResolvedValue([]);
    renderMoodboard();
    expect(
      await screen.findByText("moodboard.noInspirationYet"),
    ).toBeInTheDocument();
  });

  it("shows an error when the moodboard can't be loaded", async () => {
    (fetchMoodboard as jest.Mock).mockRejectedValue(new Error("down"));
    renderMoodboard();
    await waitFor(() =>
      expect(screen.queryByTestId("moodboard-grid")).toBeNull(),
    );
    expect(fetchMoodboard).toHaveBeenCalledTimes(1);
  });

  it("opens the add inspiration page", async () => {
    renderMoodboard();
    fireEvent.click(
      screen.getByRole("button", { name: /moodboard.addInspiration/ }),
    );
    expect(screen.getByText("add page")).toBeInTheDocument();
  });

  it("filters by who uploaded them and shows the sender", async () => {
    renderMoodboard();
    await screen.findAllByTestId("inspiration-card");
    fireEvent.click(screen.getByText("moodboard.fromMe"));
    expect(cards()).toHaveLength(2);
    fireEvent.click(screen.getByText("moodboard.fromVisitors"));
    expect(cards()).toHaveLength(1);
    expect(
      within(cards()[0]).getByRole("link", { name: "vic" }),
    ).toHaveAttribute("href", "/vic");
  });

  it("shows the tags as hashtag links, the text and the link", async () => {
    renderMoodboard();
    const [card] = await screen.findAllByTestId("inspiration-card");
    expect(within(card).getByRole("link", { name: "#Casual" })).toHaveAttribute(
      "href",
      "/moodboard?category=L5",
    );
    expect(
      within(card).getByText("Linen shirt tucked in, rolled sleeves."),
    ).toBeInTheDocument();
    const link = within(card).getByRole("link", { name: /example.com/ });
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("filters on a tag from the URL", async () => {
    renderMoodboard("/moodboard?category=L5");
    expect(await screen.findAllByTestId("inspiration-card")).toHaveLength(2);
  });

  it("filters on public or private inspirations", async () => {
    renderMoodboard();
    await screen.findAllByTestId("inspiration-card");
    expect(screen.getAllByTestId("inspiration-private")).toHaveLength(2);
    fireEvent.mouseDown(
      screen.getByRole("combobox", { name: "moodboard.visibility" }),
    );
    fireEvent.click(
      screen
        .getAllByText("moodboard.publicInspirations")
        .find((el) => el.closest(".ant-select-item-option"))!,
    );
    expect(cards()).toHaveLength(1);
  });

  it("makes an own inspiration private", async () => {
    (updateInspiration as jest.Mock).mockResolvedValue({
      ...INSPIRATIONS[0],
      private: true,
    });
    renderMoodboard();
    const [card] = await screen.findAllByTestId("inspiration-card");
    fireEvent.click(
      within(card).getByRole("button", { name: "moodboard.makePrivate" }),
    );
    expect(updateInspiration).toHaveBeenCalledWith("1", { private: true });
    expect(
      await within(card).findByTestId("inspiration-private"),
    ).toBeInTheDocument();
    // Inspirations sent by visitors stay private
    expect(
      within(cards()[1]).queryByRole("button", {
        name: /moodboard.make/,
      }),
    ).toBeNull();
  });

  it("deletes an inspiration after confirmation", async () => {
    (deleteInspiration as jest.Mock).mockResolvedValue({ success: true });
    renderMoodboard();
    const [, card] = await screen.findAllByTestId("inspiration-card");
    fireEvent.click(
      within(card).getByRole("button", { name: "moodboard.delete" }),
    );
    const popconfirm = await waitFor(() => {
      const el = document.querySelector(".ant-popconfirm");
      if (!el) throw new Error("no popconfirm");
      return el as HTMLElement;
    });
    expect(deleteInspiration).not.toHaveBeenCalled();
    fireEvent.click(
      within(popconfirm).getByRole("button", { name: "moodboard.delete" }),
    );
    await waitFor(() => expect(cards()).toHaveLength(2));
    expect(deleteInspiration).toHaveBeenCalledWith("2");
  });
});
