import React from "react";
import { Dropdown, Modal, notification } from "antd";
import type { MenuProps } from "antd";
import {
  DeleteOutlined,
  EllipsisOutlined,
  EyeInvisibleOutlined,
  EyeOutlined,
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
import { confirmDelete } from "@helpers/confirmDelete";

interface ItemActionsMenuProps {
  item: Item;
}

export const ItemActionsMenu: React.FC<ItemActionsMenuProps> = ({ item }) => {
  const { t } = useTranslation();
  const [modal, contextHolder] = Modal.useModal();
  const updateItem = useItemUpdater();
  const navigate = useNavigate();

  const confirm = (
    title: string,
    okText: string,
    onOk: () => Promise<unknown>,
    danger = false,
  ) =>
    modal.confirm({
      title,
      okText,
      cancelText: t("main.cancel"),
      okButtonProps: { danger },
      centered: true,
      onOk,
    });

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
      case "archive":
        confirm(
          t("items.archiveConfirm"),
          t("main.archive"),
          () => updateItem({ active: false }),
          true,
        );
        break;
      case "restore":
        confirm(t("items.restoreConfirm"), t("main.restore"), () =>
          updateItem({ active: true }),
        );
        break;
      case "delete":
        confirmDelete(modal.confirm, {
          title: t("items.deleteConfirm"),
          content: t("items.deleteConfirmText"),
          okText: t("main.delete"),
          cancelText: t("main.cancel"),
          onOk: handleDelete,
        });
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
    </>
  );
};
