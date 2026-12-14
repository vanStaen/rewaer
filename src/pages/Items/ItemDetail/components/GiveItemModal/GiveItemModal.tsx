import React, { useState } from "react";
import { Button, Modal, notification } from "antd";
import { GiftOutlined } from "@ant-design/icons";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { userStore } from "@stores/userStore/userStore.js";
import { Item } from "@type/itemTypes";
import { ITEMS_PATH } from "@helpers/routes";
import { notifyError } from "@helpers/notifyError";
import { confirmDialog } from "@helpers/confirmAction";
import { itemsStore } from "../../../itemsStore";
import { transferItem } from "../../../itemApi";
import { Friend, FriendAvatar } from "../ItemFriendsCard/FriendAvatar";

import "./GiveItemModal.less";

interface GiveItemModalProps {
  item: Item;
  open: boolean;
  onClose: () => void;
}

/** Lets the owner of an item give it to one of their friends. */
export const GiveItemModal: React.FC<GiveItemModalProps> = observer(
  ({ item, open, onClose }) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [modal, contextHolder] = Modal.useModal();
    const [pendingId, setPendingId] = useState<number | null>(null);
    const friends: Friend[] = userStore.friends ?? [];

    const give = async (friend: Friend) => {
      const friendId = Number(friend.id);
      setPendingId(friendId);
      try {
        await transferItem(item.id, friendId);
        notification.success({
          message: t("itemDetail.giveSuccess", { userName: friend.userName }),
          placement: "bottomRight",
        });
        itemsStore.setIsOutOfDate(true);
        onClose();
        navigate(ITEMS_PATH);
      } catch (error) {
        notifyError(error);
      }
      setPendingId(null);
    };

    const confirmGive = (friend: Friend) =>
      confirmDialog(modal.confirm, {
        icon: <GiftOutlined />,
        title: t("itemDetail.giveConfirmTitle", { userName: friend.userName }),
        content: t("itemDetail.giveConfirmContent", {
          userName: friend.userName,
        }),
        okText: t("itemDetail.give"),
        cancelText: t("itemDetail.cancel"),
        danger: false,
        onOk: () => give(friend),
      });

    return (
      <Modal
        className="giveItem"
        title={t("itemDetail.giveItemTitle")}
        open={open}
        centered
        footer={null}
        onCancel={onClose}
      >
        {contextHolder}
        {friends.length === 0 ? (
          <p className="giveItem__text">{t("itemDetail.noFriendsToGive")}</p>
        ) : (
          <>
            <p className="giveItem__text">{t("itemDetail.giveItemIntro")}</p>
            <ul className="giveItem__list">
              {friends.map((friend) => {
                const friendId = Number(friend.id);
                return (
                  <li className="giveItem__friend" key={friendId}>
                    <FriendAvatar friend={friend} size={36} />
                    <span className="giveItem__name">{friend.userName}</span>
                    <Button
                      size="small"
                      loading={pendingId === friendId}
                      disabled={pendingId !== null && pendingId !== friendId}
                      onClick={() => confirmGive(friend)}
                    >
                      {t("itemDetail.give")}
                    </Button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </Modal>
    );
  },
);
