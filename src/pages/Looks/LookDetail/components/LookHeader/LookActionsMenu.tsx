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

import { Look } from "@type/lookTypes";
import { looksStore } from "../../../looksStore";
import { deleteLook } from "../../../lookApi";
import { useLookUpdater } from "../../hooks/useLookUpdater";
import { LOOKS_PATH } from "@helpers/routes";
import { notifyError } from "@helpers/notifyError";

interface LookActionsMenuProps {
  look: Look;
}

export const LookActionsMenu: React.FC<LookActionsMenuProps> = ({ look }) => {
  const { t } = useTranslation();
  const [modal, contextHolder] = Modal.useModal();
  const updateLook = useLookUpdater();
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
      await deleteLook(look.id);
      notification.success({
        message: t("looks.deletedSuccess"),
        placement: "bottomRight",
      });
      looksStore.setIsOutOfDate(true);
      navigate(LOOKS_PATH);
    } catch (error) {
      notifyError(error);
    }
  };

  const menuItems: MenuProps["items"] = [
    ...(look.active
      ? [
          {
            key: "favorite",
            icon: look.favorite ? <HeartFilled /> : <HeartOutlined />,
            label: look.favorite
              ? t("main.removeFromFavorites")
              : t("main.markAsFavorite"),
          },
          {
            key: "private",
            icon: look.private ? <EyeOutlined /> : <EyeInvisibleOutlined />,
            label: look.private ? t("main.makePublic") : t("main.makePrivate"),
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
        updateLook({ favorite: !look.favorite });
        break;
      case "private":
        updateLook({ private: !look.private });
        break;
      case "archive":
        confirm(
          t("looks.archiveConfirm"),
          t("main.archive"),
          () => updateLook({ active: false }),
          true,
        );
        break;
      case "restore":
        confirm(t("looks.restoreConfirm"), t("main.restore"), () =>
          updateLook({ active: true }),
        );
        break;
      case "delete":
        modal.confirm({
          className: "rwConfirm",
          icon: <DeleteOutlined />,
          title: t("looks.deleteConfirm"),
          content: t("looks.deleteConfirmText"),
          okText: t("main.delete"),
          cancelText: t("main.cancel"),
          okButtonProps: { danger: true },
          centered: true,
          width: 400,
          autoFocusButton: "cancel",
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
          className="lookHeader__button lookHeader__button--icon"
          aria-label={t("main.moreActions")}
        >
          <EllipsisOutlined />
        </button>
      </Dropdown>
    </>
  );
};
