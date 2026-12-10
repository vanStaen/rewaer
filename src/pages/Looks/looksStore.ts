import { action, makeObservable, observable } from "mobx";

import { ApiError, toApiError } from "@helpers/errors";
import { fetchLooks } from "./fetchLooks";
import { userStore } from "@stores/userStore/userStore.js";
import { Look } from "@type/lookTypes";

export type LooksSortOrder = "newest" | "oldest" | "titleAsc" | "titleDesc";

export class LooksStore {
  looks: Look[] = [];
  isLoading: boolean = true;
  isOutOfDate: boolean = true;
  error: ApiError | null = null;
  numberOfArchivedLook: number = 0;
  numberOfPrivateLook: number = 0;
  selectedLook: Look | null = null;
  originalScrollPosition: number | null = null;
  lastKnownScrollPosition: number | null = null;
  // Private looks are shown unless the user chose to hide them
  showPrivateLooks: boolean = !userStore.profilSettings?.hidePrivate;
  showOnlyPrivateLooks: boolean = false;
  sortOrder: LooksSortOrder = "newest";
  searchQuery: string = "";

  constructor() {
    makeObservable(this, {
      looks: observable,
      setLooks: action,
      isLoading: observable,
      setIsLoading: action,
      isOutOfDate: observable,
      setIsOutOfDate: action,
      numberOfArchivedLook: observable,
      setNumberOfArchivedLook: action,
      numberOfPrivateLook: observable,
      setNumberOfPrivateLook: action,
      showPrivateLooks: observable,
      setShowPrivateLooks: action,
      showOnlyPrivateLooks: observable,
      setShowOnlyPrivateLooks: action,
      sortOrder: observable,
      setSortOrder: action,
      searchQuery: observable,
      setSearchQuery: action,
      selectedLook: observable,
      setSelectedLook: action,
      originalScrollPosition: observable,
      setOriginalScrollPosition: action,
      lastKnownScrollPosition: observable,
      setLastKnownScrollPosition: action,
      error: observable,
      setError: action,
      patchLook: action,
      loadLooks: action,
      retryLooks: action,
    });
  }

  setLooks = (looks: Look[]): void => {
    this.looks = looks;
  };

  setIsLoading = (isLoading: boolean): void => {
    this.isLoading = isLoading;
  };

  setIsOutOfDate = (isOutOfDate: boolean): void => {
    this.isOutOfDate = isOutOfDate;
  };

  setNumberOfArchivedLook = (numberOfArchivedLook: number): void => {
    this.numberOfArchivedLook = parseInt(numberOfArchivedLook.toString());
  };

  setNumberOfPrivateLook = (numberOfPrivateLook: number): void => {
    this.numberOfPrivateLook = parseInt(numberOfPrivateLook.toString());
  };

  setError = (error: ApiError | null): void => {
    this.error = error;
  };

  setShowPrivateLooks = (showPrivateLooks: boolean): void => {
    this.showPrivateLooks = showPrivateLooks;
  };

  setShowOnlyPrivateLooks = (showOnlyPrivateLooks: boolean): void => {
    this.showOnlyPrivateLooks = showOnlyPrivateLooks;
  };

  setSortOrder = (sortOrder: LooksSortOrder): void => {
    this.sortOrder = sortOrder;
  };

  setSearchQuery = (searchQuery: string): void => {
    this.searchQuery = searchQuery;
  };

  setSelectedLook = (selectedLook: Look | null): void => {
    this.selectedLook = selectedLook;
  };

  setOriginalScrollPosition = (originalScrollPosition: number | null): void => {
    this.originalScrollPosition = originalScrollPosition;
  };

  setLastKnownScrollPosition = (lastKnownScrollPosition: number): void => {
    this.lastKnownScrollPosition = lastKnownScrollPosition;
  };

  /** Updates some fields of a look in the list, e.g. optimistically */
  patchLook = (id: number | string, changes: Partial<Look>): void => {
    this.looks = this.looks.map((look) =>
      look && look.id === id ? { ...look, ...changes } : look,
    );
  };

  loadLooks = async (): Promise<void> => {
    try {
      const looks = await fetchLooks();
      const archivedLooks = looks.filter((look) => look.active === false);
      const privateLooks = looks.filter((look) => look.private);
      this.setLooks(looks);
      this.setNumberOfArchivedLook(archivedLooks.length);
      this.setNumberOfPrivateLook(privateLooks.length);
      this.setError(null);
      this.setIsLoading(false);
      this.setIsOutOfDate(false);
      if (this.selectedLook) {
        const udpateSelectedLook = looks.filter(
          (look) => look.id === this.selectedLook!.id,
        );
        this.setSelectedLook(udpateSelectedLook[0]);
      }
    } catch (error) {
      console.error(error);
      this.setError(toApiError(error));
      this.setIsLoading(false);
    }
  };

  /** Shows the loader again and retries after an error. */
  retryLooks = (): Promise<void> => {
    this.setError(null);
    this.setIsLoading(true);
    return this.loadLooks();
  };
}

export const looksStore = new LooksStore();
