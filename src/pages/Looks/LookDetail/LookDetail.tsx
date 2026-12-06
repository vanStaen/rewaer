import React, { useCallback, useEffect, useMemo, useState } from "react";
import { observer } from "mobx-react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { looksStore } from "../looksStore";
import { itemsStore } from "@pages/Items/itemsStore";
import { userStore } from "@stores/userStore/userStore.js";
import { useDetailNavigation } from "@components/DetailView/useDetailNavigation";
import { LOOKS_PATH, getLookPath, getProfilePath } from "@helpers/routes";
import { Item } from "@type/itemTypes";
import {
  Language,
  getCategoryLabel,
} from "@pages/Items/ItemDetail/helpers/itemLabels";
import { ItemBreadcrumb } from "@pages/Items/ItemDetail/components/ItemBreadcrumb/ItemBreadcrumb";
import { ItemDetailsCard } from "@pages/Items/ItemDetail/components/ItemDetailsCard/ItemDetailsCard";
import { DetailCard } from "@pages/Items/ItemDetail/components/DetailCard/DetailCard";
import { CreateLookCard } from "@pages/Items/ItemDetail/components/CreateLookCard/CreateLookCard";
import { ItemPickerModal } from "../CreateLook/components/ItemPickerModal";

import {
  formatLookDate,
  getLookCategoryLabel,
  getLookItemIds,
  getSeasonLabel,
} from "./helpers/lookLabels";
import { useLookUpdater } from "./hooks/useLookUpdater";
import { LookPhoto } from "./components/LookPhoto/LookPhoto";
import { LookHeader } from "./components/LookHeader/LookHeader";
import { EditLookModal } from "./components/EditLookModal/EditLookModal";
import { LookStatusCard } from "./components/LookStatusCard/LookStatusCard";
import { LookItemsCard } from "./components/LookItemsCard/LookItemsCard";

import "./LookDetail.less";

export const LookDetail: React.FC = observer(() => {
  const { t } = useTranslation();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const updateLook = useLookUpdater();

  const navigate = useNavigate();

  // The URL drives the detail view: /look/:id, back to the list on /looks
  const closeDetail = () => navigate(LOOKS_PATH);
  const navigationHandlers = useDetailNavigation({
    page: "looks",
    showPrivate: looksStore.showPrivateLooks,
    onClose: closeDetail,
    onSwitch: (element) => navigate(getLookPath(element.id), { replace: true }),
    handleBrowserBack: false,
  });

  // The wardrobe items are needed to show (and pick) the items of the look
  useEffect(() => {
    if (itemsStore.items.length === 0 || itemsStore.isOutOfDate) {
      itemsStore.loadItems();
    }
  }, []);

  const language = (userStore.language ?? "en") as Language;
  const gender: number | null = userStore.gender;

  const getItemSubtitle = useCallback(
    (item: Item) =>
      [item.brand, getCategoryLabel(item.category, gender, language)]
        .filter(Boolean)
        .join(" · "),
    [gender, language],
  );

  const look = looksStore.selectedLook;
  const lookItemIds = look ? getLookItemIds(look) : [];

  const availableItems = useMemo(
    () =>
      itemsStore.items.filter(
        (item) =>
          item.active &&
          (!item.user?.id || parseInt(String(item.user.id)) === userStore.id),
      ),
    [itemsStore.items, userStore.id],
  );

  if (!look) return null;

  const lookItems = lookItemIds
    .map((id) => itemsStore.items.find((item) => Number(item.id) === id))
    .filter((item): item is Item => Boolean(item));

  const isSharedLook =
    Boolean(look.user?.id) && parseInt(String(look.user.id)) !== userStore.id;
  const canEdit = !isSharedLook && look.active;

  const category = getLookCategoryLabel(look.category, language);
  const season = getSeasonLabel(look.season, language);
  const subtitle = [
    season,
    lookItemIds.length > 0
      ? t("lookDetail.itemsCount", { count: lookItemIds.length })
      : null,
  ].filter((part): part is string => Boolean(part));

  const badge = !look.active
    ? { label: t("lookDetail.archived"), variant: "archived" as const }
    : look.private
      ? { label: t("lookDetail.private"), variant: "neutral" as const }
      : { label: t("lookDetail.public"), variant: "available" as const };

  const saveItems = (ids: number[]) => updateLook({ items: ids });

  return (
    <div className="lookDetail" {...navigationHandlers}>
      <ItemBreadcrumb
        title={look.title}
        onBack={closeDetail}
        backLabel={t("looks.allLooks")}
      />

      <div className="lookDetail__layout">
        <div className="lookDetail__photo">
          <LookPhoto
            look={look}
            badgeLabel={badge.label}
            badgeVariant={badge.variant}
            canEdit={canEdit}
          />
        </div>

        <div className="lookDetail__info">
          <LookHeader
            look={look}
            eyebrow={category}
            subtitle={subtitle}
            isSharedLook={isSharedLook}
            onEdit={() => setIsEditModalOpen(true)}
          />
          <ItemDetailsCard
            title={t("lookDetail.lookDetails")}
            fields={[
              {
                key: "category",
                label: t("lookDetail.category"),
                value: category,
              },
              { key: "season", label: t("lookDetail.season"), value: season },
              {
                key: "created",
                label: t("lookDetail.created"),
                value: formatLookDate(look.createdAt, language),
              },
              // A look another user created for the owner
              ...(look.stylist !== undefined
                ? [
                    {
                      key: "stylist",
                      label: t("lookDetail.styledBy"),
                      value: look.stylist ? (
                        <Link
                          to={getProfilePath(look.stylist.userName)}
                          className="lookDetail__stylist"
                          data-testid="look-stylist"
                        >
                          {look.stylist.userName}
                        </Link>
                      ) : (
                        t("lookDetail.formerMember")
                      ),
                    },
                  ]
                : []),
            ]}
          />
          {look.stylistNote && (
            // The note the user who created the look left the owner
            <DetailCard
              className="lookDetail__stylistNote"
              title={t("lookDetail.noteFrom", {
                name: look.stylist?.userName ?? t("lookDetail.formerMember"),
              })}
            >
              <blockquote
                className="lookDetail__stylistNoteText"
                data-testid="look-stylist-note"
              >
                {look.stylistNote}
              </blockquote>
            </DetailCard>
          )}
          <LookItemsCard
            items={lookItems}
            itemCount={lookItemIds.length}
            isLoading={itemsStore.isLoading && lookItems.length === 0}
            canEdit={canEdit}
            getItemSubtitle={getItemSubtitle}
            onEditItems={() => setIsPickerOpen(true)}
          />
          <LookStatusCard
            look={look}
            isSharedLook={isSharedLook}
            onChange={updateLook}
          />
        </div>

        <div className="lookDetail__cta">
          <CreateLookCard
            title={t("lookDetail.ctaTitle")}
            text={t("lookDetail.ctaText")}
          />
        </div>
      </div>

      {!isSharedLook && (
        <>
          <EditLookModal
            look={look}
            open={isEditModalOpen}
            language={language}
            onClose={() => setIsEditModalOpen(false)}
          />
          <ItemPickerModal
            open={isPickerOpen}
            items={availableItems}
            isLoading={itemsStore.isLoading}
            selectedIds={lookItemIds}
            getItemSubtitle={getItemSubtitle}
            onConfirm={async (ids) => {
              setIsPickerOpen(false);
              const hasChanged =
                ids.length !== lookItemIds.length ||
                ids.some((id) => !lookItemIds.includes(id));
              if (hasChanged) await saveItems(ids);
            }}
            onClose={() => setIsPickerOpen(false)}
          />
        </>
      )}
    </div>
  );
});
