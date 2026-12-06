// The maintenance mode: while it is on, the app is offline for everybody
// but the admin.

export const MAINTENANCE_MESSAGE_MAX_LENGTH = 500;

export const MAINTENANCE_OFF = Object.freeze({
  enabled: false,
  message: "",
  since: null,
});

/** The stored state, or the "off" state when it is missing or broken */
export const parseMaintenance = (raw) => {
  try {
    const value = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!value || typeof value !== "object") return { ...MAINTENANCE_OFF };
    return {
      enabled: value.enabled === true,
      message: typeof value.message === "string" ? value.message : "",
      since: value.enabled === true && value.since ? value.since : null,
    };
  } catch {
    return { ...MAINTENANCE_OFF };
  }
};

/**
 * Validates what the admin sends ({ enabled, message }) and returns the new
 * state. `since` keeps the time the mode was turned on, when it already was.
 */
export const buildMaintenance = (input, current, now = new Date()) => {
  if (typeof input?.enabled !== "boolean") {
    throw new Error("enabled must be true or false");
  }
  const message =
    input.message === undefined || input.message === null
      ? current.message
      : input.message;
  if (typeof message !== "string") {
    throw new Error("message must be a text");
  }
  const trimmed = message.trim();
  if (trimmed.length > MAINTENANCE_MESSAGE_MAX_LENGTH) {
    throw new Error(
      `The message is too long (${MAINTENANCE_MESSAGE_MAX_LENGTH} characters at most)`,
    );
  }
  return {
    enabled: input.enabled,
    message: trimmed,
    since: input.enabled
      ? current.enabled && current.since
        ? current.since
        : now.toISOString()
      : null,
  };
};
