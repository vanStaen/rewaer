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
import { Banner } from "@components/Banner/Banner";
import { ElementHeader } from "@components/ElementHeader/ElementHeader";
import { ElementToolbar } from "@components/ElementToolbar/ElementToolbar";
import { useRoutedElement } from "@hooks/useRoutedElement";
import { LOOKS_PATH } from "@helpers/routes";
import { NotFound } from "@pages/NotFound/NotFound";
import { getVisibleLooks } from "./helpers/getVisibleLooks";

import "./Looks.less";

export const Looks: React.FC = observer(() => {
  const { t } = useTranslation();

  // /look/:id shows the detail view of the look, /looks the look list
  const id = useRoutedElement({
    elements: looksStore.looks,
    isLoading: looksStore.isLoading,
    setSelected: looksStore.setSelectedLook,
  });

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
        top: looksStore.originalScrollPosition ?? 0,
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

  const visibleLooks = getVisibleLooks(looksStore.looks, {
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
      ) : id ? (
        <NotFound
          message={t("looks.lookNotFound")}
          backTo={LOOKS_PATH}
          backLabel={t("looks.allLooks")}
        />
      ) : (
        <>
          <Banner
            id="missingTag"
            desc={t("looks.missingTagsAlert")}
            show={userStore.profilSettings?.showMissingInfo !== false}
          />
          <div className="looks__page">
            <ElementHeader type="looks" total={visibleLooks.length} />
            <ElementToolbar
              type="looks"
              searchQuery={looksStore.searchQuery}
              sortOrder={looksStore.sortOrder}
              showPrivateElements={looksStore.showPrivateLooks}
              showOnlyPrivateElements={looksStore.showOnlyPrivateLooks}
              onSearchChange={(query) => looksStore.setSearchQuery(query)}
              onVisibilityChange={(showPrivate, showOnlyPrivate) => {
                looksStore.setShowPrivateLooks(showPrivate);
                looksStore.setShowOnlyPrivateLooks(showOnlyPrivate);
              }}
              onSortChange={(sortOrder) => looksStore.setSortOrder(sortOrder)}
            />
            <LookList looks={visibleLooks} />
          </div>
        </>
      )}
    </div>
  );
});
