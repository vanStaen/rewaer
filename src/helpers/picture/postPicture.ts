import { apiErrorFromResponse, apiFetch, isOk } from "@helpers/api";
import { ApiError } from "@helpers/errors";

/** Largest picture the server accepts (server/api/controller/uploadController.js) */
export const MAX_PICTURE_SIZE_IN_BYTES = 10 * 1024 * 1024;

/**
 * Uploads a picture to a bucket and returns its path. Throws an ApiError
 * whose `code` says why it failed (e.g. "fileTooLarge", "unsupportedFormat"),
 * so that notifyError can tell the user.
 */
export const postPicture = async (
  file: File,
  bucket: string,
): Promise<{ path: string }> => {
  // Refused by the server anyway: don't send it
  if (file.size > MAX_PICTURE_SIZE_IN_BYTES) {
    throw new ApiError(
      "unknown",
      "The picture is larger than 10 MB",
      undefined,
      "fileTooLarge",
    );
  }
  const data = new FormData();
  data.append("file", file);
  data.append("bucket", bucket);
  const response = await apiFetch("/upload", "POST", data);
  if (!isOk(response)) {
    throw await apiErrorFromResponse(response);
  }
  const body: { path?: unknown } | null = await response
    .json()
    .catch(() => null);
  if (typeof body?.path !== "string" || !body.path) {
    throw new ApiError(
      "server",
      "The server did not return the uploaded picture",
      response.status,
      "storageFailed",
    );
  }
  return { path: body.path };
};
