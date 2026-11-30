import React from "react";
import { observer } from "mobx-react";
import { Button, Input, Select } from "antd";
import { EyeOutlined, FilterOutlined, SearchOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { itemsStore, ItemsSortOrder } from "../itemsStore";

type VisibilityOption = "all" | "public" | "private";

export const ItemsToolbar: React.FC = observer(() => {
  const { t } = useTranslation();

  const visibility: VisibilityOption = itemsStore.showOnlyPrivateItems
    ? "private"
    : itemsStore.showPrivateItems
      ? "all"
      : "public";

  const onVisibilityChange = (value: VisibilityOption): void => {
    itemsStore.setShowPrivateItems(value !== "public");
    itemsStore.setShowOnlyPrivateItems(value === "private");
  };

  return (
    <div className="items__toolbar">
      <div className="items__toolbarLeft">
        {/* Placeholder: search is not wired to the list yet */}
        <Input
          className="items__search"
          size="large"
          prefix={<SearchOutlined />}
          placeholder={t("items.searchItems")}
          value={itemsStore.searchQuery}
          onChange={(e) => itemsStore.setSearchQuery(e.target.value)}
          allowClear
        />
        <Select<VisibilityOption>
          className="items__visibility"
          size="large"
          value={visibility}
          onChange={onVisibilityChange}
          popupMatchSelectWidth={false}
          labelRender={({ label }) => (
            <span className="items__selectLabel">
              <EyeOutlined /> {label}
            </span>
          )}
          options={[
            { value: "all", label: t("items.allItems") },
            { value: "public", label: t("items.publicItems") },
            { value: "private", label: t("items.privateItems") },
          ]}
        />
        {/* Placeholder: filter panel is not implemented yet */}
        <Button
          className="items__filters"
          size="large"
          icon={<FilterOutlined />}
        >
          {t("items.filters")}
        </Button>
      </div>
      <div className="items__toolbarRight">
        <span className="items__sortLabel">{t("items.sortBy")}</span>
        <Select<ItemsSortOrder>
          className="items__sort"
          size="large"
          value={itemsStore.sortOrder}
          onChange={(value) => itemsStore.setSortOrder(value)}
          popupMatchSelectWidth={false}
          options={[
            { value: "newest", label: t("items.newestFirst") },
            { value: "oldest", label: t("items.oldestFirst") },
            { value: "titleAsc", label: t("items.titleAsc") },
            { value: "titleDesc", label: t("items.titleDesc") },
          ]}
        />
      </div>
    </div>
  );
});
