import React from "react";
import { render, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";

import { ApiError } from "@helpers/errors";

import { ImageEditBar } from "./ImageEditBar";
import {
  pictureRotate,
  pictureFlip,
  pictureRemoveBackground,
  pictureCrop,
  pictureWhiteBalance,
} from "./pictureTransform";
import { updateLook } from "../../pages/Looks/lookApi";
import { updateItem } from "../../pages/Items/itemApi";
import * as imageEditHandlers from "./imageEditHandlers";
import { postPicture } from "@helpers/picture/postPicture";
import { looksStore } from "../../pages/Looks/looksStore";
import { itemsStore } from "../../pages/Items/itemsStore";

// Mock dependencies BEFORE importing component
jest.mock("./pictureTransform", () => ({
  pictureRotate: jest.fn(),
  pictureFlip: jest.fn(),
  pictureCrop: jest.fn(),
  pictureRemoveBackground: jest.fn(),
  pictureWhiteBalance: jest.fn(),
}));
jest.mock("../../hooks/useMediaUrl", () => ({
  useMediaUrl: () => ["https://example.com/picture.png", false, false],
}));
jest.mock("../../pages/Looks/lookApi", () => ({
  updateLook: jest.fn(),
}));
jest.mock("../../pages/Items/itemApi", () => ({
  updateItem: jest.fn(),
}));
jest.mock("../../helpers/picture/postPicture", () => ({
  postPicture: jest.fn(),
}));
jest.mock("../../pages/Looks/looksStore", () => ({
  looksStore: {
    selectedLook: {
      id: 1,
      mediaId: "look-media-123",
      originalMediaId: "look-original-media-000",
    },
    setIsOutOfDate: jest.fn(),
  },
}));
jest.mock("../../pages/Items/itemsStore", () => ({
  itemsStore: {
    selectedItem: {
      id: 2,
      mediaId: "item-media-456",
      originalMediaId: "item-original-media-000",
    },
    setIsOutOfDate: jest.fn(),
  },
}));

describe("ImageEditBar", () => {
  const mockLookElement = {
    id: 1,
    mediaId: "look-media-123",
    originalMediaId: "look-original-media-000",
  };
  const mockItemElement = {
    id: 2,
    mediaId: "item-media-456",
    originalMediaId: "item-original-media-000",
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (pictureRotate as jest.Mock).mockResolvedValue("new-media-id-rotated");
    (pictureFlip as jest.Mock).mockResolvedValue("new-media-id-flipped");
    (updateLook as jest.Mock).mockResolvedValue(undefined);
    (updateItem as jest.Mock).mockResolvedValue(undefined);
    (postPicture as jest.Mock).mockResolvedValue({
      path: "new-uploaded-media-id",
    });
  });

  describe("rendering", () => {
    it("should render all edit buttons for looks", () => {
      const { container } = render(
        <ImageEditBar page="looks" selectedElement={mockLookElement} />,
      );

      const items = container.querySelectorAll(
        ".imageEditBar__imageEditBarItem",
      );
      expect(items.length).toBe(7); // flip, mirror, rotate, crop, white balance, restore, upload
    });

    it("should render all edit buttons for items", () => {
      const { container } = render(
        <ImageEditBar page="items" selectedElement={mockItemElement} />,
      );

      const items = container.querySelectorAll(
        ".imageEditBar__imageEditBarItem",
      );
      expect(items.length).toBe(8); // + remove background (items only)
    });

    it("should not render edit buttons when error is true", () => {
      const { container } = render(
        <ImageEditBar
          page="looks"
          error={true}
          selectedElement={mockLookElement}
        />,
      );

      const items = container.querySelectorAll(
        ".imageEditBar__imageEditBarItem",
      );
      expect(items.length).toBe(1); // only upload button
    });

    it("hides flip, mirror, rotate and replace for an inspiration", () => {
      const { container, queryByLabelText } = render(
        <ImageEditBar
          page="moodboard"
          selectedElement={mockLookElement}
          hideTransforms
          replaceOnlyOnError
        />,
      );

      const items = container.querySelectorAll(
        ".imageEditBar__imageEditBarItem",
      );
      expect(items.length).toBe(3); // crop, white balance, restore
      expect(queryByLabelText("Crop")).toBeInTheDocument();
      expect(container.querySelector("input[type=file]")).toBeNull();
    });

    it("only offers to replace a broken inspiration picture", () => {
      const { container } = render(
        <ImageEditBar
          page="moodboard"
          error
          selectedElement={mockLookElement}
          hideTransforms
          replaceOnlyOnError
        />,
      );

      const items = container.querySelectorAll(
        ".imageEditBar__imageEditBarItem",
      );
      expect(items.length).toBe(1);
      expect(container.querySelector("input[type=file]")).toBeInTheDocument();
    });

    it("should show loading icon when loading prop is true", () => {
      const { container } = render(
        <ImageEditBar
          page="looks"
          loading={true}
          selectedElement={mockLookElement}
        />,
      );

      const loadingIcons = container.querySelectorAll(".anticon-loading");
      expect(loadingIcons.length).toBeGreaterThan(0);
    });
  });

  describe("rotate functionality", () => {
    it("should rotate look image when rotate button is clicked", async () => {
      const { container } = render(
        <ImageEditBar page="looks" selectedElement={mockLookElement} />,
      );

      const items = container.querySelectorAll(
        ".imageEditBar__imageEditBarItem",
      );
      const rotateButton = items[2]; // Third button is rotate

      fireEvent.click(rotateButton);

      await waitFor(() => {
        expect(pictureRotate).toHaveBeenCalledWith(
          "look-media-123",
          "looks",
          1,
        );
        expect(updateLook).toHaveBeenCalledWith(1, {
          mediaId: "new-media-id-rotated",
        });
        expect(looksStore.setIsOutOfDate).toHaveBeenCalledWith(true);
      });
    });

    it("should rotate item image when rotate button is clicked", async () => {
      const { container } = render(
        <ImageEditBar page="items" selectedElement={mockItemElement} />,
      );

      const items = container.querySelectorAll(
        ".imageEditBar__imageEditBarItem",
      );
      const rotateButton = items[2];

      fireEvent.click(rotateButton);

      await waitFor(() => {
        expect(pictureRotate).toHaveBeenCalledWith(
          "item-media-456",
          "items",
          1,
        );
        expect(updateItem).toHaveBeenCalledWith(2, {
          mediaId: "new-media-id-rotated",
        });
        expect(itemsStore.setIsOutOfDate).toHaveBeenCalledWith(true);
      });
    });

    it("should handle rotate error gracefully", async () => {
      const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation();
      (pictureRotate as jest.Mock).mockRejectedValue(
        new Error("Rotate failed"),
      );

      const { container } = render(
        <ImageEditBar page="looks" selectedElement={mockLookElement} />,
      );

      const items = container.querySelectorAll(
        ".imageEditBar__imageEditBarItem",
      );
      const rotateButton = items[2];

      fireEvent.click(rotateButton);

      await waitFor(() => {
        expect(consoleErrorSpy).toHaveBeenCalledWith(expect.any(Error));
      });

      consoleErrorSpy.mockRestore();
    });
  });

  describe("flip functionality", () => {
    it("should flip look image when flip button is clicked", async () => {
      const { container } = render(
        <ImageEditBar page="looks" selectedElement={mockLookElement} />,
      );

      const items = container.querySelectorAll(
        ".imageEditBar__imageEditBarItem",
      );
      const flipButton = items[0]; // First button is flip

      fireEvent.click(flipButton);

      await waitFor(() => {
        expect(pictureFlip).toHaveBeenCalledWith(
          "look-media-123",
          "looks",
          true,
        );
        expect(updateLook).toHaveBeenCalledWith(1, {
          mediaId: "new-media-id-flipped",
        });
        expect(looksStore.setIsOutOfDate).toHaveBeenCalledWith(true);
      });
    });

    it("should mirror item image when mirror button is clicked", async () => {
      const { container } = render(
        <ImageEditBar page="items" selectedElement={mockItemElement} />,
      );

      const items = container.querySelectorAll(
        ".imageEditBar__imageEditBarItem",
      );
      const mirrorButton = items[1]; // Second button is mirror

      fireEvent.click(mirrorButton);

      await waitFor(() => {
        expect(pictureFlip).toHaveBeenCalledWith(
          "item-media-456",
          "items",
          false,
        );
        expect(updateItem).toHaveBeenCalledWith(2, {
          mediaId: "new-media-id-flipped",
        });
        expect(itemsStore.setIsOutOfDate).toHaveBeenCalledWith(true);
      });
    });
  });

  describe("restore functionality", () => {
    it("should restore look image to original when restore button is clicked", async () => {
      const { container } = render(
        <ImageEditBar page="looks" selectedElement={mockLookElement} />,
      );

      const items = container.querySelectorAll(
        ".imageEditBar__imageEditBarItem",
      );
      const restoreButton = items[5]; // Sixth button is restore

      fireEvent.click(restoreButton);

      await waitFor(() => {
        expect(updateLook).toHaveBeenCalledWith(1, {
          mediaId: "look-original-media-000",
        });
        expect(looksStore.setIsOutOfDate).toHaveBeenCalledWith(true);
      });
    });

    it("should restore item image to original when restore button is clicked", async () => {
      const { container } = render(
        <ImageEditBar page="items" selectedElement={mockItemElement} />,
      );

      const items = container.querySelectorAll(
        ".imageEditBar__imageEditBarItem",
      );
      const restoreButton = items[6]; // Seventh button is restore (items)

      fireEvent.click(restoreButton);

      await waitFor(() => {
        expect(updateItem).toHaveBeenCalledWith(2, {
          mediaId: "item-original-media-000",
        });
        expect(itemsStore.setIsOutOfDate).toHaveBeenCalledWith(true);
      });
    });

    it("should not restore when mediaId already equals originalMediaId", async () => {
      const restoreSpy = jest.spyOn(imageEditHandlers, "restoreHandler");
      const elementAtOriginal = {
        id: 1,
        mediaId: "same-media-id",
        originalMediaId: "same-media-id",
      };
      const { container } = render(
        <ImageEditBar page="looks" selectedElement={elementAtOriginal} />,
      );

      const items = container.querySelectorAll(
        ".imageEditBar__imageEditBarItem",
      );
      // Should only have 5 buttons (flip, mirror, rotate, crop, white balance, upload) - NO restore button
      expect(items.length).toBe(6);

      await waitFor(() => {
        expect(restoreSpy).not.toHaveBeenCalled();
        expect(updateLook).not.toHaveBeenCalled();
      });
      restoreSpy.mockRestore();
    });
  });

  describe("crop functionality", () => {
    it("should open the crop modal and crop the image with the selected area", async () => {
      (pictureCrop as jest.Mock).mockResolvedValue("new-media-id-cropped");
      const { getByLabelText, findByText, queryByText } = render(
        <ImageEditBar page="items" selectedElement={mockItemElement} />,
      );

      fireEvent.click(getByLabelText("Crop"));
      const cropButton = await findByText("main.crop");
      await waitFor(() => expect(cropButton.closest("button")).toBeEnabled());
      fireEvent.click(cropButton);

      await waitFor(() => {
        expect(pictureCrop).toHaveBeenCalledWith(
          "item-media-456",
          "items",
          0.1,
          0.1,
          0.8,
          0.8,
        );
        expect(updateItem).toHaveBeenCalledWith(2, {
          mediaId: "new-media-id-cropped",
        });
        expect(itemsStore.setIsOutOfDate).toHaveBeenCalledWith(true);
      });
      await waitFor(() => expect(queryByText("main.cropTitle")).toBeNull());
    });

    it("should close the crop modal without cropping on cancel", async () => {
      const { getByLabelText, findByText, queryByText } = render(
        <ImageEditBar page="looks" selectedElement={mockLookElement} />,
      );

      fireEvent.click(getByLabelText("Crop"));
      fireEvent.click(await findByText("main.cancel"));

      await waitFor(() => expect(queryByText("main.cropTitle")).toBeNull());
      expect(pictureCrop).not.toHaveBeenCalled();
    });
  });

  describe("white balance functionality", () => {
    it("should adjust the white balance of a look image", async () => {
      (pictureWhiteBalance as jest.Mock).mockResolvedValue(
        "new-media-id-balanced",
      );
      const { getByLabelText } = render(
        <ImageEditBar page="looks" selectedElement={mockLookElement} />,
      );

      fireEvent.click(getByLabelText("Auto white balance"));

      await waitFor(() => {
        expect(pictureWhiteBalance).toHaveBeenCalledWith(
          "look-media-123",
          "looks",
        );
        expect(updateLook).toHaveBeenCalledWith(1, {
          mediaId: "new-media-id-balanced",
        });
        expect(looksStore.setIsOutOfDate).toHaveBeenCalledWith(true);
      });
    });

    it("should not update the item when the white balance fails", async () => {
      const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation();
      (pictureWhiteBalance as jest.Mock).mockRejectedValue(
        new Error("White balance failed"),
      );
      const { getByLabelText } = render(
        <ImageEditBar page="items" selectedElement={mockItemElement} />,
      );

      fireEvent.click(getByLabelText("Auto white balance"));

      await waitFor(() => {
        expect(consoleErrorSpy).toHaveBeenCalledWith(expect.any(Error));
      });
      expect(updateItem).not.toHaveBeenCalled();
      consoleErrorSpy.mockRestore();
    });
  });

  describe("remove background functionality", () => {
    it("should remove the background of an item image", async () => {
      (pictureRemoveBackground as jest.Mock).mockResolvedValue(
        "new-media-id-transparent",
      );
      const { getByLabelText } = render(
        <ImageEditBar page="items" selectedElement={mockItemElement} />,
      );

      fireEvent.click(getByLabelText("Remove background"));

      await waitFor(() => {
        expect(pictureRemoveBackground).toHaveBeenCalledWith(
          "item-media-456",
          "items",
        );
        expect(updateItem).toHaveBeenCalledWith(2, {
          mediaId: "new-media-id-transparent",
        });
        expect(itemsStore.setIsOutOfDate).toHaveBeenCalledWith(true);
      });
    });

    it("should not offer background removal for looks", () => {
      const { queryByLabelText } = render(
        <ImageEditBar page="looks" selectedElement={mockLookElement} />,
      );
      expect(queryByLabelText("Remove background")).toBeNull();
    });
  });

  describe("file upload functionality", () => {
    it("should upload and replace look image when file is selected", async () => {
      const { container } = render(
        <ImageEditBar page="looks" selectedElement={mockLookElement} />,
      );

      const file = new File(["test"], "test.jpg", { type: "image/jpeg" });
      const fileInput = container.querySelector("#file") as HTMLInputElement;

      fireEvent.change(fileInput, { target: { files: [file] } });

      await waitFor(() => {
        expect(postPicture).toHaveBeenCalledWith(file, "looks");
        expect(updateLook).toHaveBeenCalledWith(1, {
          mediaId: "new-uploaded-media-id",
          replaceOriginal: true,
        });
        expect(looksStore.setIsOutOfDate).toHaveBeenCalledWith(true);
      });
    });

    it("should upload and replace item image when file is selected", async () => {
      const { container } = render(
        <ImageEditBar page="items" selectedElement={mockItemElement} />,
      );

      const file = new File(["test"], "test.png", { type: "image/png" });
      const fileInput = container.querySelector("#file") as HTMLInputElement;

      fireEvent.change(fileInput, { target: { files: [file] } });

      await waitFor(() => {
        expect(postPicture).toHaveBeenCalledWith(file, "items");
        expect(updateItem).toHaveBeenCalledWith(2, {
          mediaId: "new-uploaded-media-id",
          replaceOriginal: true,
        });
        expect(itemsStore.setIsOutOfDate).toHaveBeenCalledWith(true);
      });
    });

    it("should handle upload error gracefully", async () => {
      const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation();
      (postPicture as jest.Mock).mockRejectedValue(new Error("Upload failed"));

      const { container } = render(
        <ImageEditBar page="looks" selectedElement={mockLookElement} />,
      );

      const file = new File(["test"], "test.jpg", { type: "image/jpeg" });
      const fileInput = container.querySelector("#file") as HTMLInputElement;

      fireEvent.change(fileInput, { target: { files: [file] } });

      await waitFor(() => {
        expect(consoleErrorSpy).toHaveBeenCalledWith(expect.any(Error));
      });

      consoleErrorSpy.mockRestore();
    });

    it("should not save the element when the upload fails", async () => {
      const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation();
      (postPicture as jest.Mock).mockRejectedValue(
        new ApiError("unknown", "Wrong format", 415, "unsupportedFormat"),
      );

      const { container } = render(
        <ImageEditBar page="looks" selectedElement={mockLookElement} />,
      );

      const file = new File(["test"], "test.jpg", { type: "image/jpeg" });
      const fileInput = container.querySelector("#file") as HTMLInputElement;

      fireEvent.change(fileInput, { target: { files: [file] } });

      await waitFor(() => {
        expect(consoleErrorSpy).toHaveBeenCalledWith(expect.any(Error));
      });
      expect(updateLook).not.toHaveBeenCalled();
      consoleErrorSpy.mockRestore();
    });

    it("should not upload when no file is selected", async () => {
      const { container } = render(
        <ImageEditBar page="looks" selectedElement={mockLookElement} />,
      );

      const fileInput = container.querySelector("#file") as HTMLInputElement;

      fireEvent.change(fileInput, { target: { files: [] } });

      await waitFor(() => {
        expect(postPicture).not.toHaveBeenCalled();
      });
    });
  });

  describe("loading state", () => {
    it("should prevent multiple simultaneous rotate operations", async () => {
      const { container } = render(
        <ImageEditBar page="looks" selectedElement={mockLookElement} />,
      );

      const items = container.querySelectorAll(
        ".imageEditBar__imageEditBarItem",
      );
      const rotateButton = items[2];

      // Click multiple times quickly
      fireEvent.click(rotateButton);
      fireEvent.click(rotateButton);
      fireEvent.click(rotateButton);

      await waitFor(() => {
        expect(pictureRotate).toHaveBeenCalledTimes(1);
      });
    });

    it("should prevent multiple simultaneous flip operations", async () => {
      const { container } = render(
        <ImageEditBar page="looks" selectedElement={mockLookElement} />,
      );

      const items = container.querySelectorAll(
        ".imageEditBar__imageEditBarItem",
      );
      const flipButton = items[0];

      // Click multiple times quickly
      fireEvent.click(flipButton);
      fireEvent.click(flipButton);
      fireEvent.click(flipButton);

      await waitFor(() => {
        expect(pictureFlip).toHaveBeenCalledTimes(1);
      });
    });
  });
});
