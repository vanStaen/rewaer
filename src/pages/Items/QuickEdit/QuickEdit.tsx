import React, { useEffect, useState } from "react";
import { observer } from "mobx-react";
import { Link, useNavigate } from "react-router-dom";
import { Spin } from "antd";
import { CheckCircleOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { itemsStore } from "../itemsStore";
import { updateItem } from "../itemApi";
import { authStore } from "@stores/authStore/authStore.js";
import { userStore } from "@stores/userStore/userStore.js";
import { pageStore } from "@stores/pageStore/pageStore.js";
import { ErrorState } from "@components/ErrorState/ErrorState";
import { ItemBreadcrumb } from "../ItemDetail/components/ItemBreadcrumb/ItemBreadcrumb";
import { Language } from "../ItemDetail/helpers/itemLabels";
import {
  CORE_FIELDS,
  CORE_FIELD_LABEL_KEYS,
  CoreField,
  getItemsMissingInfo,
  getMissingInfo,
} from "../helpers/getMissingInfo";
import { getVisibleItems } from "../helpers/getVisibleItems";
import { notifyError } from "@helpers/notifyError";
import { ITEMS_PATH } from "@helpers/routes";
import { Item, ItemInput } from "@type/itemTypes";
import { QuickEditRow } from "./QuickEditRow";

import "./QuickEdit.less";

type Filter = "all" | CoreField;

/**
 * Lists on one page the items missing core information (category, brand,
 * size, color, pattern), so it can be completed without opening each item.
 */
export const QuickEdit: React.FC = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<Filter>("all");
  // Ids of the items to complete, captured once the items are loaded: items
  // stay on the page once completed, so that rows do not jump while editing
  const [itemIds, setItemIds] = useState<string[] | null>(null);
  // Ids of the rows shown for the selected filter, captured the same way
  const [filteredIds, setFilteredIds] = useState<string[] | null>(null);

  const language = (userStore.language ?? "en") as Language;
  const gender: number | null = userStore.gender;

  useEffect(() => {
    pageStore.setMenuSelected("items");
    itemsStore.setSelectedItem(null);
  }, []);

  useEffect(() => {
    if (itemsStore.isOutOfDate) itemsStore.loadItems();
  }, [itemsStore.isOutOfDate]);

  useEffect(() => {
    if (authStore.hasAccess === false && !authStore.isCheckingAccess) {
      window.location.href = "../";
    }
  }, [authStore.hasAccess]);

  const isReady =
    !itemsStore.isLoading &&
    !itemsStore.isOutOfDate &&
    !userStore.isLoading &&
    itemsStore.error === null;

  useEffect(() => {
    if (!isReady || itemIds !== null) return;
    const sorted = getVisibleItems(itemsStore.items, {
      showPrivate: true,
      showOnlyPrivate: false,
      displayArchived: true,
      sortOrder: "newest",
    });
    setItemIds(
      getItemsMissingInfo(sorted, {
        userId: userStore.id,
        displayArchived: userStore.profilSettings?.displayArchived ?? false,
      }).map((item) => String(item.id)),
    );
  }, [isReady, itemIds]);

  const itemsById = new Map(
    itemsStore.items
      .filter(Boolean)
      .map((item) => [String(item.id), item] as const),
  );
  const items: Item[] = (itemIds ?? [])
    .map((id) => itemsById.get(id))
    .filter((item): item is Item => !!item);
  const doneCount = items.filter(
    (item) => getMissingInfo(item).length === 0,
  ).length;

  const countMissing = (field: CoreField) =>
    items.filter((item) => getMissingInfo(item).includes(field)).length;

  const selectFilter = (next: Filter) => {
    setFilter(next);
    setFilteredIds(
      next === "all"
        ? null
        : items
            .filter((item) => getMissingInfo(item).includes(next))
            .map((item) => String(item.id)),
    );
  };

  const shownItems =
    filteredIds === null
      ? items
      : items.filter((item) => filteredIds.includes(String(item.id)));

  const saveChanges = async (
    item: Item,
    changes: ItemInput,
  ): Promise<boolean> => {
    const previous = Object.fromEntries(
      Object.keys(changes).map((field) => [
        field,
        item[field as keyof Item] ?? null,
      ]),
    ) as Partial<Item>;
    // Optimistic update, reverted if the change could not be saved
    itemsStore.patchItem(item.id, changes as Partial<Item>);
    try {
      await updateItem(item.id, changes as Record<string, unknown>);
      return true;
    } catch (error) {
      itemsStore.patchItem(item.id, previous);
      notifyError(error);
      return false;
    }
  };

  const renderContent = () => {
    if (itemsStore.error !== null) {
      return (
        <ErrorState error={itemsStore.error} onRetry={itemsStore.retryItems} />
      );
    }
    if (itemIds === null) {
      return (
        <div className="spinner">
          <Spin size="large" />
        </div>
      );
    }
    if (items.length === 0) {
      return (
        <div className="quickEdit__empty" data-testid="quick-edit-empty">
          <CheckCircleOutlined className="quickEdit__emptyIcon" />
          <p className="quickEdit__emptyTitle">{t("quickEdit.allDone")}</p>
          <p>{t("quickEdit.allDoneHint")}</p>
          <Link to={ITEMS_PATH} className="quickEdit__emptyLink">
            {t("quickEdit.backToItems")}
          </Link>
        </div>
      );
    }
    return (
      <>
        <div className="quickEdit__progress">
          <div className="quickEdit__progressLabel">
            {t("quickEdit.progress", {
              done: doneCount,
              count: items.length,
            })}
          </div>
          <div
            className="quickEdit__progressBar"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={items.length}
            aria-valuenow={doneCount}
          >
            <div
              className="quickEdit__progressFill"
              style={{ width: `${(doneCount / items.length) * 100}%` }}
            />
          </div>
        </div>

        <div
          className="quickEdit__filters"
          role="group"
          aria-label={t("quickEdit.filterLabel")}
        >
          <span className="quickEdit__filtersLabel">
            {t("quickEdit.filterLabel")}
          </span>
          {(["all", ...CORE_FIELDS] as Filter[]).map((option) => {
            const count =
              option === "all"
                ? items.length - doneCount
                : countMissing(option);
            return (
              <button
                key={option}
                type="button"
                className={`quickEdit__chip ${
                  filter === option ? "quickEdit__chip--active" : ""
                }`.trim()}
                aria-pressed={filter === option}
                onClick={() => selectFilter(option)}
              >
                {option === "all"
                  ? t("quickEdit.filterAll")
                  : t(CORE_FIELD_LABEL_KEYS[option])}
                <span className="quickEdit__chipCount">{count}</span>
              </button>
            );
          })}
        </div>

        {shownItems.length === 0 ? (
          <div className="quickEdit__noMatch">
            {t("quickEdit.noItemForFilter")}
          </div>
        ) : (
          <ul className="quickEdit__list">
            {shownItems.map((item) => (
              <QuickEditRow
                key={item.id}
                item={item}
                language={language}
                gender={gender}
                onSave={saveChanges}
              />
            ))}
          </ul>
        )}
      </>
    );
  };

  return (
    <div className="items__main">
      <div className="quickEdit">
        <ItemBreadcrumb
          title={t("quickEdit.title")}
          onBack={() => navigate(ITEMS_PATH)}
        />
        <header className="quickEdit__header">
          <h1 className="quickEdit__title">{t("quickEdit.title")}</h1>
          <p className="quickEdit__description">{t("quickEdit.description")}</p>
        </header>
        {renderContent()}
      </div>
    </div>
  );
});
