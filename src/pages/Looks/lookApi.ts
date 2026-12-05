import { apiJson } from "@helpers/api";
import { notifyError } from "@helpers/notifyError";
import { Look, LookInput } from "@type/lookTypes";

/** Partially updates a look: only the fields present in `lookInput` are changed. */
export const updateLook = (
  id: number | string,
  lookInput: Record<string, unknown>,
) => apiJson(`/look/${encodeURIComponent(id)}`, "PATCH", lookInput);

export const deleteLook = (id: number | string) =>
  apiJson(`/look/${encodeURIComponent(id)}`, "DELETE");

/** Creates a look and returns it. */
export async function postNewLook(lookInput: LookInput): Promise<Look> {
  try {
    return await apiJson<Look>("/look", "POST", lookInput);
  } catch (err) {
    notifyError(err);
    throw err;
  }
}
