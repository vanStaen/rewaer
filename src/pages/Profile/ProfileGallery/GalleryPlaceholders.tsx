import React from "react";

import "./GalleryPlaceholders.less";

/**
 * Placeholders fill the first row of the gallery, as many columns as it
 * shows. Until the columns are measured: one desktop row of looks and
 * items, and of the moodboard (wider masonry columns).
 */
export const MIN_ELEMENT_SLOTS = 4;
export const MIN_INSPIRATION_SLOTS = 3;

/** Inspirations come in any format: vary the placeholder heights */
const INSPIRATION_SHAPES = ["portrait", "square", "tall"];

/** Number of placeholders that fill `count` shown elements up to `min` */
export const getPlaceholderCount = (count: number, min: number): number =>
  Math.max(0, min - count);

interface GalleryPlaceholdersProps {
  count: number;
  variant: "element" | "inspiration";
}

/**
 * Empty, decorative cards that pad a short gallery so the page does not
 * look bare. They hold nothing, so screen readers skip them.
 */
export const GalleryPlaceholders: React.FC<GalleryPlaceholdersProps> = ({
  count,
  variant,
}) => (
  <>
    {Array.from({ length: count }, (_, index) =>
      variant === "element" ? (
        <div
          key={`placeholder-${index}`}
          className="galleryPlaceholder galleryPlaceholder--element"
          aria-hidden="true"
          data-testid="gallery-placeholder"
        >
          <div className="galleryPlaceholder__picture galleryPlaceholder__picture--element" />
          <div className="galleryPlaceholder__body">
            <span className="galleryPlaceholder__bar" />
            <span className="galleryPlaceholder__bar galleryPlaceholder__bar--short" />
          </div>
        </div>
      ) : (
        <div
          key={`placeholder-${index}`}
          className="galleryPlaceholder galleryPlaceholder--inspiration"
          aria-hidden="true"
          data-testid="gallery-placeholder"
        >
          <div
            className={`galleryPlaceholder__picture galleryPlaceholder__picture--${
              INSPIRATION_SHAPES[index % INSPIRATION_SHAPES.length]
            }`}
          />
          <div className="galleryPlaceholder__body">
            <span className="galleryPlaceholder__bar" />
          </div>
        </div>
      ),
    )}
  </>
);
