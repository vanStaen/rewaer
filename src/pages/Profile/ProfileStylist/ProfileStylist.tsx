import React, { useEffect, useState } from "react";
import { Button, Popover, Spin, Tag, notification } from "antd";
import {
  DeleteOutlined,
  GlobalOutlined,
  LockOutlined,
  SkinOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";

import { TapTooltip } from "@components/TapTooltip/TapTooltip";
import { DetailCard } from "@pages/Items/ItemDetail/components/DetailCard/DetailCard";
import { looksStore } from "@pages/Looks/looksStore";
import {
  acceptSuggestion,
  declineSuggestion,
  fetchPendingSuggestions,
  fetchSentSuggestions,
  hideSentSuggestion,
} from "@pages/Looks/lookSuggestionApi";
import { profileStore } from "@stores/profileStore/profileStore";
import { userStore } from "@stores/userStore/userStore.js";
import {
  getLookCategoryLabel,
  getSeasonLabel,
} from "@pages/Looks/LookDetail/helpers/lookLabels";
import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import { useMediaUrl } from "@hooks/useMediaUrl";
import { notifyError } from "@helpers/notifyError";
import { getLookPath, getProfilePath, getStyleLookPath } from "@helpers/routes";
import { Item } from "@type/itemTypes";
import {
  LookSuggestion,
  LookSuggestionStatus,
} from "@type/lookSuggestionTypes";

import "./ProfileStylist.less";

interface ProfileStylistProps {
  /** Name of the visited user, shown in the copy */
  name: string;
  /** User name of the visited user, the look is created for them */
  userName?: string | null;
  /** On one's own profile, show the looks suggested by visitors instead */
  isMe?: boolean;
  /** The visited user only accepts looks from friends, and the visitor isn't one */
  friendsOnly?: boolean;
  /** The visitor is logged in, and may create looks */
  canStyle?: boolean;
}

// Tiles of the preview of a suggested look, on one line: the pictures of
// the items, the last tile being "+N" when they don't all fit
const PREVIEW_TILES = 4;

// Suggested looks shown at first, and added by each "Load more"
const LOOKS_PAGE = 2;

/**
 * A list of suggested looks, of which only the first ones show: the last one
 * shown fades out under a "Load more" button, that shows a few more.
 */
const FoldedList = <T,>({
  entries,
  renderEntry,
}: {
  entries: T[];
  renderEntry: (entry: T) => React.ReactNode;
}) => {
  const { t } = useTranslation();
  const [shown, setShown] = useState<number>(LOOKS_PAGE);
  const hasMore = entries.length > shown;
  return (
    <div
      className={`profileStylist__folded${
        hasMore ? " profileStylist__folded--more" : ""
      }`}
    >
      <ul className="profileStylist__list">
        {entries.slice(0, shown).map(renderEntry)}
      </ul>
      {hasMore && (
        <div className="profileStylist__loadMore">
          <Button
            size="small"
            className="profileStylist__decline"
            onClick={() => setShown(shown + LOOKS_PAGE)}
          >
            {t("profile.loadMoreLooks")}
          </Button>
        </div>
      )}
    </div>
  );
};

/** The picture of an item, bigger, with its title: in the tooltip */
const ItemZoom: React.FC<{ item: Item }> = ({ item }) => {
  const [url, isLoading] = useMediaUrl(item.mediaId, "items", "m");
  return (
    <div className="profileStylist__zoom" data-testid="item-zoom">
      <div className="profileStylist__zoomPicture">
        {url ? (
          <img src={url} alt={item.title} />
        ) : isLoading ? (
          <Spin />
        ) : (
          <SkinOutlined />
        )}
      </div>
      <span className="profileStylist__zoomTitle">{item.title}</span>
    </div>
  );
};

const ItemThumb: React.FC<{ item: Item }> = ({ item }) => {
  const [url, isLoading] = useMediaUrl(item.mediaId, "items", "t");
  return (
    // Hovered (tapped on touch screens), the picture shows bigger. The
    // medium picture is only loaded then: the tooltip renders its content
    // when first opened.
    <TapTooltip
      title={<ItemZoom item={item} />}
      color="var(--rw-surface)"
      mouseEnterDelay={0.2}
    >
      <span
        className="profileStylist__thumb"
        tabIndex={0}
        data-testid="suggestion-item"
      >
        {url ? (
          <img src={url} alt={item.title} loading="lazy" />
        ) : isLoading ? (
          <Spin size="small" />
        ) : (
          <SkinOutlined />
        )}
      </span>
    </TapTooltip>
  );
};

const SuggestionPreview: React.FC<{ suggestion: LookSuggestion }> = ({
  suggestion,
}) => {
  const { t } = useTranslation();
  // "+N" shows all the items, "Less" goes back to one line
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const count = suggestion.items.length;
  const isFolded = count > PREVIEW_TILES && !isExpanded;
  const shown = isFolded ? PREVIEW_TILES - 1 : count;
  return (
    <div className="profileStylist__thumbs" data-testid="suggestion-preview">
      {suggestion.items.slice(0, shown).map((item) => (
        <ItemThumb key={item.id} item={item} />
      ))}
      {count > PREVIEW_TILES && (
        <button
          type="button"
          className="profileStylist__thumb profileStylist__thumb--more"
          onClick={() => setIsExpanded(!isExpanded)}
          aria-expanded={isExpanded}
          aria-label={
            isExpanded
              ? t("profile.showFewerItems")
              : t("profile.showAllItems", { count })
          }
        >
          {isExpanded ? t("profile.less") : `+${count - shown}`}
        </button>
      )}
    </div>
  );
};

/** "Casual · Summer": the category and season of the look, if any */
const suggestionLabels = (
  suggestion: LookSuggestion,
  language: Language,
): string =>
  [
    getLookCategoryLabel(suggestion.category, language),
    getSeasonLabel(suggestion.season, language),
  ]
    .filter(Boolean)
    .join(" · ");

const STATUS_COLOR: Record<LookSuggestionStatus, string> = {
  pending: "gold",
  accepted: "green",
  declined: "default",
};

/** Loads the suggestions once, and keeps them in a state */
const useSuggestions = (load: () => Promise<LookSuggestion[]>) => {
  const [suggestions, setSuggestions] = useState<LookSuggestion[] | null>(null);
  useEffect(() => {
    let isMounted = true;
    load()
      .then((loaded) => {
        if (isMounted) setSuggestions(loaded);
      })
      .catch((err) => {
        console.error(err);
        if (isMounted) setSuggestions([]);
      });
    return () => {
      isMounted = false;
    };
  }, [load]);
  return [suggestions, setSuggestions] as const;
};

/**
 * On one's own profile: the looks visitors created, waiting for validation.
 * Accepted, a look is added to one's looks; declined, it goes away.
 */
const PendingSuggestions: React.FC = () => {
  const { t } = useTranslation();
  const language = (userStore.language ?? "en") as Language;
  const navigate = useNavigate();
  const [suggestions, setSuggestions] = useSuggestions(fetchPendingSuggestions);
  const [busyId, setBusyId] = useState<string | null>(null);
  // The look whose "Accept" asks whether it is public or private
  const [choosingId, setChoosingId] = useState<string | null>(null);

  /** Accepts (as a public or private look) or declines a suggestion */
  const moderate = async (
    suggestion: LookSuggestion,
    decision: "public" | "private" | "decline",
  ) => {
    setChoosingId(null);
    setBusyId(suggestion.id);
    try {
      if (decision !== "decline") {
        const look = await acceptSuggestion(
          suggestion.id,
          decision === "private",
        );
        looksStore.setIsOutOfDate(true);
        if (profileStore.userName) {
          profileStore.fetchProfileData(profileStore.userName, false);
        }
        // Rendered outside of the router: navigate, not a Link
        const key = `suggestion-${suggestion.id}`;
        notification.success({
          key,
          message:
            decision === "private"
              ? t("profile.suggestionAcceptedPrivate")
              : t("profile.suggestionAccepted"),
          description: (
            <button
              type="button"
              className="profileStylist__openLook"
              onClick={() => {
                notification.destroy(key);
                navigate(getLookPath(look.id));
              }}
            >
              {t("profile.openLook")}
            </button>
          ),
          placement: "bottomRight",
        });
      } else {
        await declineSuggestion(suggestion.id);
        notification.info({
          message: t("profile.suggestionDeclined"),
          placement: "bottomRight",
        });
      }
      setSuggestions(
        (current) => current?.filter((s) => s.id !== suggestion.id) ?? null,
      );
    } catch (err) {
      notifyError(err, t("profile.suggestionModerationFailed"));
    }
    setBusyId(null);
  };

  if (suggestions === null) {
    return (
      <div className="profileStylist__loading">
        <Spin size="small" />
      </div>
    );
  }
  if (suggestions.length === 0) {
    return (
      <p className="profileStylist__empty">{t("profile.noSuggestedLooks")}</p>
    );
  }
  return (
    <FoldedList
      entries={suggestions}
      renderEntry={(suggestion) => (
        <li
          key={suggestion.id}
          className="profileStylist__suggestion"
          data-testid="pending-suggestion"
        >
          <SuggestionPreview suggestion={suggestion} />
          <div className="profileStylist__suggestionInfo">
            <span className="profileStylist__suggestionTitle">
              {suggestion.title}
            </span>
            {suggestion.stylist?.userName && (
              <span className="profileStylist__suggestionMeta">
                {t("profile.styledBy")}{" "}
                <Link
                  to={getProfilePath(suggestion.stylist.userName)}
                  className="profileStylist__stylist"
                >
                  {suggestion.stylist.userName}
                </Link>
              </span>
            )}
          </div>
          {suggestionLabels(suggestion, language) && (
            <span className="profileStylist__suggestionMeta">
              {suggestionLabels(suggestion, language)}
            </span>
          )}
          {suggestion.note && (
            <p className="profileStylist__note">{suggestion.note}</p>
          )}
          <div className="profileStylist__suggestionActions">
            <Button
              size="small"
              className="profileStylist__decline"
              onClick={() => moderate(suggestion, "decline")}
              disabled={busyId !== null}
            >
              {t("profile.declineLook")}
            </Button>
            <Popover
              trigger="click"
              placement="topRight"
              open={choosingId === suggestion.id}
              onOpenChange={(open) =>
                setChoosingId(open ? suggestion.id : null)
              }
              title={t("profile.acceptLookAs")}
              content={
                <div
                  className="profileStylist__visibility"
                  data-testid="accept-visibility"
                >
                  <p className="profileStylist__visibilityText">
                    {t("profile.acceptLookAsDescription")}
                  </p>
                  <div className="profileStylist__visibilityActions">
                    <Button
                      size="small"
                      className="profileStylist__decline"
                      icon={<LockOutlined />}
                      onClick={() => moderate(suggestion, "private")}
                    >
                      {t("profile.privateLook")}
                    </Button>
                    <Button
                      size="small"
                      type="primary"
                      icon={<GlobalOutlined />}
                      onClick={() => moderate(suggestion, "public")}
                    >
                      {t("profile.publicLook")}
                    </Button>
                  </div>
                </div>
              }
            >
              <Button
                size="small"
                type="primary"
                loading={busyId === suggestion.id}
                disabled={busyId !== null && busyId !== suggestion.id}
                aria-haspopup="dialog"
                aria-expanded={choosingId === suggestion.id}
              >
                {t("profile.acceptLook")}
              </Button>
            </Popover>
          </div>
        </li>
      )}
    />
  );
};

/** On someone else's profile: the looks the visitor created for them */
const SentSuggestions: React.FC<{ userName: string; name: string }> = ({
  userName,
  name,
}) => {
  const { t } = useTranslation();
  const [load] = useState(() => () => fetchSentSuggestions(userName));
  const [suggestions, setSuggestions] = useSuggestions(load);
  // The look whose trash can asks whether to hide it forever
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  /** Hides an accepted look, for good: it goes away at once */
  const hide = async (suggestion: LookSuggestion) => {
    setConfirmingId(null);
    setSuggestions(
      (current) => current?.filter((s) => s.id !== suggestion.id) ?? null,
    );
    try {
      await hideSentSuggestion(suggestion.id);
    } catch (err) {
      setSuggestions((current) =>
        current
          ? [...current, suggestion].sort((a, b) => b.createdAt - a.createdAt)
          : current,
      );
      notifyError(err, t("profile.hideLookFailed"));
    }
  };

  if (!suggestions?.length) {
    return null;
  }
  return (
    <FoldedList
      entries={suggestions}
      renderEntry={(suggestion) => (
        <li
          key={suggestion.id}
          className="profileStylist__suggestion"
          data-testid="sent-suggestion"
        >
          <SuggestionPreview suggestion={suggestion} />
          <div className="profileStylist__suggestionInfo">
            <span className="profileStylist__suggestionTitle">
              {suggestion.title}
            </span>
            <span className="profileStylist__status">
              <Tag
                className="profileStylist__tag"
                color={STATUS_COLOR[suggestion.status]}
              >
                {t(`profile.suggestionStatus.${suggestion.status}`)}
              </Tag>
              {suggestion.status === "accepted" && (
                <Popover
                  trigger="click"
                  placement="topRight"
                  open={confirmingId === suggestion.id}
                  onOpenChange={(open) =>
                    setConfirmingId(open ? suggestion.id : null)
                  }
                  title={t("profile.hideLookForever")}
                  content={
                    <div
                      className="profileStylist__visibility"
                      data-testid="hide-confirm"
                    >
                      <p className="profileStylist__visibilityText">
                        {t("profile.hideLookForeverDescription", { name })}
                      </p>
                      <div className="profileStylist__visibilityActions">
                        <Button
                          size="small"
                          className="profileStylist__decline"
                          onClick={() => setConfirmingId(null)}
                        >
                          {t("profile.keepLook")}
                        </Button>
                        <Button
                          size="small"
                          type="primary"
                          danger
                          onClick={() => hide(suggestion)}
                        >
                          {t("profile.hideLookConfirm")}
                        </Button>
                      </div>
                    </div>
                  }
                >
                  <button
                    type="button"
                    className="profileStylist__hide"
                    aria-label={t("profile.hideLook")}
                    aria-haspopup="dialog"
                    aria-expanded={confirmingId === suggestion.id}
                    data-testid="hide-suggestion"
                  >
                    <DeleteOutlined />
                  </button>
                </Popover>
              )}
            </span>
          </div>
        </li>
      )}
    />
  );
};

/**
 * Visitors put together looks for the visited user, out of that user's
 * items. The looks wait for the user to validate them: on one's own profile,
 * this is where they are accepted or declined.
 */
export const ProfileStylist: React.FC<ProfileStylistProps> = ({
  name,
  userName = null,
  isMe = false,
  friendsOnly = false,
  canStyle = false,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const mayStyle = canStyle && !friendsOnly && Boolean(userName);

  return (
    <DetailCard
      className="profileStylist"
      title={
        <span className="profileStylist__title">
          <SkinOutlined className="profileStylist__icon" aria-hidden="true" />
          {isMe ? t("profile.styledForYou") : t("profile.styleThem", { name })}
        </span>
      }
    >
      <p className="profileStylist__text">
        {isMe
          ? t("profile.styledForYouDescription")
          : t("profile.styleThemDescription", { name })}
      </p>
      {isMe ? (
        <PendingSuggestions />
      ) : (
        <>
          {mayStyle && userName && (
            <SentSuggestions key={userName} userName={userName} name={name} />
          )}
          {friendsOnly ? (
            <p className="profileStylist__empty">
              {t("profile.looksFriendsOnly", { name })}
            </p>
          ) : (
            <Button
              type="primary"
              block
              disabled={!mayStyle}
              onClick={() => userName && navigate(getStyleLookPath(userName))}
            >
              {t("profile.createLookFor", { name })}
            </Button>
          )}
        </>
      )}
    </DetailCard>
  );
};
