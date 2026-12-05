import React from "react";
import { Dropdown, Modal } from "antd";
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

import { ConfirmActionKind, confirmAction } from "@helpers/confirmAction";

export interface ElementCardMenuProps {
  type: "items" | "looks";
  isActive: boolean;
  isFavorited: boolean;
  isPrivate: boolean;
  onFavoriteToggle: () => void;
  onPrivateToggle: () => void;
  onArchive: (restore: boolean) => void;
  onDelete: () => void;
}

export const ElementCardMenu: React.FC<ElementCardMenuProps> = ({
  isActive,
  isFavorited,
  isPrivate,
  onFavoriteToggle,
  onPrivateToggle,
  onArchive,
  onDelete,
  type,
}) => {
  const { t } = useTranslation();
  const [modal, contextHolder] = Modal.useModal();

  const confirm = (action: ConfirmActionKind, onOk: () => unknown) =>
    confirmAction(modal.confirm, { type, action, t, onOk });

  const menuItems: MenuProps["items"] = isActive
    ? [
        {
          key: "favorite",
          icon: isFavorited ? <HeartFilled /> : <HeartOutlined />,
          label: isFavorited
            ? t("main.removeFromFavorites")
            : t("main.markAsFavorite"),
        },
        {
          key: "private",
          icon: isPrivate ? <EyeOutlined /> : <EyeInvisibleOutlined />,
          label: isPrivate ? t("main.makePublic") : t("main.makePrivate"),
        },
        { type: "divider" },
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
        { type: "divider" },
        {
          key: "delete",
          icon: <DeleteOutlined />,
          label: t("main.delete"),
          danger: true,
        },
      ];

  const onMenuClick: MenuProps["onClick"] = ({ key, domEvent }) => {
    domEvent.stopPropagation();
    switch (key) {
      case "favorite":
        onFavoriteToggle();
        break;
      case "private":
        onPrivateToggle();
        break;
      case "archive":
        confirm("archive", () => onArchive(false));
        break;
      case "restore":
        confirm("restore", () => onArchive(true));
        break;
      case "delete":
        confirm("delete", onDelete);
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
          className="card__menuButton"
          aria-label={t("main.moreActions")}
          onClick={(e) => e.stopPropagation()}
        >
          <EllipsisOutlined />
        </button>
      </Dropdown>
    </>
  );
};
