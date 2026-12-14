import { Look } from "@type/lookTypes";

/** Information every look should have */
export const LOOK_FIELDS = ["category", "season"] as const;

export type LookField = (typeof LOOK_FIELDS)[number];

/** Translation key of the label of each field */
export const LOOK_FIELD_LABEL_KEYS: Record<LookField, string> = {
  category: "lookDetail.category",
  season: "lookDetail.season",
};

const isBlank = (value: unknown): boolean =>
  value === null ||
  value === undefined ||
  (typeof value === "string" && value.trim() === "");

/** Returns the fields the look is missing, in display order */
export const getLookMissingInfo = (
  look: Partial<Pick<Look, LookField>>,
): LookField[] => LOOK_FIELDS.filter((field) => isBlank(look[field]));

interface LooksMissingInfoOptions {
  /** Id of the logged-in user: looks shared by friends are left out */
  userId: number | string | null | undefined;
  /** Whether archived looks are included */
  displayArchived: boolean;
}

/** The looks of the user that are missing at least one of the fields */
export const getLooksMissingInfo = (
  looks: Look[],
  { userId, displayArchived }: LooksMissingInfoOptions,
): Look[] =>
  looks.filter(
    (look) =>
      !!look &&
      String(look.user?.id) === String(userId) &&
      (look.active || displayArchived) &&
      getLookMissingInfo(look).length > 0,
  );
