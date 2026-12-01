import React, { useEffect } from "react";
import { observer } from "mobx-react";
import { Spin } from "antd";
import { MehOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { itemsStore } from "./itemsStore";
import { authStore } from "@stores/authStore/authStore.js";
import { userStore } from "@stores/userStore/userStore.js";
import { pageStore } from "@stores/pageStore/pageStore.js";
import { ItemDetail } from "./ItemDetail/ItemDetail";
import { ItemList } from "./ItemList/ItemList";
import { Banner } from "@components/Banner/Banner";
import { WardrobeHeader } from "@components/Wardrobe/WardrobeHeader";
import { WardrobeToolbar } from "@components/Wardrobe/WardrobeToolbar";
import { getVisibleElements } from "@components/Wardrobe/getVisibleElements";

import "./Items.less";

// TODO: on navigate back (browser), restore scroll position

export const Items: React.FC = observer(() => {
  const { t } = useTranslation();

  useEffect(() => {
    itemsStore.setSelectedItem(null);
  }, []);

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

  const visibleItems = getVisibleElements(itemsStore.items, {
    showPrivate: itemsStore.showPrivateItems,
    showOnlyPrivate: itemsStore.showOnlyPrivateItems,
    displayArchived: userStore.profilSettings?.displayArchived ?? false,
    sortOrder: itemsStore.sortOrder,
  });

  return (
    <div className="items__main">
      {itemsStore.error !== null ? (
        <div className="spinner">
          <MehOutlined style={{ fontSize: "120px", color: "#b6c8bf" }} />
          <div className="errorText">
            {t("main.pleaseReload")}
            <br />({itemsStore.error})
          </div>
        </div>
      ) : itemsStore.isLoading || userStore.isLoading ? (
        <div className="spinner">
          <Spin size="large" />
        </div>
      ) : itemsStore.selectedItem ? (
        <ItemDetail />
      ) : (
        <>
          <Banner
            id="missingTag"
            desc={t("items.missingTagsAlert")}
            show={true}
          />
          <div className="wardrobe__page">
            <WardrobeHeader page="items" total={visibleItems.length} />
            <WardrobeToolbar
              page="items"
              searchQuery={itemsStore.searchQuery}
              onSearchChange={itemsStore.setSearchQuery}
              visibility={
                itemsStore.showOnlyPrivateItems
                  ? "private"
                  : itemsStore.showPrivateItems
                    ? "all"
                    : "public"
              }
              onVisibilityChange={(value) => {
                itemsStore.setShowPrivateItems(value !== "public");
                itemsStore.setShowOnlyPrivateItems(value === "private");
              }}
              sortOrder={itemsStore.sortOrder}
              onSortChange={itemsStore.setSortOrder}
            />
            <ItemList items={visibleItems} />
          </div>
        </>
      )}
    </div>
  );
});
