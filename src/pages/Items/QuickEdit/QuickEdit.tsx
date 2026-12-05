import React, { useEffect, useRef, useState } from "react";
import { observer } from "mobx-react";
import { Link, useNavigate } from "react-router-dom";
import { Select, Spin } from "antd";
import { CheckCircleOutlined, LoadingOutlined } from "@ant-design/icons";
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
  EXTRA_FIELDS,
  ExtraField,
  FIELD_LABEL_KEYS,
  InfoField,
  getItemsMissingInfo,
  getMissingInfo,
  toExtraFields,
} from "../helpers/getMissingInfo";
import { updateSettings } from "@stores/userStore/userApi";
import { getVisibleItems } from "../helpers/getVisibleItems";
import { findBrokenPictures } from "../helpers/findBrokenPictures";
import { notifyError } from "@helpers/notifyError";
import { ITEMS_PATH } from "@helpers/routes";
import { Item, ItemInput } from "@type/itemTypes";
import { QuickEditRow } from "./QuickEditRow";

import "./QuickEdit.less";

type Filter = "all" | InfoField | "brokenPicture";

/**
 * Lists on one page the items missing core information (category, brand,
 * size, color, pattern), so it can be completed without opening each item.
 * Users can pick extra fields to maintain as well (e.g. link), saved in their
 * profile settings.
 */
export const QuickEdit: React.FC = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<Filter>("all");
  // Ids of the items to complete, captured once the items are loaded: items
  // stay on the page once completed, so that rows do not jump while editing
  const [itemIds, setItemIds] = useState<string[] | null>(null);
  // Extra fields the current list was computed for
  const [listedExtraKey, setListedExtraKey] = useState<string | null>(null);
  // Ids of the rows shown for the selected filter, captured the same way
  const [filteredIds, setFilteredIds] = useState<string[] | null>(null);
  // Items whose picture cannot be loaded, checked on demand
  const [brokenIds, setBrokenIds] = useState<string[] | null>(null);
  const [brokenCheck, setBrokenCheck] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const isUnmounted = useRef(false);

  const language = (userStore.language ?? "en") as Language;
  const gender: number | null = userStore.gender;
  // Optional setting, not part of the default settings of older accounts
  const extraFields = toExtraFields(
    (userStore.profilSettings as Record<string, unknown> | null)
      ?.quickEditExtraFields,
  );
  const extraKey = extraFields.join(",");

  useEffect(() => {
    pageStore.setMenuSelected("items");
    itemsStore.setSelectedItem(null);
    // Reset as well: in StrictMode, effects are cleaned up and run again
    isUnmounted.current = false;
    return () => {
      isUnmounted.current = true;
    };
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

  // (Re)builds the list once loaded, and when the extra fields change
  useEffect(() => {
    if (!isReady || (itemIds !== null && listedExtraKey === extraKey)) return;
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
        extraFields,
      }).map((item) => String(item.id)),
    );
    setListedExtraKey(extraKey);
    setFilter("all");
    setFilteredIds(null);
  }, [isReady, itemIds, listedExtraKey, extraKey]);

  const changeExtraFields = async (fields: ExtraField[]) => {
    const previousSettings = userStore.profilSettings;
    // Keep the display order of the fields, whatever the selection order
    const profilSettings = {
      ...userStore.profilSettings,
      quickEditExtraFields: EXTRA_FIELDS.filter((field) =>
        fields.includes(field),
      ),
    };
    userStore.setProfilSettings(profilSettings);
    try {
      await updateSettings(userStore.emailSettings, profilSettings);
    } catch (error) {
      // Back to the saved selection
      userStore.setProfilSettings(previousSettings);
      notifyError(error);
    }
  };

  const itemsById = new Map(
    itemsStore.items
      .filter(Boolean)
      .map((item) => [String(item.id), item] as const),
  );
  const items: Item[] = (itemIds ?? [])
    .map((id) => itemsById.get(id))
    .filter((item): item is Item => !!item);
  const missingOf = (item: Item) => getMissingInfo(item, extraFields);
  const doneCount = items.filter((item) => missingOf(item).length === 0).length;

  const countMissing = (field: InfoField) =>
    items.filter((item) => missingOf(item).includes(field)).length;

  const displayArchived: boolean =
    userStore.profilSettings?.displayArchived ?? false;

  /** Checks the pictures of all the items of the user, not only listed ones */
  const checkPictures = async () => {
    const ownItems = getVisibleItems(itemsStore.items, {
      showPrivate: true,
      showOnlyPrivate: false,
      displayArchived,
      sortOrder: "newest",
    }).filter((item) => String(item.user?.id) === String(userStore.id));
    setBrokenCheck({ done: 0, total: ownItems.length });
    const ids = await findBrokenPictures(ownItems, {
      onProgress: (done, total) => setBrokenCheck({ done, total }),
      isCancelled: () => isUnmounted.current,
    });
    if (isUnmounted.current) return;
    setBrokenIds(ids);
    setBrokenCheck(null);
  };

  const selectFilter = (next: Filter) => {
    setFilter(next);
    if (next === "brokenPicture") {
      setFilteredIds(null);
      // Checked again each time, to also catch newly fixed pictures
      if (!brokenCheck) checkPictures();
      return;
    }
    setFilteredIds(
      next === "all"
        ? null
        : items
            .filter((item) => missingOf(item).includes(next))
            .map((item) => String(item.id)),
    );
  };

  const shownItems =
    filter === "brokenPicture"
      ? (brokenIds ?? [])
          .map((id) => itemsById.get(id))
          .filter((item): item is Item => !!item)
      : filteredIds === null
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
    const renderList = () => {
      if (filter === "brokenPicture" && brokenCheck) {
        return (
          <div className="quickEdit__noMatch" data-testid="quick-edit-checking">
            <LoadingOutlined />{" "}
            {t("quickEdit.checkingPictures", {
              done: brokenCheck.done,
              total: brokenCheck.total,
            })}
          </div>
        );
      }
      if (filter === "all" && items.length === 0) {
        return renderAllDone();
      }
      if (shownItems.length === 0) {
        return (
          <div className="quickEdit__noMatch">
            {t(
              filter === "brokenPicture"
                ? "quickEdit.noBrokenPicture"
                : "quickEdit.noItemForFilter",
            )}
          </div>
        );
      }
      return (
        <ul className="quickEdit__list">
          {shownItems.map((item) => (
            <QuickEditRow
              key={item.id}
              item={item}
              language={language}
              gender={gender}
              extraFields={extraFields}
              onSave={saveChanges}
            />
          ))}
        </ul>
      );
    };

    const brokenChipCount = brokenCheck
      ? `${brokenCheck.done}/${brokenCheck.total}`
      : brokenIds?.length;

    return (
      <>
        {items.length > 0 && renderProgress()}
        {renderFilters(brokenChipCount)}
        {renderList()}
      </>
    );
  };

  const renderAllDone = () => (
    <div className="quickEdit__empty" data-testid="quick-edit-empty">
      <CheckCircleOutlined className="quickEdit__emptyIcon" />
      <p className="quickEdit__emptyTitle">{t("quickEdit.allDone")}</p>
      <p>{t("quickEdit.allDoneHint")}</p>
      <Link to={ITEMS_PATH} className="quickEdit__emptyLink">
        {t("quickEdit.backToItems")}
      </Link>
    </div>
  );

  const renderProgress = () => (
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
  );

  const renderFilters = (brokenChipCount: string | number | undefined) => (
    <div
      className="quickEdit__filters"
      role="group"
      aria-label={t("quickEdit.filterLabel")}
    >
      <span className="quickEdit__filtersLabel">
        {t("quickEdit.filterLabel")}
      </span>
      {(["all", ...CORE_FIELDS, ...extraFields] as const).map((option) => {
        const count =
          option === "all" ? items.length - doneCount : countMissing(option);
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
              : t(FIELD_LABEL_KEYS[option])}
            <span className="quickEdit__chipCount">{count}</span>
          </button>
        );
      })}
      <button
        type="button"
        className={`quickEdit__chip quickEdit__chip--broken ${
          filter === "brokenPicture" ? "quickEdit__chip--active" : ""
        }`.trim()}
        aria-pressed={filter === "brokenPicture"}
        data-testid="quick-edit-broken-filter"
        onClick={() => selectFilter("brokenPicture")}
      >
        {t("quickEdit.filterBrokenPicture")}
        {brokenChipCount !== undefined && (
          <span className="quickEdit__chipCount">{brokenChipCount}</span>
        )}
      </button>
    </div>
  );

  return (
    <div className="items__main">
      <div className="quickEdit">
        <ItemBreadcrumb
          title={t("quickEdit.title")}
          onBack={() => navigate(ITEMS_PATH)}
        />
        <header className="quickEdit__header">
          <div className="quickEdit__heading">
            <h1 className="quickEdit__title">{t("quickEdit.title")}</h1>
            <p className="quickEdit__description">
              {t("quickEdit.description")}
            </p>
          </div>
          <div className="quickEdit__extraFields">
            <label
              className="quickEdit__extraFieldsLabel"
              htmlFor="quickEdit-extraFields"
            >
              {t("quickEdit.extraFieldsLabel")}
            </label>
            <Select
              id="quickEdit-extraFields"
              aria-label={t("quickEdit.extraFieldsLabel")}
              mode="multiple"
              allowClear
              value={extraFields}
              placeholder={t("quickEdit.extraFieldsPlaceholder")}
              options={EXTRA_FIELDS.map((field) => ({
                value: field,
                label: t(FIELD_LABEL_KEYS[field]),
              }))}
              onChange={changeExtraFields}
            />
          </div>
        </header>
        {renderContent()}
      </div>
    </div>
  );
});
