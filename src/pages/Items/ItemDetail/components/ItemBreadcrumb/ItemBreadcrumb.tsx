import React from "react";
import { ArrowLeftOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import "./ItemBreadcrumb.less";

interface ItemBreadcrumbProps {
  title: string;
  onBack: () => void;
  /** Label of the back link, "All items" by default */
  backLabel?: string;
}

export const ItemBreadcrumb: React.FC<ItemBreadcrumbProps> = ({
  title,
  onBack,
  backLabel,
}) => {
  const { t } = useTranslation();

  return (
    <nav className="itemBreadcrumb" aria-label="Breadcrumb">
      <button type="button" className="itemBreadcrumb__back" onClick={onBack}>
        <ArrowLeftOutlined className="itemBreadcrumb__arrow" />
        {backLabel ?? t("itemDetail.allItems")}
      </button>
      <span className="itemBreadcrumb__separator" aria-hidden="true">
        /
      </span>
      <span className="itemBreadcrumb__current" aria-current="page">
        {title}
      </span>
    </nav>
  );
};
