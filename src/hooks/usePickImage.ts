import React, { useRef } from "react";

import { ACCEPTED_IMAGE_TYPES_ATTRIBUTE } from "@helpers/picture/acceptedImageTypes";
import { pickNativeImage } from "@helpers/picture/pickNativeImage";
import { isNativeApp } from "@helpers/platform";

export interface UsePickImageOptions {
  /** Called with the picture the user picked (never on cancel) */
  onPick: (file: File) => void;
  /**
   * Value of the `accept` attribute of the file input. Defaults to the
   * formats users can upload; `null` offers every file.
   */
  accept?: string | null;
}

/** Props to spread on the `<input>` of the picker */
export interface PickImageInputProps {
  ref: React.RefObject<HTMLInputElement>;
  type: "file";
  accept?: string;
  onClick: (event: React.MouseEvent<HTMLInputElement>) => void;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}

/**
 * The one way the app lets users pick a picture from their device.
 *
 * Usage: spread `inputProps` on an `<input>` (adding its class name, test id
 * and, if it is visible to assistive technology, its label), then open the
 * picker either with `pickImage()` (from a button) or with a `<label>`
 * wrapping or pointing at that input. Drag and drop stays in the component
 * and should hand its file to the same code as `onPick`.
 *
 * Every path ends in a click on this input (`pickImage` clicks it, a label
 * forwards its click and keyboard activation to it), and every picked file
 * comes out through `onPick`. In the native app (iOS), that click opens the
 * native camera / photo library instead of the browser dialog, and the photo
 * also comes out through `onPick` as a File.
 */
export const usePickImage = ({
  onPick,
  accept = ACCEPTED_IMAGE_TYPES_ATTRIBUTE,
}: UsePickImageOptions) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const pickImage = () => inputRef.current?.click();

  const inputProps: PickImageInputProps = {
    ref: inputRef,
    type: "file",
    accept: accept ?? undefined,
    onClick: (event) => {
      if (!isNativeApp()) return;
      // No browser dialog: the native camera / photo library replaces it
      event.preventDefault();
      pickNativeImage().then((file) => {
        if (file) onPick(file);
      });
    },
    onChange: (event) => {
      const file = event.target.files?.[0];
      // Allows picking the same file again (e.g. after a failed upload)
      event.target.value = "";
      if (file) onPick(file);
    },
  };

  return { pickImage, inputProps };
};
