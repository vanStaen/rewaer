import { apiFetch } from "@helpers/api";

export const postPicture = async (file, bucket) => {
  const data = new FormData();
  data.append("file", file);
  data.append("bucket", bucket);
  const response = await apiFetch("/upload", "POST", data);
  return response.json();
};
