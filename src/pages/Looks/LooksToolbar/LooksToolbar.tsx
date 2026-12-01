import React from "react";
import { observer } from "mobx-react";
import { Button, Input, Select } from "antd";
import { EyeOutlined, FilterOutlined, SearchOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { looksStore, LooksSortOrder } from "../looksStore";

type VisibilityOption = "all" | "public" | "private";

export const LooksToolbar: React.FC = observer(() => {
  const { t } = useTranslation();

  const visibility: VisibilityOption = looksStore.showOnlyPrivateLooks
    ? "private"
    : looksStore.showPrivateLooks
      ? "all"
      : "public";

  const onVisibilityChange = (value: VisibilityOption): void => {
    looksStore.setShowPrivateLooks(value !== "public");
    looksStore.setShowOnlyPrivateLooks(value === "private");
  };

  return (
    <div className="looks__toolbar">
      <div className="looks__toolbarLeft">
        <Input
          className="looks__search"
          size="large"
          prefix={<SearchOutlined />}
          placeholder={t("looks.searchLooks")}
          value={looksStore.searchQuery}
          onChange={(e) => looksStore.setSearchQuery(e.target.value)}
          allowClear
        />
        <Select<VisibilityOption>
          className="looks__visibility"
          size="large"
          value={visibility}
          onChange={onVisibilityChange}
          popupMatchSelectWidth={false}
          labelRender={({ label }) => (
            <span className="looks__selectLabel">
              <EyeOutlined /> {label}
            </span>
          )}
          options={[
            { value: "all", label: t("looks.allLooks") },
            { value: "public", label: t("looks.publicLooks") },
            { value: "private", label: t("looks.privateLooks") },
          ]}
        />
        <Button
          className="looks__filters"
          size="large"
          icon={<FilterOutlined />}
        >
          {t("looks.filters")}
        </Button>
      </div>
      <div className="looks__toolbarRight">
        <span className="looks__sortLabel">{t("looks.sortBy")}</span>
        <Select<LooksSortOrder>
          className="looks__sort"
          size="large"
          value={looksStore.sortOrder}
          onChange={(value) => looksStore.setSortOrder(value)}
          popupMatchSelectWidth={false}
          options={[
            { value: "newest", label: t("looks.newestFirst") },
            { value: "oldest", label: t("looks.oldestFirst") },
            { value: "titleAsc", label: t("looks.titleAsc") },
            { value: "titleDesc", label: t("looks.titleDesc") },
          ]}
        />
      </div>
    </div>
  );
});
