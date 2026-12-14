import React, { useState } from "react";
import { Dropdown, Modal, notification } from "antd";
import type { MenuProps } from "antd";
import {
  DeleteOutlined,
  EllipsisOutlined,
  EyeInvisibleOutlined,
  EyeOutlined,
  GiftOutlined,
  HeartFilled,
  HeartOutlined,
  StopOutlined,
  UndoOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { Item } from "@type/itemTypes";
import { itemsStore } from "../../../itemsStore";
import { deleteItem } from "../../../itemApi";
import { useItemUpdater } from "../../hooks/useItemUpdater";
import { ITEMS_PATH } from "@helpers/routes";
import { notifyError } from "@helpers/notifyError";
import { ConfirmActionKind, confirmAction } from "@helpers/confirmAction";
import { GiveItemModal } from "../GiveItemModal/GiveItemModal";

interface ItemActionsMenuProps {
  item: Item;
}

export const ItemActionsMenu: React.FC<ItemActionsMenuProps> = ({ item }) => {
  const { t } = useTranslation();
  const [modal, contextHolder] = Modal.useModal();
  const updateItem = useItemUpdater();
  const navigate = useNavigate();
  const [isGiveModalOpen, setIsGiveModalOpen] = useState(false);

  const confirm = (action: ConfirmActionKind, onOk: () => unknown) =>
    confirmAction(modal.confirm, { type: "items", action, t, onOk });

  const handleDelete = async () => {
    try {
      await deleteItem(item.id);
      notification.success({
        message: t("items.deletedSuccess"),
        placement: "bottomRight",
      });
      itemsStore.setIsOutOfDate(true);
      navigate(ITEMS_PATH);
    } catch (error) {
      notifyError(error);
    }
  };

  const menuItems: MenuProps["items"] = [
    ...(item.active
      ? [
          {
            key: "favorite",
            icon: item.favorite ? <HeartFilled /> : <HeartOutlined />,
            label: item.favorite
              ? t("main.removeFromFavorites")
              : t("main.markAsFavorite"),
          },
          {
            key: "private",
            icon: item.private ? <EyeOutlined /> : <EyeInvisibleOutlined />,
            label: item.private ? t("main.makePublic") : t("main.makePrivate"),
          },
          {
            key: "give",
            icon: <GiftOutlined />,
            label: t("itemDetail.giveItem"),
          },
          { type: "divider" as const },
          {
            key: "archive",
            icon: <StopOutlined />,
            label: t("main.archive"),
            danger: true,
          },
        ]
      : [
          {
            key: "restore",
            icon: <UndoOutlined />,
            label: t("main.restore"),
          },
        ]),
    {
      key: "delete",
      icon: <DeleteOutlined />,
      label: t("main.delete"),
      danger: true,
    },
  ];

  const onMenuClick: MenuProps["onClick"] = ({ key }) => {
    switch (key) {
      case "favorite":
        updateItem({ favorite: !item.favorite });
        break;
      case "private":
        updateItem({ private: !item.private });
        break;
      case "give":
        setIsGiveModalOpen(true);
        break;
      case "archive":
        confirm("archive", () => updateItem({ active: false }));
        break;
      case "restore":
        confirm("restore", () => updateItem({ active: true }));
        break;
      case "delete":
        confirm("delete", handleDelete);
        break;
    }
  };

  return (
    <>
      {contextHolder}
      <Dropdown
        menu={{ items: menuItems, onClick: onMenuClick }}
        trigger={["click"]}
        placement="bottomRight"
      >
        <button
          type="button"
          className="itemHeader__button itemHeader__button--icon"
          aria-label={t("main.moreActions")}
        >
          <EllipsisOutlined />
        </button>
      </Dropdown>
      <GiveItemModal
        item={item}
        open={isGiveModalOpen}
        onClose={() => setIsGiveModalOpen(false)}
      />
    </>
  );
};
