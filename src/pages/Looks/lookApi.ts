import { apiJson } from "@helpers/api";

/** Partially updates a look: only the fields present in `lookInput` are changed. */
export const updateLook = (
  id: number | string,
  lookInput: Record<string, unknown>,
) => apiJson(`/look/${encodeURIComponent(id)}`, "PATCH", lookInput);

export const deleteLook = (id: number | string) =>
  apiJson(`/look/${encodeURIComponent(id)}`, "DELETE");
