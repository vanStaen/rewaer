import React, { useState } from "react";
import { observer } from "mobx-react";
import { Popover } from "antd";
import { SmileOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { userStore } from "@stores/userStore/userStore.js";
import { EMOJI_CATEGORIES } from "../helpers/emojis";

/** Most favorites shown: two rows of the grid */
export const FAVORITE_EMOJIS_MAX = 16;

interface EmojiPickerProps {
  /** Called with the emoji picked: the picker stays open for more */
  onPick: (emoji: string) => void;
  disabled?: boolean;
}

const EmojiGroup: React.FC<{
  title: string;
  emojis: readonly string[];
  onPick: (emoji: string) => void;
}> = ({ title, emojis, onPick }) => (
  <section className="emojiPicker__group" aria-label={title}>
    <h4 className="emojiPicker__title">{title}</h4>
    <div className="emojiPicker__grid">
      {emojis.map((emoji) => (
        <button
          key={emoji}
          type="button"
          className="emojiPicker__emoji"
          onClick={() => onPick(emoji)}
          aria-label={emoji}
        >
          {emoji}
        </button>
      ))}
    </div>
  </section>
);

/**
 * Button of the composer opening the emojis: the favorites (the emojis
 * the user sends the most) first, then all of them by category.
 */
export const EmojiPicker: React.FC<EmojiPickerProps> = observer(
  ({ onPick, disabled }) => {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);
    const favorites: string[] = (userStore.favoriteEmojis ?? []).slice(
      0,
      FAVORITE_EMOJIS_MAX,
    );

    const content = (
      <div className="emojiPicker">
        {favorites.length > 0 && (
          <EmojiGroup
            title={t("inbox.emojis.favorites")}
            emojis={favorites}
            onPick={onPick}
          />
        )}
        {EMOJI_CATEGORIES.map(({ key, emojis }) => (
          <EmojiGroup
            key={key}
            title={t(`inbox.emojis.${key}`)}
            emojis={emojis}
            onPick={onPick}
          />
        ))}
      </div>
    );

    return (
      <Popover
        content={content}
        trigger="click"
        placement="topLeft"
        open={open && !disabled}
        onOpenChange={setOpen}
        arrow={false}
      >
        <button
          type="button"
          className="inboxThread__emojiButton"
          aria-label={t("inbox.emojis.open")}
          title={t("inbox.emojis.open")}
          aria-expanded={open}
          disabled={disabled}
        >
          <SmileOutlined />
        </button>
      </Popover>
    );
  },
);
