import { notification } from "antd";
import i18n from "i18next";

import {
  errorCodeTranslationKey,
  errorTranslationKeys,
  toApiError,
} from "./errors";

type NotificationApi = Pick<typeof notification, "error">;

/**
 * Title and text telling the user why something failed. `reason` is the
 * text of the precise reason the server gave (e.g. "The picture is larger
 * than 10 MB"), when it gave a known one.
 */
export const getErrorMessages = (
  error: unknown,
): { title: string; description: string; reason?: string } => {
  const apiError = toApiError(error);
  const keys = errorTranslationKeys(apiError.kind);
  const reasonKey = apiError.code && errorCodeTranslationKey(apiError.code);
  return {
    title: i18n.t(keys.title),
    description: i18n.t(keys.description),
    ...(reasonKey && i18n.exists(reasonKey) && { reason: i18n.t(reasonKey) }),
  };
};

/**
 * Shows a notification telling the user why something failed
 * (no internet, not authorized, server error, ...).
 * `context` is an optional sentence saying what failed (e.g. "The look could
 * not be saved."); it is then used as title. `api` is the notification
 * instance to use (e.g. from App.useApp()), the static one by default.
 */
export const notifyError = (
  error: unknown,
  context?: string,
  api: NotificationApi = notification,
): void => {
  const { title, description, reason } = getErrorMessages(error);
  api.error({
    message: context ?? title,
    description: reason ?? (context ? `${title}: ${description}` : description),
    placement: "bottomRight",
  });
};
