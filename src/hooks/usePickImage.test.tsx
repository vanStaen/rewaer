import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";

import { usePickImage, UsePickImageOptions } from "./usePickImage";
import { ACCEPTED_IMAGE_TYPES_ATTRIBUTE } from "@helpers/picture/acceptedImageTypes";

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
});
