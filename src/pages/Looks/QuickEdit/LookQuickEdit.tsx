import React, { useEffect, useState } from "react";
import { observer } from "mobx-react";
import { Link, useNavigate } from "react-router-dom";
import { Spin } from "antd";
import { CheckCircleOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { looksStore } from "../looksStore";
import { updateLook } from "../lookApi";
import { authStore } from "@stores/authStore/authStore.js";
import { userStore } from "@stores/userStore/userStore.js";
import { pageStore } from "@stores/pageStore/pageStore.js";
import { ErrorState } from "@components/ErrorState/ErrorState";
import { ItemBreadcrumb } from "@pages/Items/ItemDetail/components/ItemBreadcrumb/ItemBreadcrumb";
import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import { getVisibleLooks } from "../helpers/getVisibleLooks";
import {
  LOOK_FIELDS,
  LOOK_FIELD_LABEL_KEYS,
  LookField,
  getLookMissingInfo,
  getLooksMissingInfo,
} from "../helpers/getLookMissingInfo";
import { notifyError } from "@helpers/notifyError";
import { LOOKS_PATH } from "@helpers/routes";
import { Look, LookInput } from "@type/lookTypes";
import { LookQuickEditRow } from "./LookQuickEditRow";

// Same layout as the quick edit page of the items
import "@pages/Items/QuickEdit/QuickEdit.less";

type Filter = "all" | LookField;

/**
 * Lists on one page the looks missing information (category, season), so it
 * can be completed without opening each look.
 */
export const LookQuickEdit: React.FC = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<Filter>("all");
  // Ids of the looks to complete, captured once the looks are loaded: looks
  // stay on the page once completed, so that rows do not jump while editing
  const [lookIds, setLookIds] = useState<string[] | null>(null);
  // Ids of the rows shown for the selected filter, captured the same way
  const [filteredIds, setFilteredIds] = useState<string[] | null>(null);

  const language = (userStore.language ?? "en") as Language;

  useEffect(() => {
    pageStore.setMenuSelected("looks");
    looksStore.setSelectedLook(null);
  }, []);

  useEffect(() => {
    if (looksStore.isOutOfDate) looksStore.loadLooks();
  }, [looksStore.isOutOfDate]);

  useEffect(() => {
    if (authStore.hasAccess === false && !authStore.isCheckingAccess) {
      window.location.href = "../";
    }
  }, [authStore.hasAccess]);

  const isReady =
    !looksStore.isLoading &&
    !looksStore.isOutOfDate &&
    !userStore.isLoading &&
    looksStore.error === null;

  useEffect(() => {
    if (!isReady || lookIds !== null) return;
    const sorted = getVisibleLooks(looksStore.looks, {
      showPrivate: true,
      showOnlyPrivate: false,
      displayArchived: true,
      sortOrder: "newest",
    });
    setLookIds(
      getLooksMissingInfo(sorted, {
        userId: userStore.id,
        displayArchived: userStore.profilSettings?.displayArchived ?? false,
      }).map((look) => String(look.id)),
    );
  }, [isReady, lookIds]);

  const looksById = new Map(
    looksStore.looks
      .filter(Boolean)
      .map((look) => [String(look.id), look] as const),
  );
  const looks: Look[] = (lookIds ?? [])
    .map((id) => looksById.get(id))
    .filter((look): look is Look => !!look);
  const doneCount = looks.filter(
    (look) => getLookMissingInfo(look).length === 0,
  ).length;

  const countMissing = (field: LookField) =>
    looks.filter((look) => getLookMissingInfo(look).includes(field)).length;

  const selectFilter = (next: Filter) => {
    setFilter(next);
    setFilteredIds(
      next === "all"
        ? null
        : looks
            .filter((look) => getLookMissingInfo(look).includes(next))
            .map((look) => String(look.id)),
    );
  };

  const shownLooks =
    filteredIds === null
      ? looks
      : looks.filter((look) => filteredIds.includes(String(look.id)));

  const saveChanges = async (
    look: Look,
    changes: LookInput,
  ): Promise<boolean> => {
    const previous = Object.fromEntries(
      Object.keys(changes).map((field) => [
        field,
        look[field as keyof Look] ?? null,
      ]),
    ) as Partial<Look>;
    // Optimistic update, reverted if the change could not be saved
    looksStore.patchLook(look.id, changes as Partial<Look>);
    try {
      await updateLook(look.id, changes as Record<string, unknown>);
      return true;
    } catch (error) {
      looksStore.patchLook(look.id, previous);
      notifyError(error);
      return false;
    }
  };

  const renderAllDone = () => (
    <div className="quickEdit__empty" data-testid="quick-edit-empty">
      <CheckCircleOutlined className="quickEdit__emptyIcon" />
      <p className="quickEdit__emptyTitle">{t("lookQuickEdit.allDone")}</p>
      <p>{t("quickEdit.allDoneHint")}</p>
      <Link to={LOOKS_PATH} className="quickEdit__emptyLink">
        {t("lookQuickEdit.backToLooks")}
      </Link>
    </div>
  );

  const renderProgress = () => (
    <div className="quickEdit__progress">
      <div className="quickEdit__progressLabel">
        {t("lookQuickEdit.progress", {
          done: doneCount,
          count: looks.length,
        })}
      </div>
      <div
        className="quickEdit__progressBar"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={looks.length}
        aria-valuenow={doneCount}
      >
        <div
          className="quickEdit__progressFill"
          style={{ width: `${(doneCount / looks.length) * 100}%` }}
        />
      </div>
    </div>
  );

  const renderFilters = () => (
    <div
      className="quickEdit__filters"
      role="group"
      aria-label={t("quickEdit.filterLabel")}
    >
      <span className="quickEdit__filtersLabel">
        {t("quickEdit.filterLabel")}
      </span>
      {(["all", ...LOOK_FIELDS] as const).map((option) => {
        const count =
          option === "all" ? looks.length - doneCount : countMissing(option);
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
              : t(LOOK_FIELD_LABEL_KEYS[option])}
            <span className="quickEdit__chipCount">{count}</span>
          </button>
        );
      })}
    </div>
  );

  const renderContent = () => {
    if (looksStore.error !== null) {
      return (
        <ErrorState error={looksStore.error} onRetry={looksStore.retryLooks} />
      );
    }
    if (lookIds === null) {
      return (
        <div className="spinner">
          <Spin size="large" />
        </div>
      );
    }
    if (looks.length === 0) return renderAllDone();
    return (
      <>
        {renderProgress()}
        {renderFilters()}
        {shownLooks.length === 0 ? (
          <div className="quickEdit__noMatch">
            {t("lookQuickEdit.noLookForFilter")}
          </div>
        ) : (
          <ul className="quickEdit__list">
            {shownLooks.map((look) => (
              <LookQuickEditRow
                key={look.id}
                look={look}
                language={language}
                onSave={saveChanges}
              />
            ))}
          </ul>
        )}
      </>
    );
  };

  return (
    <div className="looks__main">
      <div className="quickEdit">
        <ItemBreadcrumb
          title={t("quickEdit.title")}
          backLabel={t("looks.allLooks")}
          onBack={() => navigate(LOOKS_PATH)}
        />
        <header className="quickEdit__header">
          <div className="quickEdit__heading">
            <h1 className="quickEdit__title">{t("quickEdit.title")}</h1>
            <p className="quickEdit__description">
              {t("lookQuickEdit.description")}
            </p>
          </div>
        </header>
        {renderContent()}
      </div>
    </div>
  );
});
