import { dragCropArea, MIN_CROP_SIZE, CropArea } from "./cropArea";

const start: CropArea = { left: 0.2, top: 0.2, width: 0.5, height: 0.5 };

const expectArea = (actual: CropArea, expected: CropArea) => {
  (Object.keys(expected) as (keyof CropArea)[]).forEach((key) =>
    expect(actual[key]).toBeCloseTo(expected[key]),
  );
};

describe("dragCropArea", () => {
  it("moves the area without resizing it", () => {
    expectArea(dragCropArea(start, "move", 0.1, -0.1), {
      left: 0.3,
      top: 0.1,
      width: 0.5,
      height: 0.5,
    });
  });

  it("keeps the moved area inside the picture", () => {
    expectArea(dragCropArea(start, "move", 1, -1), {
      left: 0.5,
      top: 0,
      width: 0.5,
      height: 0.5,
    });
  });

  it("resizes from the bottom-right corner", () => {
    expectArea(dragCropArea(start, "se", 0.1, 0.2), {
      left: 0.2,
      top: 0.2,
      width: 0.6,
      height: 0.7,
    });
  });

  it("resizes from the top-left corner, keeping the opposite edges", () => {
    expectArea(dragCropArea(start, "nw", -0.1, 0.1), {
      left: 0.1,
      top: 0.3,
      width: 0.6,
      height: 0.4,
    });
  });

  it("only changes one dimension when dragging an edge", () => {
    expectArea(dragCropArea(start, "e", 0.1, 0.3), {
      left: 0.2,
      top: 0.2,
      width: 0.6,
      height: 0.5,
    });
  });

  it("never goes outside the picture or below the minimum size", () => {
    const grown = dragCropArea(start, "nw", -1, -1);
    expectArea(grown, { left: 0, top: 0, width: 0.7, height: 0.7 });

    const shrunk = dragCropArea(start, "se", -1, -1);
    expect(shrunk.width).toBeCloseTo(MIN_CROP_SIZE);
    expect(shrunk.height).toBeCloseTo(MIN_CROP_SIZE);
  });
});
