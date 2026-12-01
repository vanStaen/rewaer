import React, { useState } from "react";
import { Button, Modal, notification } from "antd";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";

import { userStore } from "@stores/userStore/userStore.js";
import { Item } from "@type/itemTypes";
import { itemsStore } from "../../../itemsStore";
import { updateItemSharedWith } from "../../api/updateItemSharedWith";
import { postNotificationItemShared } from "../../api/postNotificationItemShared";
import { Friend, FriendAvatar } from "./FriendAvatar";

// Notification type sent to a friend when an item is shared with them
const NOTIFICATION_ITEM_SHARED = 6;

interface ManageFriendsModalProps {
  item: Item;
  sharedWith: number[];
  open: boolean;
  onClose: () => void;
}

export const ManageFriendsModal: React.FC<ManageFriendsModalProps> = observer(
  ({ item, sharedWith, open, onClose }) => {
    const { t } = useTranslation();
    const [pendingId, setPendingId] = useState<number | null>(null);
    const friends: Friend[] = userStore.friends ?? [];

    const updateSharedWith = async (
      friendId: number,
      newSharedWith: number[],
      notify: boolean,
    ) => {
      setPendingId(friendId);
      try {
        await updateItemSharedWith(item.id, newSharedWith);
        if (notify) {
          await postNotificationItemShared(
            NOTIFICATION_ITEM_SHARED,
            item.mediaId,
            friendId,
            item.id,
          );
        }
        itemsStore.setSelectedItem({ ...item, sharedWith: newSharedWith });
        itemsStore.setIsOutOfDate(true);
      } catch (error) {
        notification.error({
          message: (error as Error).message,
          placement: "bottomRight",
        });
      }
      setPendingId(null);
    };

    const share = (friendId: number) =>
      updateSharedWith(friendId, [...sharedWith, friendId], true);

    const unshare = (friendId: number) =>
      updateSharedWith(
        friendId,
        sharedWith.filter((id) => id !== friendId),
        false,
      );

    const withAccess = friends.filter((friend) =>
      sharedWith.includes(Number(friend.id)),
    );
    const withoutAccess = friends.filter(
      (friend) => !sharedWith.includes(Number(friend.id)),
    );

    const renderFriend = (friend: Friend, hasAccess: boolean) => {
      const friendId = Number(friend.id);
      return (
        <li className="manageFriends__friend" key={friendId}>
          <FriendAvatar friend={friend} size={36} />
          <span className="manageFriends__name">{friend.userName}</span>
          <Button
            size="small"
            loading={pendingId === friendId}
            disabled={pendingId !== null && pendingId !== friendId}
            onClick={() => (hasAccess ? unshare(friendId) : share(friendId))}
            className={hasAccess ? "" : "manageFriends__share"}
            type={hasAccess ? "default" : "primary"}
          >
            {hasAccess ? t("itemDetail.remove") : t("itemDetail.share")}
          </Button>
        </li>
      );
    };

    return (
      <Modal
        className="manageFriends"
        title={t("itemDetail.manageFriends")}
        open={open}
        centered
        footer={null}
        onCancel={onClose}
      >
        {friends.length === 0 ? (
          <p className="manageFriends__empty">{t("itemDetail.noFriendsYet")}</p>
        ) : (
          <>
            {withAccess.length > 0 && (
              <>
                <h3 className="manageFriends__heading">
                  {t("itemDetail.hasAccess")}
                </h3>
                <ul className="manageFriends__list">
                  {withAccess.map((friend) => renderFriend(friend, true))}
                </ul>
              </>
            )}
            {withoutAccess.length > 0 && (
              <>
                <h3 className="manageFriends__heading">
                  {t("itemDetail.canShareWith")}
                </h3>
                <ul className="manageFriends__list">
                  {withoutAccess.map((friend) => renderFriend(friend, false))}
                </ul>
              </>
            )}
          </>
        )}
      </Modal>
    );
  },
);
