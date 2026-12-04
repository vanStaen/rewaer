import React, { useState } from "react";
import { observer } from "mobx-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { itemsStore } from "../itemsStore";
import { userStore } from "@stores/userStore/userStore.js";
import { useDetailNavigation } from "@components/DetailView/useDetailNavigation";
import { ITEMS_PATH, getItemPath } from "../helpers/itemRoutes";

import {
  DEFAULT_STATUS,
  Language,
  getCategoryLabel,
  getColorsLabel,
  getPatternLabel,
} from "./helpers/itemLabels";
import { useItemUpdater } from "./hooks/useItemUpdater";
import { ItemBreadcrumb } from "./components/ItemBreadcrumb/ItemBreadcrumb";
import { ItemPhoto } from "./components/ItemPhoto/ItemPhoto";
import { CreateLookCard } from "./components/CreateLookCard/CreateLookCard";
import { ItemHeader } from "./components/ItemHeader/ItemHeader";
import { EditItemModal } from "./components/EditItemModal/EditItemModal";
import { ItemDetailsCard } from "./components/ItemDetailsCard/ItemDetailsCard";
import { ItemStatusCard } from "./components/ItemStatusCard/ItemStatusCard";
import { ItemLocationCard } from "./components/ItemLocationCard/ItemLocationCard";
import { ItemFriendsCard } from "./components/ItemFriendsCard/ItemFriendsCard";

import "./ItemDetail.less";

export const ItemDetail: React.FC = observer(() => {
  const { t } = useTranslation();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const updateItem = useItemUpdater();

  const navigate = useNavigate();

  // The URL drives the detail view: /item/:id, back to the list on /items
  const closeDetail = () => navigate(ITEMS_PATH);
  const navigationHandlers = useDetailNavigation({
    page: "items",
    showPrivate: itemsStore.showPrivateItems,
    onClose: closeDetail,
    onSwitch: (element) => navigate(getItemPath(element.id), { replace: true }),
    handleBrowserBack: false,
  });

  const item = itemsStore.selectedItem;
  if (!item) return null;

  const language = (userStore.language ?? "en") as Language;
  const gender: number | null = userStore.gender;
  const isSharedItem = parseInt(String(item.user?.id)) !== userStore.id;
  const canEdit = !isSharedItem && item.active;

  const category = getCategoryLabel(item.category, gender, language);
  const color = getColorsLabel(item.colors, language);
  const pattern = getPatternLabel(item.pattern, language);
  const subtitle = [category, color, item.size].filter((part): part is string =>
    Boolean(part),
  );

  const status = item.status || DEFAULT_STATUS;
  const badge = !item.active
    ? { label: t("itemDetail.archived"), variant: "archived" as const }
    : {
        label: t(`itemDetail.status.${status}`),
        variant:
          status === DEFAULT_STATUS
            ? ("available" as const)
            : ("neutral" as const),
      };

  return (
    <div className="itemDetail" {...navigationHandlers}>
      <ItemBreadcrumb title={item.title} onBack={closeDetail} />

      <div className="itemDetail__layout">
        <div className="itemDetail__photo">
          <ItemPhoto
            item={item}
            badgeLabel={badge.label}
            badgeVariant={badge.variant}
            canEdit={canEdit}
          />
        </div>

        <div className="itemDetail__info">
          <ItemHeader
            item={item}
            subtitle={subtitle}
            isSharedItem={isSharedItem}
            onEdit={() => setIsEditModalOpen(true)}
          />
          <ItemDetailsCard
            fields={[
              {
                key: "category",
                label: t("itemDetail.category"),
                value: category,
              },
              { key: "brand", label: t("itemDetail.brand"), value: item.brand },
              { key: "size", label: t("itemDetail.size"), value: item.size },
              { key: "color", label: t("itemDetail.color"), value: color },
              {
                key: "pattern",
                label: t("itemDetail.pattern"),
                value: pattern,
              },
              {
                key: "material",
                label: t("itemDetail.material"),
                value: item.material || null,
              },
            ]}
          />
          <ItemStatusCard
            item={item}
            isSharedItem={isSharedItem}
            onChange={updateItem}
          />
          <ItemLocationCard
            item={item}
            disabled={!canEdit}
            onChange={updateItem}
          />
          {!isSharedItem && <ItemFriendsCard item={item} />}
        </div>

        <div className="itemDetail__cta">
          <CreateLookCard itemId={canEdit ? item.id : undefined} />
        </div>
      </div>

      {!isSharedItem && (
        <EditItemModal
          item={item}
          open={isEditModalOpen}
          language={language}
          gender={gender}
          onClose={() => setIsEditModalOpen(false)}
        />
      )}
    </div>
  );
});
