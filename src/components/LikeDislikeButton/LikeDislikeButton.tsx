import React, { useState } from "react";
import { LikeOutlined, DislikeOutlined } from "@ant-design/icons";
import { Tooltip } from "antd";

import { userStore } from "@stores/userStore/userStore.js";
import { profileStore } from "@stores/profileStore/profileStore";
import { Reaction, Reactions, reactToElement } from "./reactToElement";
import { postNotificationLikeDislike } from "./postNotificationLikeDislike";
import { TooltipLike } from "./ToolTipLike";

import "./LikeDislikeButton.less";

type UserId = number | string;

interface LikeDislikeButtonProps {
  id: number | string;
  type: "look" | "item";
  mediaId?: string | null;
  arrayLikes?: UserId[] | null;
  arrayDislikes?: UserId[] | null;
  profile?: boolean;
  /** Only show the counts: the user cannot like or dislike */
  readOnly?: boolean;
  /** Called with the saved likes and dislikes, to keep the stores in sync */
  onChange?: (reactions: Reactions) => void;
}

const toIds = (ids: UserId[] | null | undefined): number[] =>
  (ids ?? []).map(Number);

const without = (ids: number[], userId: number) =>
  ids.filter((id) => id !== userId);

export const LikeDislikeButton: React.FC<LikeDislikeButtonProps> = ({
  id,
  type,
  mediaId,
  arrayLikes,
  arrayDislikes,
  profile,
  readOnly = false,
  onChange,
}) => {
  const [reactions, setReactions] = useState<Reactions>({
    likes: toIds(arrayLikes),
    dislikes: toIds(arrayDislikes),
  });
  const [isSaving, setIsSaving] = useState(false);

  const userId = Number(userStore.id);
  const userHasLiked = reactions.likes.includes(userId);
  const userHasDisliked = reactions.dislikes.includes(userId);
  const userNotifiedId = profileStore.id ? profileStore.id : userStore.id;

  const react = async (reaction: Reaction) => {
    if (readOnly || isSaving || !userStore.id) return;
    const previous = reactions;
    // Show the change right away, then use what the server saved
    setReactions({
      likes: [
        ...without(reactions.likes, userId),
        ...(reaction === "like" ? [userId] : []),
      ],
      dislikes: [
        ...without(reactions.dislikes, userId),
        ...(reaction === "dislike" ? [userId] : []),
      ],
    });
    setIsSaving(true);
    try {
      const saved = await reactToElement(type, id, reaction);
      const savedIds = {
        likes: toIds(saved.likes),
        dislikes: toIds(saved.dislikes),
      };
      setReactions(savedIds);
      onChange?.(savedIds);
      if (reaction) {
        postNotificationLikeDislike(
          type,
          reaction === "like",
          mediaId,
          userNotifiedId,
          id,
        );
      }
    } catch (error) {
      console.error(error);
      setReactions(previous);
    } finally {
      setIsSaving(false);
    }
  };

  const likeClickHandler = () => react(userHasLiked ? null : "like");
  const dislikeClickHandler = () => react(userHasDisliked ? null : "dislike");

  const { likes, dislikes } = reactions;

  const containerClassName = profile
    ? "likeContainerProfile"
    : type === "item"
      ? "likeContainerCardItem"
      : "likeContainerCard";

  if (readOnly) {
    // Only show the reactions there are: likes in green, dislikes in red
    return (
      <div className={containerClassName}>
        {likes.length > 0 && (
          <Tooltip
            title={<TooltipLike userIds={likes} />}
            placement="bottom"
            rootClassName="rwTooltip--touch"
          >
            <div
              className={`like likeReadOnly iconGreen ${
                type === "item" && dislikes.length > 0 ? "itemSpacer" : ""
              }`}
              data-testid="likeButton"
            >
              <LikeOutlined />
              <div className="likeCount">{likes.length}</div>
            </div>
          </Tooltip>
        )}
        {dislikes.length > 0 && (
          <Tooltip
            title={<TooltipLike userIds={dislikes} />}
            placement="bottom"
            rootClassName="rwTooltip--touch"
          >
            <div
              className="like likeReadOnly iconRed"
              data-testid="dislikeButton"
            >
              <DislikeOutlined />
              <div className="likeCount">{dislikes.length}</div>
            </div>
          </Tooltip>
        )}
      </div>
    );
  }

  return (
    <div className={containerClassName}>
      <Tooltip
        title={likes.length === 0 ? null : <TooltipLike userIds={likes} />}
        placement="bottom"
      >
        <div
          className={`like ${
            userHasLiked
              ? "iconGreen"
              : likes.length === 0
                ? "iconGreenHover lightGreyed"
                : "iconGreenHover greyed"
          } ${type === "item" ? "itemSpacer" : ""}`}
          onClick={likeClickHandler}
          data-testid="likeButton"
        >
          <LikeOutlined />
          <div className="likeCount">{likes.length}</div>
        </div>
      </Tooltip>
      <Tooltip
        title={
          dislikes.length === 0 ? null : <TooltipLike userIds={dislikes} />
        }
        placement="bottom"
      >
        <div
          className={`like ${
            userHasDisliked
              ? "iconRed"
              : dislikes.length === 0
                ? "iconRedHover lightGreyed"
                : "iconRedHover greyed"
          }`}
          onClick={dislikeClickHandler}
          data-testid="dislikeButton"
        >
          <DislikeOutlined />
          <div className="likeCount">{dislikes.length}</div>
        </div>
      </Tooltip>
    </div>
  );
};
