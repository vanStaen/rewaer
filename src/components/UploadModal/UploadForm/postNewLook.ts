import { notifyError } from "@helpers/notifyError";
import { apiJson } from "@helpers/api";
import { Look, LookInput } from "@type/lookTypes";

/** Creates a look and returns it. */
export async function postNewLook(lookInput: LookInput): Promise<Look> {
  try {
    return await apiJson<Look>("/look", "POST", lookInput);
  } catch (err) {
    notifyError(err);
    throw err;
  }
}
