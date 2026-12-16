import React from "react";
import {
  render as rtlRender,
  screen,
  fireEvent,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ElementCard } from "./ElementCard";
import { Item } from "@type/itemTypes";
import { Look } from "@type/lookTypes";
import { isTouchScreen } from "@helpers/touchScreen";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: {
      language: "en",
    },
  }),
}));

jest.mock("../../pages/Items/itemsStore.ts", () => ({
  itemsStore: {
    setIsOutOfDate: jest.fn(),
    setNumberOfPrivateItem: jest.fn(),
    numberOfPrivateItem: 0,
  },
}));

jest.mock("../../pages/Looks/looksStore.ts", () => ({
  looksStore: {
    setIsOutOfDate: jest.fn(),
  },
}));

jest.mock("../../stores/userStore/userStore.js", () => ({
  userStore: {
    id: 1,
    language: "en",
    profilSettings: {},
  },
}));

jest.mock("../../pages/Items/itemApi", () => ({
  updateItem: jest.fn(() => Promise.resolve()),
  deleteItem: jest.fn(() => Promise.resolve()),
}));

jest.mock("../../pages/Looks/lookApi", () => ({
  updateLook: jest.fn(() => Promise.resolve()),
  deleteLook: jest.fn(() => Promise.resolve()),
}));

jest.mock("../../helpers/picture/getPictureUrl", () => ({
  getPictureUrl: jest.fn(),
}));

jest.mock("../LikeDislikeButton/LikeDislikeButton", () => ({
  LikeDislikeButton: ({ readOnly }: { readOnly?: boolean }) => (
    <div>{readOnly ? "LikeDislikeButton readOnly" : "LikeDislikeButton"}</div>
  ),
}));

jest.mock("../UserAvatar/UserAvatar.jsx", () => ({
  UserAvatar: () => <div>UserAvatar</div>,
}));

// Mock Image to simulate onload event
class MockImage {
  onload: (() => void) | null = null;
  onerror: ((err: any) => void) | null = null;
  src = "";

  constructor() {
    setTimeout(() => {
      if (this.onload) {
        this.onload();
      }
    }, 0);
  }
}

global.Image = MockImage as any;

jest.mock("@helpers/touchScreen", () => ({
  isTouchScreen: jest.fn(() => false),
}));

// The missing-info badge of items is a router link
const render = (ui: React.ReactElement) =>
  rtlRender(ui, { wrapper: MemoryRouter });

describe("ElementCard", () => {
  const mockShowDetailView = jest.fn();

  const mockItem: Item = {
    id: 1,
    title: "Test Item",
    brand: "Test Brand",
    category: "Test Category",
    colors: ["red", "blue"],
    pattern: "solid",
    size: "M",
    active: true,
    favorite: false,
    private: false,
    mediaId: "test-media-id",
    originalMediaId: null,
    likes: [],
    dislikes: [],
    createdAt: "2023-01-01T00:00:00.000Z",
    user: {
      id: 1,
      userName: "testuser",
    },
  };

  const mockLook: Look = {
    id: 2,
    title: "Test Look",
    category: "Test Category",
    season: "S1",
    active: true,
    favorite: false,
    private: false,
    mediaId: "test-look-media-id",
    originalMediaId: null,
    likes: [],
    dislikes: [],
    createdAt: "2023-01-01T00:00:00.000Z",
    user: {
      id: 1,
      userName: "testuser",
    },
    items: [],
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    (isTouchScreen as jest.Mock).mockReturnValue(false);
    const { getPictureUrl } =
      await import("../../helpers/picture/getPictureUrl");
    (getPictureUrl as jest.Mock).mockResolvedValue(
      "https://example.com/image.jpg",
    );
  });

  it("shows the like/dislike counts read-only on look cards", () => {
    render(
      <ElementCard
        element={mockLook}
        type="looks"
        showDetailView={mockShowDetailView}
      />,
    );
    expect(screen.getByText("LikeDislikeButton readOnly")).toBeInTheDocument();
  });

  it("renders loading spinner initially", () => {
    render(
      <ElementCard
        element={mockItem}
        type="items"
        showDetailView={mockShowDetailView}
      />,
    );
    expect(screen.getByRole("img", { hidden: true })).toBeInTheDocument(); // Spin component
  });

  it("loads and displays the image after loading", async () => {
    render(
      <ElementCard
        element={mockItem}
        type="items"
        showDetailView={mockShowDetailView}
      />,
    );

    await waitFor(() => {
      const pictureDiv = document.querySelector(".card__media");
      expect(pictureDiv).toBeInTheDocument();
    });
  });

  it("displays error message when image fails to load", async () => {
    const { getPictureUrl } =
      await import("../../helpers/picture/getPictureUrl");
    (getPictureUrl as jest.Mock).mockRejectedValue(new Error("Load failed"));

    render(
      <ElementCard
        element={mockItem}
        type="items"
        showDetailView={mockShowDetailView}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("items.pictureNotFound")).toBeInTheDocument();
    });
    expect(screen.getByText("test-media-id_t")).toBeInTheDocument();
  });

  it("calls showDetailView when clicking on active item", async () => {
    render(
      <ElementCard
        element={mockItem}
        type="items"
        showDetailView={mockShowDetailView}
      />,
    );

    await waitFor(() => {
      const pictureDiv = document.querySelector(".card__media");
      expect(pictureDiv).toBeInTheDocument();
    });

    const pictureDiv = document.querySelector(".card__media");
    if (pictureDiv) {
      fireEvent.click(pictureDiv);
    }

    expect(mockShowDetailView).toHaveBeenCalledWith(mockItem);
  });

  it("shows missing info icon when item has missing data", async () => {
    const itemWithMissingData: Item = {
      ...mockItem,
      brand: null,
      category: null,
    };

    render(
      <ElementCard
        element={itemWithMissingData}
        type="items"
        showDetailView={mockShowDetailView}
      />,
    );

    await waitFor(() => {
      const missingInfoIcon = document.querySelector(".card__missingInfo");
      expect(missingInfoIcon).toBeInTheDocument();
    });
  });

  it("links the missing info icon of an item to the quick edit page", async () => {
    render(
      <ElementCard
        element={{ ...mockItem, size: null }}
        type="items"
        showDetailView={mockShowDetailView}
      />,
    );

    const link = await screen.findByTestId("card-missing-info-link");
    expect(link).toHaveAttribute("href", "/items/quickedits");
    fireEvent.click(link);
    expect(mockShowDetailView).not.toHaveBeenCalled();
  });

  it("hides missing info icon when the showMissingInfo setting is off", async () => {
    const { userStore } = jest.requireMock(
      "../../stores/userStore/userStore.js",
    );
    userStore.profilSettings = { showMissingInfo: false };
    try {
      render(
        <ElementCard
          element={{ ...mockItem, brand: null, category: null }}
          type="items"
          showDetailView={mockShowDetailView}
        />,
      );

      await waitFor(() => {
        expect(screen.getByAltText(mockItem.title)).toBeInTheDocument();
      });
      expect(
        document.querySelector(".card__missingInfo"),
      ).not.toBeInTheDocument();
    } finally {
      userStore.profilSettings = {};
    }
  });

  it("displays archived overlay for inactive items", () => {
    const archivedItem: Item = {
      ...mockItem,
      active: false,
    };

    render(
      <ElementCard
        element={archivedItem}
        type="items"
        showDetailView={mockShowDetailView}
      />,
    );

    expect(screen.getByText("main.archived")).toBeInTheDocument();
  });

  it("applies correct CSS classes for private and favorited items", () => {
    const privateFavoritedItem: Item = {
      ...mockItem,
      private: true,
      favorite: true,
    };

    render(
      <ElementCard
        element={privateFavoritedItem}
        type="items"
        showDetailView={mockShowDetailView}
      />,
    );

    const metaDiv = document.querySelector(".card__meta");
    expect(metaDiv).toBeInTheDocument();
    // Verify badges are shown for private and favorite
    expect(
      screen.getAllByRole("img", { hidden: true, name: "eye-invisible" }),
    ).not.toHaveLength(0);
    expect(screen.getByRole("img", { hidden: true, name: "heart" }));
  });

  it("labels private elements on the picture and in the card meta", () => {
    render(
      <ElementCard
        element={{ ...mockItem, private: true }}
        type="items"
        showDetailView={mockShowDetailView}
      />,
    );

    expect(screen.getByTestId("card-private-badge")).toHaveTextContent(
      "main.private",
    );
    expect(screen.getAllByText("main.private")).toHaveLength(2);
    expect(
      screen.queryByText("LikeDislikeButton readOnly"),
    ).not.toBeInTheDocument();
  });

  it("shows why an element is private with a tap on its badge on touch screens", async () => {
    (isTouchScreen as jest.Mock).mockReturnValue(true);
    render(
      <ElementCard
        element={{ ...mockItem, private: true }}
        type="items"
        showDetailView={mockShowDetailView}
      />,
    );

    fireEvent.click(screen.getByTestId("card-private-badge"));

    expect(await screen.findByText("main.isPrivate")).toBeInTheDocument();
    expect(mockShowDetailView).not.toHaveBeenCalled();
  });

  it("opens the element with a click on the private badge with a mouse", () => {
    render(
      <ElementCard
        element={{ ...mockItem, private: true }}
        type="items"
        showDetailView={mockShowDetailView}
      />,
    );

    fireEvent.click(screen.getByTestId("card-private-badge"));

    expect(mockShowDetailView).toHaveBeenCalledTimes(1);
  });

  it("does not label public elements as private", () => {
    render(
      <ElementCard
        element={mockItem}
        type="items"
        showDetailView={mockShowDetailView}
      />,
    );

    expect(screen.queryByTestId("card-private-badge")).not.toBeInTheDocument();
    expect(screen.queryByText("main.private")).not.toBeInTheDocument();
  });

  it("does not show missing info for shared items", async () => {
    const sharedItem: Item = {
      ...mockItem,
      brand: null,
      user: {
        id: 2, // Different from userStore.id (1)
        userName: "shareduser",
      },
    };

    render(
      <ElementCard
        element={sharedItem}
        type="items"
        showDetailView={mockShowDetailView}
      />,
    );

    await waitFor(() => {
      const missingInfoIcon = document.querySelector(".card__missingInfo");
      expect(missingInfoIcon).not.toBeInTheDocument();
    });
  });

  it("handles mouse enter and leave events", async () => {
    render(
      <ElementCard
        element={mockItem}
        type="items"
        showDetailView={mockShowDetailView}
      />,
    );

    await waitFor(() => {
      const container = document.querySelector(".card");
      expect(container).toBeInTheDocument();
    });

    const container = document.querySelector(".card");
    if (container) {
      fireEvent.mouseEnter(container);
      fireEvent.mouseLeave(container);
    }

    // Test passes if no errors occur during mouse events
    expect(container).toBeInTheDocument();
  });

  it("renders correctly with a look instead of an item", async () => {
    render(
      <ElementCard
        element={mockLook}
        type="looks"
        showDetailView={mockShowDetailView}
      />,
    );

    await waitFor(() => {
      const pictureDiv = document.querySelector(".card__media");
      expect(pictureDiv).toBeInTheDocument();
    });

    expect(screen.getByText("Test Look")).toBeInTheDocument();
  });

  it("displays a patchwork of the item pictures for a look without photo", async () => {
    const { getPictureUrl } =
      await import("../../helpers/picture/getPictureUrl");
    render(
      <ElementCard
        element={{
          ...mockLook,
          mediaId: null,
          itemMediaIds: ["1/tee", "1/jeans"],
        }}
        type="looks"
        showDetailView={mockShowDetailView}
      />,
    );

    const patchwork = await screen.findByTestId("look-patchwork");
    expect(patchwork).toHaveClass("lookPatchwork--2");
    expect(screen.getAllByTestId("look-patchwork-tile")).toHaveLength(2);
    // The look itself has no picture to fetch from the looks bucket
    expect(getPictureUrl).not.toHaveBeenCalledWith(
      expect.anything(),
      "looks",
      expect.anything(),
    );
  });

  it("shows the photo first for a look with items and a photo, and toggles to the item grid", async () => {
    render(
      <ElementCard
        element={{ ...mockLook, itemMediaIds: ["1/tee", "1/jeans"] }}
        type="looks"
        showDetailView={mockShowDetailView}
      />,
    );

    await waitFor(() => {
      expect(document.querySelector(".card__image")).toBeInTheDocument();
    });
    expect(screen.queryByTestId("look-patchwork")).not.toBeInTheDocument();

    const toggle = screen.getByTestId("card-view-toggle");
    expect(toggle).toHaveAttribute("aria-label", "looks.showItemGrid");

    fireEvent.click(toggle);

    expect(screen.getByTestId("look-patchwork")).toBeInTheDocument();
    expect(document.querySelector(".card__image")).not.toBeInTheDocument();
    expect(toggle).toHaveAttribute("aria-label", "looks.showPhoto");
    // Switching view must not open the detail view
    expect(mockShowDetailView).not.toHaveBeenCalled();

    fireEvent.click(toggle);
    expect(document.querySelector(".card__image")).toBeInTheDocument();
    expect(screen.queryByTestId("look-patchwork")).not.toBeInTheDocument();
  });

  it("shows the item grid first when the showLookItemGrid setting is on", async () => {
    const { userStore } = jest.requireMock(
      "../../stores/userStore/userStore.js",
    );
    userStore.profilSettings = { showLookItemGrid: true };
    try {
      render(
        <ElementCard
          element={{ ...mockLook, itemMediaIds: ["1/tee", "1/jeans"] }}
          type="looks"
          showDetailView={mockShowDetailView}
        />,
      );

      expect(await screen.findByTestId("look-patchwork")).toBeInTheDocument();
      expect(document.querySelector(".card__image")).not.toBeInTheDocument();
      const toggle = screen.getByTestId("card-view-toggle");
      expect(toggle).toHaveAttribute("aria-label", "looks.showPhoto");

      fireEvent.click(toggle);
      await waitFor(() => {
        expect(document.querySelector(".card__image")).toBeInTheDocument();
      });
      expect(screen.queryByTestId("look-patchwork")).not.toBeInTheDocument();
    } finally {
      userStore.profilSettings = {};
    }
  });

  it("does not show the view switch for a look with a photo but no items", async () => {
    render(
      <ElementCard
        element={{ ...mockLook, itemMediaIds: [] }}
        type="looks"
        showDetailView={mockShowDetailView}
      />,
    );

    await waitFor(() => {
      expect(document.querySelector(".card__image")).toBeInTheDocument();
    });
    expect(screen.queryByTestId("card-view-toggle")).not.toBeInTheDocument();
    expect(screen.queryByTestId("look-patchwork")).not.toBeInTheDocument();
  });

  it("does not show the view switch for a look with items but no photo", async () => {
    render(
      <ElementCard
        element={{ ...mockLook, mediaId: null, itemMediaIds: ["1/tee"] }}
        type="looks"
        showDetailView={mockShowDetailView}
      />,
    );

    expect(await screen.findByTestId("look-patchwork")).toBeInTheDocument();
    expect(screen.queryByTestId("card-view-toggle")).not.toBeInTheDocument();
  });

  it("links the missing info icon of a look to the looks quick edit page", async () => {
    render(
      <ElementCard
        element={{ ...mockLook, season: null }}
        type="looks"
        showDetailView={mockShowDetailView}
      />,
    );

    const link = await screen.findByTestId("card-missing-info-link");
    expect(link).toHaveAttribute("href", "/looks/quickedits");
    fireEvent.click(link);
    expect(mockShowDetailView).not.toHaveBeenCalled();
  });

  it("shows missing info for a look without category", async () => {
    // Looks have no brand, colors or pattern: category and season are checked
    const lookWithMissingData: Look = {
      ...mockLook,
      category: null,
    };

    render(
      <ElementCard
        element={lookWithMissingData}
        type="looks"
        showDetailView={mockShowDetailView}
      />,
    );

    await waitFor(() => {
      const missingInfoIcon = document.querySelector(".card__missingInfo");
      expect(missingInfoIcon).toBeInTheDocument();
    });
  });

  it("implements lazy loading with IntersectionObserver", async () => {
    // Create a custom mock for this test to control when intersection happens
    let observerCallback: IntersectionObserverCallback;
    const mockObserve = jest.fn();
    const mockUnobserve = jest.fn();
    const mockDisconnect = jest.fn();

    const CustomIntersectionObserver = jest.fn((callback) => {
      observerCallback = callback;
      return {
        observe: mockObserve,
        unobserve: mockUnobserve,
        disconnect: mockDisconnect,
      };
    });

    // Temporarily replace the global IntersectionObserver
    const originalIO = global.IntersectionObserver;
    global.IntersectionObserver = CustomIntersectionObserver as any;

    const { getPictureUrl } =
      await import("../../helpers/picture/getPictureUrl");
    const mockGetPictureUrl = getPictureUrl as jest.Mock;
    mockGetPictureUrl.mockClear();

    const { container } = render(
      <ElementCard
        element={mockItem}
        type="items"
        showDetailView={mockShowDetailView}
      />,
    );

    // Verify IntersectionObserver was created
    expect(CustomIntersectionObserver).toHaveBeenCalledTimes(1);
    expect(CustomIntersectionObserver).toHaveBeenCalledWith(
      expect.any(Function),
      expect.objectContaining({
        rootMargin: "200px",
        threshold: 0.01,
      }),
    );

    // Verify observe was called with the card element
    expect(mockObserve).toHaveBeenCalledTimes(1);

    // Initially, the image should not have loaded yet
    expect(mockGetPictureUrl).not.toHaveBeenCalled();

    // Simulate the element becoming visible using act
    const cardElement = container.querySelector(".elementcard");
    await waitFor(() => {
      observerCallback!(
        [
          {
            isIntersecting: true,
            target: cardElement!,
            boundingClientRect: {} as DOMRectReadOnly,
            intersectionRatio: 1,
            intersectionRect: {} as DOMRectReadOnly,
            rootBounds: null,
            time: Date.now(),
          } as IntersectionObserverEntry,
        ],
        {} as IntersectionObserver,
      );
    });

    // Now the image loading should be triggered
    await waitFor(() => {
      expect(mockGetPictureUrl).toHaveBeenCalledWith(
        mockItem.mediaId,
        "items",
        "t",
      );
    });

    // Restore the original IntersectionObserver
    global.IntersectionObserver = originalIO;
  });
});
