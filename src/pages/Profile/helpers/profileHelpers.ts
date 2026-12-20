import dayjs from "dayjs";

type Id = number | string | null | undefined;

interface WithId {
  id: Id;
}

interface PendingRequest {
  friendId: Id;
}

interface ReceivedRequest {
  userId: Id;
}

/** Profile settings a user chose (see settings page) */
export interface ProfilSettings {
  showLastSeenOnline?: boolean;
  hideProfilToStrangers?: boolean;
  showLastName?: boolean;
  /** Only friends may send the user inspirations */
  inspirationsFromFriendsOnly?: boolean;
  /** Only friends may create looks for the user */
  looksFromFriendsOnly?: boolean;
  /** The profile only shows the looks with a picture */
  profileLooksWithPictureOnly?: boolean;
}

export interface Relationship {
  isFriend: boolean;
  isPending: boolean;
  /** The user of the displayed profile sent a friend request to me */
  hasRequestedMe: boolean;
  isFollowed: boolean;
}

const sameId = (a: Id, b: Id): boolean =>
  a !== null && a !== undefined && b !== null && b !== undefined
    ? String(a) === String(b)
    : false;

/** How the logged-in user relates to the user of the displayed profile */
export const getRelationship = (
  profileId: Id,
  me: {
    friends?: WithId[] | null;
    friendsPending?: PendingRequest[] | null;
    friendRequests?: ReceivedRequest[] | null;
    followed?: WithId[] | null;
  },
): Relationship => ({
  isFriend: (me.friends ?? []).some((friend) => sameId(friend.id, profileId)),
  isPending: (me.friendsPending ?? []).some((pending) =>
    sameId(pending.friendId, profileId),
  ),
  hasRequestedMe: (me.friendRequests ?? []).some((request) =>
    sameId(request.userId, profileId),
  ),
  isFollowed: (me.followed ?? []).some((user) => sameId(user.id, profileId)),
});

/** First name, plus last name if the user chose to show it */
export const getDisplayName = (profile: {
  userName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  showLastName?: boolean;
}): string => {
  const parts = [
    profile.firstName,
    profile.showLastName ? profile.lastName : null,
  ].filter((part): part is string => Boolean(part && part.trim()));
  return parts.length ? parts.join(" ") : (profile.userName ?? "");
};

/**
 * The backend sends dates either as a timestamp (in ms, possibly as a
 * string) or as an ISO string. Returns null when it can't be parsed.
 */
export const parseDate = (
  value: string | number | null | undefined,
): dayjs.Dayjs | null => {
  if (value === null || value === undefined || value === "") return null;
  const asNumber = Number(value);
  const date = Number.isFinite(asNumber) ? dayjs(asNumber) : dayjs(value);
  return date.isValid() ? date : null;
};
