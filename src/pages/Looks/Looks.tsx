import React, { useEffect } from "react";
import { observer } from "mobx-react";
import { Spin } from "antd";
import { MehOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { looksStore } from "./looksStore";
import { authStore } from "@stores/authStore/authStore.js";
import { pageStore } from "@stores/pageStore/pageStore.js";
import { userStore } from "@stores/userStore/userStore.js";
import { LookDetail } from "./LookDetail/LookDetail";
import { LookList } from "./LookList/LookList";
import { WardrobeHeader } from "@components/Wardrobe/WardrobeHeader";
import { WardrobeToolbar } from "@components/Wardrobe/WardrobeToolbar";
import { getVisibleElements } from "@components/Wardrobe/getVisibleElements";

import "./Looks.less";

export const Looks: React.FC = observer(() => {
  const { t } = useTranslation();

  useEffect(() => {
    looksStore.setSelectedLook(null);
  }, []);

  useEffect(() => {
    looksStore.loadLooks();
    pageStore.setMenuSelected("looks");
    if (userStore.profilSettings) {
      looksStore.setShowPrivateLooks(userStore.profilSettings.displayPrivate);
    }
  }, [looksStore.isOutOfDate, userStore.profilSettings]);

  useEffect(() => {
    if (authStore.hasAccess === false && !authStore.isCheckingAccess) {
      window.location.href = "../";
    }
  }, [authStore.hasAccess]);

  useEffect(() => {
    if (!looksStore.selectedLook) {
      window.scroll({
        top: looksStore.originalScrollPosition,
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
  }, [looksStore.selectedLook]);

  const visibleLooks = getVisibleElements(looksStore.looks, {
    showPrivate: looksStore.showPrivateLooks,
    showOnlyPrivate: looksStore.showOnlyPrivateLooks,
    displayArchived: userStore.profilSettings?.displayArchived ?? false,
    sortOrder: looksStore.sortOrder,
  });

  return (
    <div className="looks__main">
      {looksStore.error !== null ? (
        <div className="spinner">
          <MehOutlined style={{ fontSize: "120px", color: "#b6c8bf" }} />
          <div className="errorText">
            {t("main.pleaseReload")}
            <br />({looksStore.error})
          </div>
        </div>
      ) : looksStore.isLoading || userStore.isLoading ? (
        <div className="spinner">
          <Spin size="large" />
        </div>
      ) : looksStore.selectedLook ? (
        <LookDetail />
      ) : (
        <div className="wardrobe__page">
          <WardrobeHeader page="looks" total={visibleLooks.length} />
          <WardrobeToolbar
            page="looks"
            searchQuery={looksStore.searchQuery}
            onSearchChange={looksStore.setSearchQuery}
            visibility={
              looksStore.showOnlyPrivateLooks
                ? "private"
                : looksStore.showPrivateLooks
                  ? "all"
                  : "public"
            }
            onVisibilityChange={(value) => {
              looksStore.setShowPrivateLooks(value !== "public");
              looksStore.setShowOnlyPrivateLooks(value === "private");
            }}
            sortOrder={looksStore.sortOrder}
            onSortChange={looksStore.setSortOrder}
          />
          <LookList looks={visibleLooks} />
        </div>
      )}
    </div>
  );
});
