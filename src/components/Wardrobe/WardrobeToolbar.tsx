import React from "react";
import { Button, Input, Select } from "antd";
import { EyeOutlined, FilterOutlined, SearchOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import {
  WardrobePage,
  WardrobeSortOrder,
  WardrobeVisibility,
} from "./wardrobeTypes";

import "./Wardrobe.less";

export interface WardrobeToolbarProps {
  page: WardrobePage;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  visibility: WardrobeVisibility;
  onVisibilityChange: (value: WardrobeVisibility) => void;
  sortOrder: WardrobeSortOrder;
  onSortChange: (value: WardrobeSortOrder) => void;
}

export const WardrobeToolbar: React.FC<WardrobeToolbarProps> = ({
  page,
  searchQuery,
  onSearchChange,
  visibility,
  onVisibilityChange,
  sortOrder,
  onSortChange,
}) => {
  const { t } = useTranslation();

  return (
    <div className="wardrobe__toolbar">
      <div className="wardrobe__toolbarLeft">
        {/* Placeholder: search is not wired to the list yet */}
        <Input
          className="wardrobe__search"
          size="large"
          prefix={<SearchOutlined />}
          placeholder={t(`${page}.searchPlaceholder`)}
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          allowClear
        />
        <Select<WardrobeVisibility>
          className="wardrobe__visibility"
          size="large"
          value={visibility}
          onChange={onVisibilityChange}
          popupMatchSelectWidth={false}
          labelRender={({ label }) => (
            <span className="wardrobe__selectLabel">
              <EyeOutlined /> {label}
            </span>
          )}
          options={[
            { value: "all", label: t(`${page}.visibilityAll`) },
            { value: "public", label: t(`${page}.visibilityPublic`) },
            { value: "private", label: t(`${page}.visibilityPrivate`) },
          ]}
        />
        {/* Placeholder: filter panel is not implemented yet */}
        <Button
          className="wardrobe__filters"
          size="large"
          icon={<FilterOutlined />}
        >
          {t("main.filters")}
        </Button>
      </div>
      <div className="wardrobe__toolbarRight">
        <span className="wardrobe__sortLabel">{t("main.sortBy")}</span>
        <Select<WardrobeSortOrder>
          className="wardrobe__sort"
          size="large"
          value={sortOrder}
          onChange={onSortChange}
          popupMatchSelectWidth={false}
          options={[
            { value: "newest", label: t("main.newestFirst") },
            { value: "oldest", label: t("main.oldestFirst") },
            { value: "titleAsc", label: t("main.titleAsc") },
            { value: "titleDesc", label: t("main.titleDesc") },
          ]}
        />
      </div>
    </div>
  );
};
