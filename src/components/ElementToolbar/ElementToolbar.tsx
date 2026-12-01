import React from "react";
import { observer } from "mobx-react";
import { Button, Input, Select } from "antd";
import { EyeOutlined, FilterOutlined, SearchOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

export type ElementToolbarType = "items" | "looks";
export type SortOrder = "newest" | "oldest" | "titleAsc" | "titleDesc";
type VisibilityOption = "all" | "public" | "private";

export interface ElementToolbarProps {
  type: ElementToolbarType;
  searchQuery: string;
  sortOrder: SortOrder;
  showPrivateElements: boolean;
  showOnlyPrivateElements: boolean;
  onSearchChange: (query: string) => void;
  onVisibilityChange: (showPrivate: boolean, showOnlyPrivate: boolean) => void;
  onSortChange: (sortOrder: SortOrder) => void;
}

const getTranslationKeys = (type: ElementToolbarType) => {
  if (type === "items") {
    return {
      searchPlaceholder: "items.searchItems",
      allElements: "items.allItems",
      publicElements: "items.publicItems",
      privateElements: "items.privateItems",
      filters: "items.filters",
      sortBy: "items.sortBy",
      newestFirst: "items.newestFirst",
      oldestFirst: "items.oldestFirst",
      titleAsc: "items.titleAsc",
      titleDesc: "items.titleDesc",
    };
  }
  return {
    searchPlaceholder: "looks.searchLooks",
    allElements: "looks.allLooks",
    publicElements: "looks.publicLooks",
    privateElements: "looks.privateLooks",
    filters: "looks.filters",
    sortBy: "looks.sortBy",
    newestFirst: "looks.newestFirst",
    oldestFirst: "looks.oldestFirst",
    titleAsc: "looks.titleAsc",
    titleDesc: "looks.titleDesc",
  };
};

export const ElementToolbar: React.FC<ElementToolbarProps> = observer(
  ({
    type,
    searchQuery,
    sortOrder,
    showPrivateElements,
    showOnlyPrivateElements,
    onSearchChange,
    onVisibilityChange,
    onSortChange,
  }) => {
    const { t } = useTranslation();
    const keys = getTranslationKeys(type);

    const visibility: VisibilityOption = showOnlyPrivateElements
      ? "private"
      : showPrivateElements
        ? "all"
        : "public";

    const handleVisibilityChange = (value: VisibilityOption): void => {
      onVisibilityChange(value !== "public", value === "private");
    };

    const className = `${type}__toolbar`;
    const toolbarLeftClassName = `${type}__toolbarLeft`;
    const searchClassName = `${type}__search`;
    const visibilityClassName = `${type}__visibility`;
    const selectLabelClassName = `${type}__selectLabel`;
    const filtersClassName = `${type}__filters`;
    const toolbarRightClassName = `${type}__toolbarRight`;
    const sortLabelClassName = `${type}__sortLabel`;
    const sortClassName = `${type}__sort`;

    return (
      <div className={className}>
        <div className={toolbarLeftClassName}>
          <Input
            className={searchClassName}
            size="large"
            prefix={<SearchOutlined />}
            placeholder={t(keys.searchPlaceholder)}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            allowClear
          />
          <Select<VisibilityOption>
            className={visibilityClassName}
            size="large"
            value={visibility}
            onChange={handleVisibilityChange}
            popupMatchSelectWidth={false}
            labelRender={({ label }) => (
              <span className={selectLabelClassName}>
                <EyeOutlined /> {label}
              </span>
            )}
            options={[
              { value: "all", label: t(keys.allElements) },
              { value: "public", label: t(keys.publicElements) },
              { value: "private", label: t(keys.privateElements) },
            ]}
          />
          <Button
            className={filtersClassName}
            size="large"
            icon={<FilterOutlined />}
          >
            {t(keys.filters)}
          </Button>
        </div>
        <div className={toolbarRightClassName}>
          <span className={sortLabelClassName}>{t(keys.sortBy)}</span>
          <Select<SortOrder>
            className={sortClassName}
            size="large"
            value={sortOrder}
            onChange={onSortChange}
            popupMatchSelectWidth={false}
            options={[
              { value: "newest", label: t(keys.newestFirst) },
              { value: "oldest", label: t(keys.oldestFirst) },
              { value: "titleAsc", label: t(keys.titleAsc) },
              { value: "titleDesc", label: t(keys.titleDesc) },
            ]}
          />
        </div>
      </div>
    );
  },
);

ElementToolbar.displayName = "ElementToolbar";
