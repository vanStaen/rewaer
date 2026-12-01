import React from "react";
import { Button } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { UploadModal } from "@components/UploadModal/UploadModal";

export type ElementHeaderType = "items" | "looks";

export interface ElementHeaderProps {
  type: ElementHeaderType;
  total: number;
}

const getTranslationKeys = (type: ElementHeaderType) => {
  if (type === "items") {
    return {
      title: "items.yourItems",
      count: "items.itemsCount",
      tagline: "items.tagline",
      buttonLabel: "items.addAnItem",
    };
  }
  return {
    title: "looks.yourLooks",
    count: "looks.looksCount",
    tagline: "looks.tagline",
    buttonLabel: "looks.createALook",
  };
};

export const ElementHeader: React.FC<ElementHeaderProps> = ({
  type,
  total,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const keys = getTranslationKeys(type);
  const className = `${type}__header`;
  const headingClassName = `${type}__heading`;
  const titleRowClassName = `${type}__titleRow`;
  const titleClassName = `${type}__title`;
  const countClassName = `${type}__count`;
  const countTestId = `${type}-count`;
  const taglineClassName = `${type}__tagline`;

  return (
    <div className={className}>
      <div className={headingClassName}>
        <div className={titleRowClassName}>
          <h1 className={titleClassName}>{t(keys.title)}</h1>
          <span className={countClassName} data-testid={countTestId}>
            {t(keys.count, { count: total })}
          </span>
        </div>
        <p className={taglineClassName}>{t(keys.tagline)}</p>
      </div>
      {type === "looks" ? (
        <Button
          type="primary"
          size="large"
          icon={<PlusOutlined />}
          onClick={() => navigate("/looks/create")}
          className="upload-button"
        >
          {t(keys.buttonLabel)}
        </Button>
      ) : (
        <UploadModal
          page={type}
          trigger="button"
          triggerLabel={t(keys.buttonLabel)}
        />
      )}
    </div>
  );
};
