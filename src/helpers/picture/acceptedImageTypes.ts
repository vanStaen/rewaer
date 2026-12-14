/** Picture formats users can upload (the server decodes them with sharp) */
export const ACCEPTED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

/** Value for the `accept` attribute of picture file inputs */
export const ACCEPTED_IMAGE_TYPES_ATTRIBUTE = ACCEPTED_IMAGE_TYPES.join(", ");

export const isAcceptedImage = (file?: File | null): file is File =>
  !!file && ACCEPTED_IMAGE_TYPES.includes(file.type);
