import { action, makeObservable, observable } from "mobx";

import { ApiError, toApiError } from "@helpers/errors";
import { fetchItems } from "./fetchItems";
import { userStore } from "@stores/userStore/userStore.js";
import { Item } from "@type/itemTypes";

export type ItemsSortOrder = "newest" | "oldest" | "titleAsc" | "titleDesc";

export class ItemsStore {
  items: Item[] = [];
  isLoading: boolean = true;
  isOutOfDate: boolean = true;
  error: ApiError | null = null;
  numberOfArchivedItem: number = 0;
  numberOfPrivateItem: number = 0;
  selectedItem: Item | null = null;
  originalScrollPosition: number | null = null;
  lastKnownScrollPosition: number | null = null;
  // Private items are shown unless the user chose to hide them
  showPrivateItems: boolean = !userStore.profilSettings?.hidePrivate;
  showOnlyPrivateItems: boolean = false;
  sortOrder: ItemsSortOrder = "newest";
  searchQuery: string = "";

  constructor() {
    makeObservable(this, {
      items: observable,
      setItems: action,
      patchItem: action,
      isLoading: observable,
      setIsLoading: action,
      isOutOfDate: observable,
      setIsOutOfDate: action,
      numberOfArchivedItem: observable,
      setNumberOfArchivedItem: action,
      numberOfPrivateItem: observable,
      setNumberOfPrivateItem: action,
      showPrivateItems: observable,
      setShowPrivateItems: action,
      showOnlyPrivateItems: observable,
      setShowOnlyPrivateItems: action,
      sortOrder: observable,
      setSortOrder: action,
      searchQuery: observable,
      setSearchQuery: action,
      error: observable,
      setError: action,
      selectedItem: observable,
      setSelectedItem: action,
      originalScrollPosition: observable,
      setOriginalScrollPosition: action,
      lastKnownScrollPosition: observable,
      setLastKnownScrollPosition: action,
      loadItems: action,
      retryItems: action,
    });
  }

  setItems = (items: Item[]): void => {
    this.items = items;
  };

  /** Locally applies saved changes to an item of the list */
  patchItem = (id: number | string, changes: Partial<Item>): void => {
    this.items = this.items.map((item) =>
      item && String(item.id) === String(id) ? { ...item, ...changes } : item,
    );
  };

  setIsLoading = (isLoading: boolean): void => {
    this.isLoading = isLoading;
  };

  setIsOutOfDate = (isOutOfDate: boolean): void => {
    this.isOutOfDate = isOutOfDate;
  };

  setNumberOfArchivedItem = (numberOfArchivedItem: number): void => {
    this.numberOfArchivedItem = parseInt(numberOfArchivedItem.toString());
  };

  setNumberOfPrivateItem = (numberOfPrivateItem: number): void => {
    this.numberOfPrivateItem = parseInt(numberOfPrivateItem.toString());
  };

  setError = (error: ApiError | null): void => {
    this.error = error;
  };

  setShowPrivateItems = (showPrivateItems: boolean): void => {
    this.showPrivateItems = showPrivateItems;
  };

  setShowOnlyPrivateItems = (showOnlyPrivateItems: boolean): void => {
    this.showOnlyPrivateItems = showOnlyPrivateItems;
  };

  setSortOrder = (sortOrder: ItemsSortOrder): void => {
    this.sortOrder = sortOrder;
  };

  setSearchQuery = (searchQuery: string): void => {
    this.searchQuery = searchQuery;
  };

  setSelectedItem = (selectedItem: Item | null): void => {
    this.selectedItem = selectedItem;
  };

  setOriginalScrollPosition = (originalScrollPosition: number | null): void => {
    this.originalScrollPosition = originalScrollPosition;
  };

  setLastKnownScrollPosition = (
    lastKnownScrollPosition: number | null,
  ): void => {
    this.lastKnownScrollPosition = lastKnownScrollPosition;
  };

  loadItems = async (): Promise<void> => {
    try {
      const items = await fetchItems();
      const archivedItems = items.filter((item) => item?.active === false);
      const privateItems = items.filter((item) => item?.private);
      this.setItems(items);
      this.setNumberOfArchivedItem(archivedItems.length);
      this.setNumberOfPrivateItem(privateItems.length);
      this.setError(null);
      this.setIsLoading(false);
      this.setIsOutOfDate(false);
      if (this.selectedItem) {
        const udpateSelectedItem = items.filter(
          (item) => item.id === this.selectedItem!.id,
        );
        this.setSelectedItem(udpateSelectedItem[0]);
      }
    } catch (error) {
      console.error(error);
      this.setError(toApiError(error));
      this.setIsLoading(false);
    }
  };

  /** Shows the loader again and retries after an error. */
  retryItems = (): Promise<void> => {
    this.setError(null);
    this.setIsLoading(true);
    return this.loadItems();
  };
}

export const itemsStore = new ItemsStore();
