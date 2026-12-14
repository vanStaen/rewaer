import { useEffect, useState } from "react";

import { profileStore } from "@stores/profileStore/profileStore";
import { getProfileInfo } from "@stores/profileStore/getProfileInfo";

/** What a page shows of another user */
export interface ProfileOwner {
  firstName: string | null;
  gender: number | null;
}

/**
 * The user `userName`: from their profile when it is the one loaded (the
 * visitor comes from it), else asked to the server. Null while loading.
 */
export const useProfileOwner = (userName: string): ProfileOwner | null => {
  const isProfileLoaded =
    profileStore.userName === userName &&
    profileStore.id !== null &&
    !profileStore.isLoading;
  const [fetched, setFetched] = useState<{
    userName: string;
    owner: ProfileOwner;
  } | null>(null);

  useEffect(() => {
    if (isProfileLoaded || !userName) return;
    let isMounted = true;
    getProfileInfo(userName)
      .then((profile: { firstName?: string | null; gender?: number }) => {
        if (isMounted) {
          setFetched({
            userName,
            owner: {
              firstName: profile.firstName ?? null,
              gender: profile.gender ?? null,
            },
          });
        }
      })
      .catch((err: unknown) => {
        console.error(err);
        // Not found, offline…: the user name is shown instead
        if (isMounted) {
          setFetched({ userName, owner: { firstName: null, gender: null } });
        }
      });
    return () => {
      isMounted = false;
    };
  }, [userName, isProfileLoaded]);

  if (isProfileLoaded) {
    return { firstName: profileStore.firstName, gender: profileStore.gender };
  }
  return fetched?.userName === userName ? fetched.owner : null;
};

/**
 * How a page calls another user: by their first name, or their user name
 * if they have none. Empty while loading.
 */
export const useProfileName = (userName: string): string => {
  const owner = useProfileOwner(userName);
  return owner ? owner.firstName || userName : "";
};
