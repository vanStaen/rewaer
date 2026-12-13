import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import { usePickImage, UsePickImageOptions } from "./usePickImage";
import { ACCEPTED_IMAGE_TYPES_ATTRIBUTE } from "@helpers/picture/acceptedImageTypes";
import { pickNativeImage } from "@helpers/picture/pickNativeImage";
import type { WindowWithCapacitor } from "@type/platformTypes";

jest.mock("@helpers/picture/pickNativeImage", () => ({
  pickNativeImage: jest.fn(),
}));
const mockPickNativeImage = pickNativeImage as jest.MockedFunction<
  typeof pickNativeImage
>;

const Picker: React.FC<UsePickImageOptions & { asLabel?: boolean }> = ({
  asLabel = false,
  ...options
}) => {
  const { pickImage, inputProps } = usePickImage(options);
  return (
    <>
      <input {...inputProps} id="picker" data-testid="picker-input" />
      {asLabel ? (
        <label htmlFor="picker">Choose with label</label>
      ) : (
        <button type="button" onClick={pickImage}>
          Choose
        </button>
      )}
    </>
  );
};

const picture = () => new File(["x"], "look.png", { type: "image/png" });

/** Fires a change as the browser does: files set, then read by the handler */
const pick = (input: HTMLInputElement, files: File[]) => {
  Object.defineProperty(input, "files", {
    value: files,
    configurable: true,
  });
  // jsdom only lets a file input's value be cleared: set it as a browser
  // would after a pick, to check the hook clears it
  Object.defineProperty(input, "value", {
    value: files.length ? "C:\\fakepath\\look.png" : "",
    writable: true,
    configurable: true,
  });
  fireEvent.change(input);
};

describe("usePickImage", () => {
  it("renders a file input accepting the supported picture formats", () => {
    render(<Picker onPick={jest.fn()} />);
    const input = screen.getByTestId("picker-input");
    expect(input).toHaveAttribute("type", "file");
    expect(input).toHaveAttribute("accept", ACCEPTED_IMAGE_TYPES_ATTRIBUTE);
  });

  it("uses the given accept value, or none", () => {
    const { unmount } = render(<Picker onPick={jest.fn()} accept="image/*" />);
    expect(screen.getByTestId("picker-input")).toHaveAttribute(
      "accept",
      "image/*",
    );
    unmount();
    render(<Picker onPick={jest.fn()} accept={null} />);
    expect(screen.getByTestId("picker-input")).not.toHaveAttribute("accept");
  });

  it("opens the file dialog from pickImage", () => {
    render(<Picker onPick={jest.fn()} />);
    const input = screen.getByTestId("picker-input");
    const click = jest.spyOn(input, "click");
    fireEvent.click(screen.getByRole("button", { name: "Choose" }));
    expect(click).toHaveBeenCalledTimes(1);
  });

  it("opens the file dialog from a label pointing at the input", () => {
    render(<Picker onPick={jest.fn()} asLabel />);
    const onInputClick = jest.fn();
    screen.getByTestId("picker-input").addEventListener("click", onInputClick);
    fireEvent.click(screen.getByText("Choose with label"));
    expect(onInputClick).toHaveBeenCalledTimes(1);
  });

  it("returns the picked file and clears the input", () => {
    const onPick = jest.fn();
    render(<Picker onPick={onPick} />);
    const input = screen.getByTestId("picker-input") as HTMLInputElement;
    const file = picture();
    pick(input, [file]);
    expect(onPick).toHaveBeenCalledWith(file);
    expect(input.value).toBe("");
  });

  it("returns the same file when it is picked twice in a row", () => {
    const onPick = jest.fn();
    render(<Picker onPick={onPick} />);
    const input = screen.getByTestId("picker-input") as HTMLInputElement;
    const file = picture();
    pick(input, [file]);
    pick(input, [file]);
    expect(onPick).toHaveBeenCalledTimes(2);
    expect(onPick).toHaveBeenLastCalledWith(file);
  });

  it("does nothing when no file was picked", () => {
    const onPick = jest.fn();
    render(<Picker onPick={onPick} />);
    pick(screen.getByTestId("picker-input") as HTMLInputElement, []);
    expect(onPick).not.toHaveBeenCalled();
  });

  describe("in the native app", () => {
    const win = window as WindowWithCapacitor;

    beforeEach(() => {
      win.Capacitor = { isNativePlatform: () => true };
      mockPickNativeImage.mockReset();
    });

    afterEach(() => {
      delete win.Capacitor;
    });

    /** Clicks the input; false when the browser dialog was prevented */
    const clickInput = (input: HTMLElement) => fireEvent.click(input);

    it("opens the native picker instead of the file dialog", async () => {
      const file = picture();
      mockPickNativeImage.mockResolvedValue(file);
      const onPick = jest.fn();
      render(<Picker onPick={onPick} />);
      const opensDialog = clickInput(screen.getByTestId("picker-input"));
      expect(opensDialog).toBe(false);
      expect(mockPickNativeImage).toHaveBeenCalledTimes(1);
      await waitFor(() => expect(onPick).toHaveBeenCalledWith(file));
    });

    it("opens the native picker from pickImage", async () => {
      mockPickNativeImage.mockResolvedValue(picture());
      const onPick = jest.fn();
      render(<Picker onPick={onPick} />);
      fireEvent.click(screen.getByRole("button", { name: "Choose" }));
      await waitFor(() => expect(onPick).toHaveBeenCalledTimes(1));
    });

    it("does nothing when the user cancels", async () => {
      mockPickNativeImage.mockResolvedValue(null);
      const onPick = jest.fn();
      render(<Picker onPick={onPick} />);
      clickInput(screen.getByTestId("picker-input"));
      await waitFor(() => expect(mockPickNativeImage).toHaveBeenCalled());
      await Promise.resolve();
      expect(onPick).not.toHaveBeenCalled();
    });
  });

  it("keeps the file dialog on the web", () => {
    mockPickNativeImage.mockReset();
    render(<Picker onPick={jest.fn()} />);
    expect(fireEvent.click(screen.getByTestId("picker-input"))).toBe(true);
    expect(mockPickNativeImage).not.toHaveBeenCalled();
  });
});
