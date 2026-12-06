import React, { useCallback, useEffect, useMemo, useState } from "react";
import { observer } from "mobx-react";
import { Input, notification } from "antd";
import { ArrowLeftOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";

import { authStore } from "@stores/authStore/authStore.js";
import { pageStore } from "@stores/pageStore/pageStore.js";
import { userStore } from "@stores/userStore/userStore.js";
import { profileStore } from "@stores/profileStore/profileStore";
import { getProfileInfo } from "@stores/profileStore/getProfileInfo";
import { getCategoryLabel } from "@pages/Items/ItemDetail/helpers/itemLabels";
import { fetchUserWardrobe } from "@pages/UserWardrobe/userWardrobeApi";
import { notifyError } from "@helpers/notifyError";
import { getProfilePath } from "@helpers/routes";
import { Item } from "@type/itemTypes";

import { postSuggestion } from "../lookSuggestionApi";
import { getStatusMessageKey } from "../CreateLook/helpers/getStatusMessageKey";
import { ItemsPanel } from "../CreateLook/components/ItemsPanel";
import { ItemPickerModal } from "../CreateLook/components/ItemPickerModal";
import { LookDetailsCard } from "../CreateLook/components/LookDetailsCard";

import "../CreateLook/CreateLook.less";

type Language = "en" | "de" | "fr";

const NOTE_MAX_LENGTH = 500;

/** What the page shows of the user the look is created for */
interface Owner {
  firstName: string | null;
  gender: number | null;
}

/**
 * The user `userName`: from their profile when it is the one loaded (the
 * visitor comes from it), else asked to the server. Null while loading.
 */
const useOwner = (userName: string): Owner | null => {
  const isProfileLoaded =
    profileStore.userName === userName &&
    profileStore.id !== null &&
    !profileStore.isLoading;
  const [fetched, setFetched] = useState<{
    userName: string;
    owner: Owner;
  } | null>(null);

  useEffect(() => {
    if (isProfileLoaded) return;
    let isMounted = true;
    getProfileInfo(userName)
      .then((profile: { firstName?: string | null; gender?: number }) => {
        if (isMounted) {
          setFetched({
            userName,
            owner: {
              firstName: profile.firstName ?? null,
              gender: profile.gender ?? null,
            },
          });
        }
      })
      .catch((err: unknown) => {
        console.error(err);
        // Not found, offline…: the user name is shown instead
        if (isMounted) {
          setFetched({ userName, owner: { firstName: null, gender: null } });
        }
      });
    return () => {
      isMounted = false;
    };
  }, [userName, isProfileLoaded]);

  if (isProfileLoaded) {
    return { firstName: profileStore.firstName, gender: profileStore.gender };
  }
  return fetched?.userName === userName ? fetched.owner : null;
};

/**
 * Page to create a look for another user (/user/:username/style), out of the
 * items of their wardrobe the visitor may see. It looks like the page to
 * create one's own looks. Once sent, the look waits for the user to
 * validate it.
 */
export const StyleLook: React.FC = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const userName = useParams().username ?? "";

  const [items, setItems] = useState<Item[]>([]);
  const [isLoadingItems, setIsLoadingItems] = useState<boolean>(true);
  const [selectedItemIds, setSelectedItemIds] = useState<number[]>([]);
  const [isPickerOpen, setIsPickerOpen] = useState<boolean>(false);
  const [title, setTitle] = useState<string>("");
  const [category, setCategory] = useState<string | null>(null);
  const [season, setSeason] = useState<string | null>(null);
  const [note, setNote] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const language = (userStore.language ?? "en") as Language;
  // The user is called by their first name (the user name if they have none)
  const owner = useOwner(userName);
  const name = owner ? owner.firstName || userName : "";
  const gender: number | null = owner?.gender ?? null;

  useEffect(() => {
    pageStore.setMenuSelected("looks");
    window.scroll({ top: 0, left: 0 });
  }, []);

  useEffect(() => {
    if (authStore.hasAccess === false && !authStore.isCheckingAccess) {
      window.location.href = "../";
    }
  }, [authStore.hasAccess]);

  // Styling oneself happens on the page to create a look
  useEffect(() => {
    if (userStore.userName && userStore.userName === userName) {
      navigate("/looks/create", { replace: true });
    }
  }, [userName, userStore.userName]);

  useEffect(() => {
    let isMounted = true;
    setIsLoadingItems(true);
    fetchUserWardrobe("items", userName)
      .then((wardrobe) => {
        if (isMounted) setItems(wardrobe as unknown as Item[]);
      })
      .catch((err) => {
        notifyError(err);
        if (isMounted) setItems([]);
      })
      .finally(() => {
        if (isMounted) setIsLoadingItems(false);
      });
    return () => {
      isMounted = false;
    };
  }, [userName]);

  const selectedItems = useMemo(
    () =>
      selectedItemIds
        .map((id) => items.find((item) => Number(item.id) === id))
        .filter((item): item is Item => Boolean(item)),
    [selectedItemIds, items],
  );

  const getItemSubtitle = useCallback(
    (item: Item) =>
      [item.brand, getCategoryLabel(item.category, gender, language)]
        .filter(Boolean)
        .join(" · "),
    [gender, language],
  );

  const statusInput = {
    mode: "items" as const,
    hasPhoto: false,
    hasItems: selectedItems.length > 0,
    hasTitle: title.trim().length > 0,
  };
  const isReady = statusInput.hasItems && statusInput.hasTitle && !isSubmitting;

  const goBack = () => navigate(getProfilePath(userName));

  const handleSend = async () => {
    if (!isReady) return;
    setIsSubmitting(true);
    try {
      await postSuggestion({
        userName,
        title: title.trim(),
        items: selectedItemIds,
        category,
        season,
        note: note.trim() || null,
      });
      notification.success({
        message: t("styleLook.sent", { name }),
        description: t("styleLook.sentDescription", { name }),
        placement: "bottomRight",
      });
      goBack();
    } catch (err) {
      console.error(err);
      notifyError(err, t("styleLook.sendFailed"));
      setIsSubmitting(false);
    }
  };

  return (
    <div className="createLook">
      <div className="createLook__page">
        <nav className="createLook__breadcrumb" aria-label="Breadcrumb">
          <button
            type="button"
            className="createLook__breadcrumbBack"
            onClick={goBack}
          >
            <ArrowLeftOutlined className="createLook__breadcrumbArrow" />
            {name}
          </button>
          <span className="createLook__breadcrumbSeparator" aria-hidden="true">
            /
          </span>
          <span className="createLook__breadcrumbCurrent" aria-current="page">
            {t("profile.createLookFor", { name })}
          </span>
        </nav>

        <header className="createLook__header">
          <h1 className="createLook__title">
            {t("profile.createLookFor", { name })}
          </h1>
          <p className="createLook__tagline">
            {t("styleLook.tagline", { name })}
          </p>
        </header>

        <div className="createLook__layout">
          <div className="createLook__visual">
            <ItemsPanel
              selectedItems={selectedItems}
              getItemSubtitle={getItemSubtitle}
              onAddItems={() => setIsPickerOpen(true)}
              onRemoveItem={(id) =>
                setSelectedItemIds((prev) =>
                  prev.filter((value) => value !== id),
                )
              }
              emptyDescription={t("styleLook.noItemsYetDesc", { name })}
            />
            <p className="createLook__hint">
              {t("styleLook.itemsTip", { name })}
            </p>
          </div>

          <div className="createLook__side">
            <LookDetailsCard
              title={title}
              category={category}
              season={season}
              language={language}
              onTitleChange={setTitle}
              onCategoryChange={setCategory}
              onSeasonChange={setSeason}
              description={t("styleLook.lookDetailsDesc", { name })}
            >
              <div className="createLook__field">
                <label htmlFor="style-look-note" className="createLook__label">
                  {t("styleLook.note", { name })}
                </label>
                <Input.TextArea
                  id="style-look-note"
                  value={note}
                  maxLength={NOTE_MAX_LENGTH}
                  showCount
                  autoSize={{ minRows: 3, maxRows: 8 }}
                  placeholder={t("styleLook.notePlaceholder")}
                  onChange={(e) => setNote(e.target.value)}
                  className="createLook__input"
                />
              </div>
            </LookDetailsCard>
            <aside className="createLook__note">
              <h3 className="createLook__noteTitle">
                {t("styleLook.moderationTitle", { name })}
              </h3>
              <p className="createLook__noteText">
                {t("styleLook.moderationText", { name })}
              </p>
            </aside>
          </div>
        </div>

        <div className="createLook__actionBar">
          <p className="createLook__status" aria-live="polite">
            {isReady
              ? t("styleLook.statusReady", { name })
              : t(getStatusMessageKey(statusInput))}
          </p>
          <div className="createLook__actions">
            <button
              type="button"
              className="createLook__button createLook__button--secondary createLook__button--large"
              onClick={goBack}
              disabled={isSubmitting}
            >
              {t("main.cancel")}
            </button>
            <button
              type="button"
              className="createLook__button createLook__button--primary createLook__button--large"
              onClick={handleSend}
              disabled={!isReady}
              data-testid="style-look-submit"
            >
              {isSubmitting
                ? t("styleLook.sending")
                : t("styleLook.send", { name })}
            </button>
          </div>
        </div>
      </div>

      <ItemPickerModal
        open={isPickerOpen}
        items={items}
        isLoading={isLoadingItems}
        selectedIds={selectedItemIds}
        getItemSubtitle={getItemSubtitle}
        title={t("styleLook.pickerTitle", { name })}
        emptyText={t("styleLook.noItemsInWardrobe", { name })}
        searchPlaceholder={t("styleLook.searchItems", { name })}
        onConfirm={(ids) => {
          setSelectedItemIds(ids);
          setIsPickerOpen(false);
        }}
        onClose={() => setIsPickerOpen(false)}
      />
    </div>
  );
});
