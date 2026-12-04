import dayjs from "dayjs";

import { parseDate } from "@pages/Profile/helpers/profileHelpers";

/**
 * Short date of a message: the time today, the day this year, the full
 * date before.
 */
export const formatMessageDate = (
  value: string | number | null | undefined,
  now: dayjs.Dayjs = dayjs(),
): string => {
  const date = parseDate(value);
  if (!date) return "";
  if (date.isSame(now, "day")) return date.format("HH:mm");
  if (date.isSame(now, "year")) return date.format("D MMM");
  return date.format("D MMM YYYY");
};

/** Date and time of a message, under its bubble */
export const formatMessageTime = (
  value: string | number | null | undefined,
  now: dayjs.Dayjs = dayjs(),
): string => {
  const date = parseDate(value);
  if (!date) return "";
  if (date.isSame(now, "day")) return date.format("HH:mm");
  return `${formatMessageDate(value, now)}, ${date.format("HH:mm")}`;
};
