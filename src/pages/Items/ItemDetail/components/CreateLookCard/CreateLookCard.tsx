import React from "react";
import { Button } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import "./CreateLookCard.less";

interface CreateLookCardProps {
  /** Item pre-selected when opening the "Create a look" page */
  itemId?: number | string;
  /** Texts of the card, the item detail ones by default */
  title?: string;
  text?: string;
  /** Content shown between the text and the button */
  children?: React.ReactNode;
  className?: string;
}

export const CreateLookCard: React.FC<CreateLookCardProps> = ({
  itemId,
  title,
  text,
  children,
  className,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <section className={`createLookCard ${className ?? ""}`.trim()}>
      <h2 className="createLookCard__title">
        {title ?? t("itemDetail.ctaTitle")}
      </h2>
      <p className="createLookCard__text">{text ?? t("itemDetail.ctaText")}</p>
      {children}
      <Button
        type="primary"
        size="large"
        icon={<PlusOutlined />}
        className="upload-button"
        onClick={() =>
          navigate(itemId ? `/looks/create?item=${itemId}` : "/looks/create")
        }
      >
        {t("looks.createALook")}
      </Button>
    </section>
  );
};
