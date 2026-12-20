import React, { useEffect, useState } from "react";
import { Button, Input, Spin, notification } from "antd";
import {
  BulbOutlined,
  CloseOutlined,
  LinkOutlined,
  PictureOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { isAcceptedImage } from "@helpers/picture/acceptedImageTypes";
import { Link } from "react-router-dom";
import { observer } from "mobx-react";

import { DetailCard } from "@pages/Items/ItemDetail/components/DetailCard/DetailCard";
import { notifyError } from "@helpers/notifyError";
import { useMediaUrl } from "@hooks/useMediaUrl";
import { usePickImage } from "@hooks/usePickImage";
import { MOODBOARD_PATH } from "@helpers/routes";
import { profileStore } from "@stores/profileStore/profileStore";
import {
  Inspiration,
  LinkedItem,
  LinkedSelection,
  MOODBOARD_BUCKET,
} from "@type/inspirationTypes";
import { addInspiration, fetchMoodboard } from "@pages/Moodboard/moodboardApi";
import { useInspirationPicture } from "@pages/Moodboard/useInspirationPicture";
import { isInvalidInspirationLink } from "@pages/Moodboard/AddInspiration/helpers/getAddInspirationStatus";
import { LinkedElementsField } from "@pages/Moodboard/LinkedElements/LinkedElementsField";
import { useItemSubtitle } from "@pages/Moodboard/LinkedElements/useLinkables";

import "./ProfileInspiration.less";

interface ProfileInspirationProps {
  /** Name of the visited user, shown in the copy */
  name: string;
  /** Id of the visited user, the inspiration is sent to them */
  userId?: number | string | null;
  /** On one's own profile, show the inspirations sent by visitors instead */
  isMe?: boolean;
  /**
   * The visited user only accepts inspirations from friends, and the visitor
   * isn't one
   */
  friendsOnly?: boolean;
}

// Latest inspirations sent by visitors shown on one's own profile
const RECEIVED_SHOWN = 4;
// None received yet: empty frames show where they will appear
const RECEIVED_PLACEHOLDERS_WHEN_EMPTY = 2;
const TEXT_MAX_LENGTH = 280;
const NO_LINK: LinkedSelection = { items: [], looks: [] };

const ReceivedThumb: React.FC<{ inspiration: Inspiration }> = ({
  inspiration,
}) => {
  const [url, isLoading] = useMediaUrl(
    inspiration.mediaId,
    MOODBOARD_BUCKET,
    "t",
  );
  return (
    <Link
      to={MOODBOARD_PATH}
      className="profileInspiration__thumb"
      title={inspiration.uploader.userName}
      data-testid="received-inspiration"
    >
      {url ? (
        <img src={url} alt={inspiration.text ?? ""} loading="lazy" />
      ) : isLoading ? (
        <Spin size="small" />
      ) : (
        <BulbOutlined />
      )}
    </Link>
  );
};

/** Empty, decorative frames that pad the thumbnails */
const ThumbPlaceholders: React.FC<{ count: number }> = ({ count }) => (
  <>
    {Array.from({ length: count }, (_, index) => (
      <span
        key={index}
        className="profileInspiration__thumb profileInspiration__thumb--placeholder"
        aria-hidden="true"
        data-testid="received-inspiration-placeholder"
      />
    ))}
  </>
);

/** On one's own profile: the latest inspirations visitors sent */
const ReceivedInspirations: React.FC = () => {
  const { t } = useTranslation();
  const [received, setReceived] = useState<Inspiration[] | null>(null);

  useEffect(() => {
    let isMounted = true;
    fetchMoodboard()
      .then((inspirations) => {
        if (isMounted) {
          setReceived(inspirations.filter((i) => i.source === "visitors"));
        }
      })
      .catch((err) => {
        console.error(err);
        if (isMounted) setReceived([]);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  if (received === null) {
    return (
      <div className="profileInspiration__loading">
        <Spin size="small" />
      </div>
    );
  }
  if (received.length === 0) {
    return (
      <>
        <div className="profileInspiration__received">
          <ThumbPlaceholders count={RECEIVED_PLACEHOLDERS_WHEN_EMPTY} />
        </div>
        <p className="profileInspiration__empty">
          {t("profile.noInspirations")}
        </p>
      </>
    );
  }
  const shown = received.slice(0, RECEIVED_SHOWN);
  return (
    <>
      <div className="profileInspiration__received">
        {shown.map((inspiration) => (
          <ReceivedThumb key={inspiration.id} inspiration={inspiration} />
        ))}
        <ThumbPlaceholders count={RECEIVED_SHOWN - shown.length} />
      </div>
      <Link to={MOODBOARD_PATH} className="profileInspiration__seeAll">
        {t("profile.seeMoodboard", { count: received.length })}
      </Link>
    </>
  );
};

/**
 * On someone else's profile: send them an inspiration, linked to some of
 * their items (the ones the profile shows)
 */
const SendInspiration: React.FC<{
  name: string;
  userId: number | string;
}> = observer(({ name, userId }) => {
  const { t } = useTranslation();
  const getItemSubtitle = useItemSubtitle(profileStore.gender);
  // The items of the visited user, as their profile shows them: the profile
  // loads the first ones, the picker loads them all when it opens
  const theirItems: LinkedItem[] = (profileStore.items ?? []) as LinkedItem[];
  const loadAllItems = () =>
    profileStore.loadElements("items", profileStore.itemsCount);
  const [linked, setLinked] = useState<LinkedSelection>(NO_LINK);
  const picture = useInspirationPicture();
  const [link, setLink] = useState<string>("");
  const [text, setText] = useState<string>("");
  const [isSending, setIsSending] = useState<boolean>(false);
  const isLinkInvalid = isInvalidInspirationLink(link);
  const canSend =
    Boolean(picture.mediaId) &&
    !picture.isUploading &&
    !isLinkInvalid &&
    !isSending;

  const pickFile = (file?: File) => {
    if (isAcceptedImage(file)) picture.choose(file);
  };
  const { pickImage, inputProps } = usePickImage({ onPick: pickFile });

  const send = async () => {
    if (!canSend) return;
    setIsSending(true);
    try {
      await addInspiration({
        userId,
        mediaId: picture.mediaId,
        link: link.trim() || null,
        text: text.trim() || null,
        items: linked.items,
      });
      picture.markSaved();
      picture.remove();
      setLink("");
      setText("");
      setLinked(NO_LINK);
      notification.success({
        message: t("profile.inspirationSent", { name }),
        placement: "bottomRight",
      });
    } catch (err) {
      notifyError(err, t("profile.inspirationSendFailed"));
    }
    setIsSending(false);
  };

  return (
    <>
      <input
        {...inputProps}
        className="profileInspiration__fileInput"
        data-testid="profile-inspiration-file-input"
        tabIndex={-1}
        aria-hidden="true"
      />
      {picture.previewUrl ? (
        <div className="profileInspiration__preview">
          <img src={picture.previewUrl} alt={t("addInspiration.pictureAlt")} />
          {picture.isUploading && (
            <div className="profileInspiration__uploading">
              <Spin />
            </div>
          )}
          <button
            type="button"
            className="profileInspiration__removePicture"
            onClick={picture.remove}
            aria-label={t("addInspiration.remove")}
            disabled={isSending}
          >
            <CloseOutlined />
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="profileInspiration__picture"
          onClick={pickImage}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            pickFile(e.dataTransfer?.files?.[0]);
          }}
        >
          <PictureOutlined className="profileInspiration__pictureIcon" />
          <span>{t("profile.inspirationPicture")}</span>
        </button>
      )}
      <Input
        className="profileInspiration__link"
        prefix={<LinkOutlined aria-hidden="true" />}
        placeholder={t("profile.inspirationLinkPlaceholder")}
        aria-label={t("profile.inspirationLinkPlaceholder")}
        value={link}
        status={isLinkInvalid ? "error" : undefined}
        onChange={(e) => setLink(e.target.value)}
      />
      <Input.TextArea
        className="profileInspiration__note"
        placeholder={t("profile.inspirationNotePlaceholder")}
        aria-label={t("profile.inspirationNotePlaceholder")}
        value={text}
        maxLength={TEXT_MAX_LENGTH}
        autoSize={{ minRows: 2, maxRows: 4 }}
        onChange={(e) => setText(e.target.value)}
      />
      {profileStore.itemsCount > 0 && (
        <div className="profileInspiration__items">
          <LinkedElementsField
            buttonLabel={t("inspirationLinks.pickTheirItems", { name })}
            pickerTitle={t("inspirationLinks.pickTheirItems", { name })}
            items={theirItems}
            isLoading={profileStore.elementsLoading.items}
            onOpen={loadAllItems}
            selection={linked}
            onChange={setLinked}
            getItemSubtitle={getItemSubtitle}
            disabled={isSending}
          />
        </div>
      )}
      <Button
        type="primary"
        block
        disabled={!canSend}
        loading={isSending}
        onClick={send}
      >
        {t("profile.sendInspiration", { name })}
      </Button>
    </>
  );
});

/**
 * Inspirations on the profile: visitors send the visited user a picture
 * (with an optional link and note, and some of the user's items) of a look, which lands, private, on that
 * user's moodboard. On one's own profile, the latest ones received are shown.
 */
export const ProfileInspiration: React.FC<ProfileInspirationProps> = ({
  name,
  userId,
  isMe = false,
  friendsOnly = false,
}) => {
  const { t } = useTranslation();

  if (!isMe && !userId) return null;

  const renderContent = () => {
    if (isMe) return <ReceivedInspirations />;
    if (friendsOnly) {
      return (
        <p className="profileInspiration__empty">
          {t("profile.inspirationsFriendsOnly", { name })}
        </p>
      );
    }
    return <SendInspiration name={name} userId={userId as number | string} />;
  };

  return (
    <DetailCard
      className="profileInspiration"
      title={
        <span className="profileInspiration__title">
          <BulbOutlined
            className="profileInspiration__icon"
            aria-hidden="true"
          />
          {isMe
            ? t("profile.inspiredForYou")
            : t("profile.inspireThem", { name })}
        </span>
      }
    >
      <p className="profileInspiration__text">
        {isMe
          ? t("profile.inspiredForYouDescription")
          : t("profile.inspireThemDescription", { name })}
      </p>
      {renderContent()}
    </DetailCard>
  );
};
