import { Look } from "@type/lookTypes";
import { apiJson } from "@helpers/api";

/** The looks of the logged-in user. */
export const fetchLooks = (): Promise<Look[]> => apiJson<Look[]>("/look");
