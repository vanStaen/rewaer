import { apiFetch } from "@helpers/api";

export const deletePicture = async (path, bucket) => {
  await apiFetch("/upload/", "DELETE", { path, bucket });
  return true;
};
