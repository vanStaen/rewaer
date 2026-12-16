import React, { useState } from "react";
import { Avatar } from "antd";
import { UserAddOutlined } from "@ant-design/icons";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";

import { TapTooltip } from "@components/TapTooltip/TapTooltip";
import { userStore } from "@stores/userStore/userStore.js";
import { Item } from "@type/itemTypes";
import { DetailCard } from "../DetailCard/DetailCard";
import { Friend, FriendAvatar } from "./FriendAvatar";
import { ManageFriendsModal } from "./ManageFriendsModal";

import "./ItemFriendsCard.less";

const MAX_VISIBLE_AVATARS = 5;

interface ItemFriendsCardProps {
  item: Item;
}

export const ItemFriendsCard: React.FC<ItemFriendsCardProps> = observer(
  ({ item }) => {
    const { t } = useTranslation();
    const [isModalOpen, setIsModalOpen] = useState(false);

    const sharedWith = Object.values(item.sharedWith ?? {}).map(Number);
    const friends: Friend[] = userStore.friends ?? [];
    const friendsWithAccess = friends.filter((friend) =>
      sharedWith.includes(Number(friend.id)),
    );

    return (
      <DetailCard
        className="itemFriendsCard"
        title={t("itemDetail.friendsWithAccess")}
        description={
          friendsWithAccess.length === 0 ? (
            t("itemDetail.noFriends")
          ) : (
            <div className="itemFriendsCard__friends">
              <Avatar.Group max={{ count: MAX_VISIBLE_AVATARS }} size={28}>
                {friendsWithAccess.map((friend) => (
                  <TapTooltip title={friend.userName} key={friend.id}>
                    <span>
                      <FriendAvatar friend={friend} size={28} />
                    </span>
                  </TapTooltip>
                ))}
              </Avatar.Group>
              {t("itemDetail.friendsCount", {
                count: friendsWithAccess.length,
              })}
            </div>
          )
        }
        action={
          <button
            type="button"
            className="itemFriendsCard__manage"
            onClick={() => setIsModalOpen(true)}
          >
            <UserAddOutlined />
            {t("itemDetail.manage")}
          </button>
        }
      >
        <ManageFriendsModal
          item={item}
          sharedWith={sharedWith}
          open={isModalOpen}
          onClose={() => setIsModalOpen(false)}
        />
      </DetailCard>
    );
  },
);
