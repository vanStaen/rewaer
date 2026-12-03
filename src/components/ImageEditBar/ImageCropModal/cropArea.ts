/** A crop area, in fractions (0-1) of the picture's width and height. */
export interface CropArea {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Which part of the crop frame is being dragged. */
export type CropDragMode =
  | "move"
  | "n"
  | "s"
  | "e"
  | "w"
  | "ne"
  | "nw"
  | "se"
  | "sw";

export const MIN_CROP_SIZE = 0.05;
export const DEFAULT_CROP_AREA: CropArea = {
  left: 0.1,
  top: 0.1,
  width: 0.8,
  height: 0.8,
};

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

/**
 * Returns the crop area after dragging part of the frame by (dx, dy),
 * both expressed in fractions of the picture size. The result always stays
 * inside the picture and is never smaller than MIN_CROP_SIZE.
 */
export const dragCropArea = (
  start: CropArea,
  mode: CropDragMode,
  dx: number,
  dy: number,
): CropArea => {
  if (mode === "move") {
    return {
      ...start,
      left: clamp(start.left + dx, 0, 1 - start.width),
      top: clamp(start.top + dy, 0, 1 - start.height),
    };
  }

  let left = start.left;
  let top = start.top;
  let right = start.left + start.width;
  let bottom = start.top + start.height;

  if (mode.includes("w")) {
    left = clamp(left + dx, 0, right - MIN_CROP_SIZE);
  }
  if (mode.includes("e")) {
    right = clamp(right + dx, left + MIN_CROP_SIZE, 1);
  }
  if (mode.includes("n")) {
    top = clamp(top + dy, 0, bottom - MIN_CROP_SIZE);
  }
  if (mode.includes("s")) {
    bottom = clamp(bottom + dy, top + MIN_CROP_SIZE, 1);
  }

  return { left, top, width: right - left, height: bottom - top };
};
