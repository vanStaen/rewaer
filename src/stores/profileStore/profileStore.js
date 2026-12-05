import { action, makeObservable, observable, runInAction } from "mobx";

import { toApiError } from "@helpers/errors";
import { userStore } from "@stores/userStore/userStore.js";
import { getProfileElements, getProfileInfo } from "./getProfileInfo.js";

/** The kinds of elements a profile shows a page at a time */
export const PROFILE_ELEMENT_KINDS = ["looks", "items"];

/** Number of profiles kept to be shown at once when visited again */
export const PROFILE_CACHE_SIZE = 20;

/** Most looks or items the API sends at once */
export const PROFILE_ELEMENTS_MAX_LIMIT = 200;

const COUNT_KEY = { looks: "looksCount", items: "itemsCount" };

const noElements = () => ({ looks: false, items: false });
const noErrors = () => ({ looks: null, items: null });

/** Appends the elements not in the list yet (a page may overlap) */
const appendNew = (list, elements) => {
  const ids = new Set(list.map((element) => String(element.id)));
  return [
    ...list,
    ...elements.filter((element) => !ids.has(String(element.id))),
  ];
};

export class ProfileStore {
  isLoading = true;
  error = null;
  id = null;
  userName = null;
  avatar = null;
  firstName = null;
  lastName = null;
  gender = null;
  friends = [];
  followers = [];
  followed = [];
  /** The looks and items loaded so far: the first pages */
  items = null;
  looks = null;
  /** Total number of looks and items the profile shows */
  itemsCount = 0;
  looksCount = 0;
  /** More looks or items are being loaded */
  elementsLoading = noElements();
  elementsError = noErrors();
  lastActive = null;
  profilSettings = null;
  filterIsPopingUp = false;

  /** The profiles last shown, by viewer and user name (not observable) */
  cache = new Map();
  /** Increases with each profile request: answers to older ones are dropped */
  requestId = 0;
  /** The request loading more elements of each kind */
  elementsRequest = { looks: 0, items: 0 };
  /** The profile request under way: { key, promise } */
  pendingProfile = null;

  constructor() {
    makeObservable(this, {
      isLoading: observable,
      error: observable,
      id: observable,
      userName: observable,
      avatar: observable,
      firstName: observable,
      lastName: observable,
      gender: observable,
      friends: observable,
      followers: observable,
      followed: observable,
      lastActive: observable,
      profilSettings: observable,
      items: observable,
      looks: observable,
      itemsCount: observable,
      looksCount: observable,
      elementsLoading: observable,
      elementsError: observable,
      filterIsPopingUp: observable,
      setIsLoading: action,
      setError: action,
      setUserName: action,
      setLooks: action,
      setItems: action,
      setFilterIsPopingUp: action,
      applyProfile: action,
    });
  }

  setIsLoading = (isLoading) => {
    this.isLoading = isLoading;
  };

  setError = (error) => {
    this.error = error;
  };

  setUserName = (userName) => {
    this.userName = userName;
  };

  setItems = (items) => {
    this.items = items;
  };

  setLooks = (looks) => {
    this.looks = looks;
  };

  setFilterIsPopingUp = (filterIsPopingUp) => {
    this.filterIsPopingUp = filterIsPopingUp;
  };

  /** Shows a profile, as the API sends it, all at once */
  applyProfile = (profile) => {
    this.id = parseInt(profile.id);
    this.userName = profile.userName ?? this.userName;
    this.avatar = profile.avatar;
    this.firstName = profile.firstName;
    this.lastName = profile.lastName;
    this.gender = profile.gender;
    this.friends = profile.friends ?? [];
    this.followers = profile.followers ?? [];
    this.followed = profile.followed ?? [];
    this.looks = profile.looks ?? [];
    this.items = profile.items ?? [];
    this.looksCount = profile.looksCount ?? this.looks.length;
    this.itemsCount = profile.itemsCount ?? this.items.length;
    this.lastActive = profile.lastActive;
    this.profilSettings = JSON.parse(profile.profilSettings || "null");
    this.elementsLoading = noElements();
    this.elementsError = noErrors();
    this.elementsRequest = { looks: 0, items: 0 };
  };

  /** The profiles another viewer saw are never shown */
  cacheKey = (userName) => `${userStore.id ?? ""}:${userName}`;

  remember = (userName, profile) => {
    const key = this.cacheKey(userName);
    this.cache.delete(key);
    this.cache.set(key, profile);
    if (this.cache.size > PROFILE_CACHE_SIZE) {
      this.cache.delete(this.cache.keys().next().value);
    }
  };

  /**
   * Loads the profile of `userName`. A profile shown before is shown again at
   * once, and refreshed in the background. Otherwise, `loader` shows the
   * loading state until the profile is there. When refreshing the profile
   * shown, as many looks and items as already loaded are loaded again.
   */
  fetchProfileData = (userName, loader = true) => {
    if (!userName) return Promise.resolve();
    // The page asks again for the profile it is loading: one request is
    // enough. A refresh (loader off, e.g. after an action) always asks.
    const key = this.cacheKey(userName);
    if (loader && this.pendingProfile?.key === key) {
      return this.pendingProfile.promise;
    }
    const promise = this.loadProfile(userName, loader);
    this.pendingProfile = { key, promise };
    promise.finally(() => {
      if (this.pendingProfile?.promise === promise) this.pendingProfile = null;
    });
    return promise;
  };

  loadProfile = async (userName, loader) => {
    const request = ++this.requestId;
    const isShown = userName === this.userName && this.id !== null;
    const cached = isShown ? null : this.cache.get(this.cacheKey(userName));
    const wanted = {
      looks: isShown ? (this.looks?.length ?? 0) : 0,
      items: isShown ? (this.items?.length ?? 0) : 0,
    };
    runInAction(() => {
      this.userName = userName;
      if (cached) {
        this.applyProfile(cached);
        this.isLoading = false;
        this.error = null;
      } else if (loader && !isShown) {
        this.isLoading = true;
        this.error = null;
      }
    });
    try {
      const profile = await getProfileInfo(userName);
      // Load again the looks and items shown beyond the first page
      const more = await Promise.all(
        PROFILE_ELEMENT_KINDS.map((kind) => {
          const loaded = profile[kind]?.length ?? 0;
          const missing =
            Math.min(wanted[kind], profile[COUNT_KEY[kind]] ?? 0) - loaded;
          return missing > 0
            ? getProfileElements(userName, kind, loaded, missing).then(
                (page) => page.elements ?? [],
              )
            : [];
        }),
      );
      if (request !== this.requestId) return;
      PROFILE_ELEMENT_KINDS.forEach((kind, index) => {
        profile[kind] = appendNew(profile[kind] ?? [], more[index]);
      });
      this.remember(userName, profile);
      runInAction(() => {
        this.applyProfile(profile);
        this.isLoading = false;
        this.error = null;
      });
    } catch (error) {
      if (request !== this.requestId) return;
      console.error(error);
      const apiError = toApiError(error);
      // A profile still shown from before stays, unless it is gone
      if (this.isLoading || apiError.kind === "notFound") {
        this.cache.delete(this.cacheKey(userName));
        this.setError(apiError);
      }
    }
  };

  /**
   * Loads the looks or items (`kind`) of the profile shown until `upTo` of
   * them are there (or all of them).
   */
  loadElements = async (kind, upTo) => {
    const loaded = this[kind]?.length ?? 0;
    const missing = Math.min(upTo, this[COUNT_KEY[kind]]) - loaded;
    if (missing <= 0 || this.elementsLoading[kind] || !this.userName) return;
    const request = this.requestId;
    const elementsRequest = ++this.elementsRequest[kind];
    runInAction(() => {
      this.elementsLoading[kind] = true;
      this.elementsError[kind] = null;
    });
    try {
      // The API sends a limited number of elements at once
      const target = loaded + missing;
      let count = loaded;
      while (count < target) {
        const page = await getProfileElements(
          this.userName,
          kind,
          count,
          Math.min(target - count, PROFILE_ELEMENTS_MAX_LIMIT),
        );
        if (request !== this.requestId) return;
        const elements = page.elements ?? [];
        runInAction(() => {
          this[kind] = appendNew(this[kind] ?? [], elements);
          this[COUNT_KEY[kind]] = page.total ?? this[COUNT_KEY[kind]];
        });
        if (elements.length === 0) break;
        count += elements.length;
      }
    } catch (error) {
      console.error(error);
      if (request === this.requestId) {
        runInAction(() => {
          this.elementsError[kind] = toApiError(error);
        });
      }
    } finally {
      if (elementsRequest === this.elementsRequest[kind]) {
        runInAction(() => {
          this.elementsLoading[kind] = false;
        });
      }
    }
  };
}

export const profileStore = new ProfileStore();
