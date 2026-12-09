import React, { useEffect } from "react";
import { observer } from "mobx-react";
import { Spin } from "antd";
import { useTranslation } from "react-i18next";

import { itemsStore } from "./itemsStore";
import { authStore } from "@stores/authStore/authStore.js";
import { userStore } from "@stores/userStore/userStore.js";
import { pageStore } from "@stores/pageStore/pageStore.js";
import { ItemDetail } from "./ItemDetail/ItemDetail";
import { ItemList } from "./ItemList/ItemList";
import { Banner } from "@components/Banner/Banner";
import { ErrorState } from "@components/ErrorState/ErrorState";
import { ElementHeader } from "@components/ElementHeader/ElementHeader";
import { ElementToolbar } from "@components/ElementToolbar/ElementToolbar";
import { getVisibleItems } from "./helpers/getVisibleItems";
import { getItemsMissingInfo } from "./helpers/getMissingInfo";
import { ITEMS_QUICK_EDIT_PATH } from "@helpers/routes";
import { useRoutedElement } from "@hooks/useRoutedElement";
import { NotFound } from "@pages/NotFound/NotFound";

import "./Items.less";

// TODO: on navigate back (browser), restore scroll position

export const Items: React.FC = observer(() => {
  const { t } = useTranslation();
  // /item/:id shows the detail view of the item, /items the item list
  const { id, isResolving } = useRoutedElement({
    elements: itemsStore.items,
    isLoading: itemsStore.isLoading,
    isOutOfDate: itemsStore.isOutOfDate,
    setSelected: itemsStore.setSelectedItem,
  });

  useEffect(() => {
    itemsStore.loadItems();
    pageStore.setMenuSelected("items");
    if (userStore.profilSettings) {
      itemsStore.setShowPrivateItems(userStore.profilSettings.displayPrivate);
    }
  }, [itemsStore.isOutOfDate, userStore.profilSettings]);

  useEffect(() => {
    if (authStore.hasAccess === false && !authStore.isCheckingAccess) {
      window.location.href = "../";
    }
  }, [authStore.hasAccess]);

  useEffect(() => {
    if (!itemsStore.selectedItem) {
      window.scroll({
        top: itemsStore.originalScrollPosition ?? 0,
        left: 0,
        behavior: "smooth",
      });
    } else {
      window.scroll({
        top: 0,
        left: 0,
        behavior: "smooth",
      });
    }
  }, [itemsStore.selectedItem]);

  const visibleItems = getVisibleItems(itemsStore.items, {
    showPrivate: itemsStore.showPrivateItems,
    showOnlyPrivate: itemsStore.showOnlyPrivateItems,
    displayArchived: userStore.profilSettings?.displayArchived ?? false,
    sortOrder: itemsStore.sortOrder,
  });

  // The banner only shows up when some items need to be completed
  const missingInfoCount = getItemsMissingInfo(itemsStore.items, {
    userId: userStore.id,
    displayArchived: userStore.profilSettings?.displayArchived ?? false,
  }).length;

  return (
    <div className="items__main">
      {itemsStore.error !== null ? (
        <ErrorState error={itemsStore.error} onRetry={itemsStore.retryItems} />
      ) : itemsStore.isLoading || userStore.isLoading ? (
        <div className="spinner">
          <Spin size="large" />
        </div>
      ) : itemsStore.selectedItem ? (
        <ItemDetail />
      ) : isResolving ? (
        // The element may not be in the list yet (e.g. right after it was
        // created): wait for the reload before showing a 404
        <div className="spinner">
          <Spin size="large" />
        </div>
      ) : id ? (
        <NotFound message={t("items.itemNotFound")} />
      ) : (
        <>
          <Banner
            id="missingTag"
            desc={t("items.missingTagsAlert", { count: missingInfoCount })}
            link={{
              to: ITEMS_QUICK_EDIT_PATH,
              label: t("items.missingTagsAlertLink"),
            }}
            show={
              userStore.profilSettings?.showMissingInfo !== false &&
              missingInfoCount > 0
            }
          />
          <div className="items__page">
            <ElementHeader type="items" total={visibleItems.length} />
            <ElementToolbar
              type="items"
              searchQuery={itemsStore.searchQuery}
              sortOrder={itemsStore.sortOrder}
              showPrivateElements={itemsStore.showPrivateItems}
              showOnlyPrivateElements={itemsStore.showOnlyPrivateItems}
              onSearchChange={(query) => itemsStore.setSearchQuery(query)}
              onVisibilityChange={(showPrivate, showOnlyPrivate) => {
                itemsStore.setShowPrivateItems(showPrivate);
                itemsStore.setShowOnlyPrivateItems(showOnlyPrivate);
              }}
              onSortChange={(sortOrder) => itemsStore.setSortOrder(sortOrder)}
            />
            <ItemList items={visibleItems} />
          </div>
        </>
      )}
    </div>
  );
});
