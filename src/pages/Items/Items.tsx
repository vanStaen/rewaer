import React, { useEffect } from "react";
import { observer } from "mobx-react";
import { useNavigate, useParams } from "react-router-dom";
import { Button, Spin } from "antd";
import { MehOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { itemsStore } from "./itemsStore";
import { authStore } from "@stores/authStore/authStore.js";
import { userStore } from "@stores/userStore/userStore.js";
import { pageStore } from "@stores/pageStore/pageStore.js";
import { ItemDetail } from "./ItemDetail/ItemDetail";
import { ItemList } from "./ItemList/ItemList";
import { Banner } from "@components/Banner/Banner";
import { ElementHeader } from "@components/ElementHeader/ElementHeader";
import { ElementToolbar } from "@components/ElementToolbar/ElementToolbar";
import { getVisibleItems } from "./helpers/getVisibleItems";
import { ITEMS_PATH } from "./helpers/itemRoutes";

import "./Items.less";

// TODO: on navigate back (browser), restore scroll position

export const Items: React.FC = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  // /item/:id shows the detail view of the item, /items the item list
  const { id } = useParams();

  useEffect(() => {
    if (!id) {
      itemsStore.setSelectedItem(null);
      return;
    }
    if (itemsStore.isLoading) return;
    const item = itemsStore.items.find((el) => String(el.id) === id);
    itemsStore.setSelectedItem(item ?? null);
  }, [id, itemsStore.isLoading, itemsStore.items]);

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
      ) : id ? (
        <div className="spinner" data-testid="item-not-found">
          <MehOutlined style={{ fontSize: "120px", color: "#b6c8bf" }} />
          <div className="errorText">{t("items.itemNotFound")}</div>
          <Button onClick={() => navigate(ITEMS_PATH)}>
            {t("items.allItems")}
          </Button>
        </div>
      ) : (
        <>
          <Banner
            id="missingTag"
            desc={t("items.missingTagsAlert")}
            show={userStore.profilSettings?.showMissingInfo !== false}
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
