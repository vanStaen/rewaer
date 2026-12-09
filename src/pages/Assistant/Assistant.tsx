import React, { useCallback, useEffect, useMemo, useState } from "react";
import { observer } from "mobx-react";
import { Link } from "react-router-dom";
import { Empty, Spin, notification } from "antd";
import { RobotOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { looksStore } from "@pages/Looks/looksStore";
import { itemsStore } from "@pages/Items/itemsStore";
import { postNewLook } from "@pages/Looks/lookApi";
import {
  Language,
  getCategoryLabel,
} from "@pages/Items/ItemDetail/helpers/itemLabels";
import { authStore } from "@stores/authStore/authStore.js";
import { pageStore } from "@stores/pageStore/pageStore.js";
import { userStore } from "@stores/userStore/userStore.js";
import { ErrorState } from "@components/ErrorState/ErrorState";
import { Item } from "@type/itemTypes";

import {
  AssistantOptions,
  LookProposal,
  generateLookProposals,
  getItemSlot,
  getUsableItems,
  seededRandom,
} from "./helpers/generateLooks";
import { AssistantControls } from "./components/AssistantControls";
import { ProposalCard } from "./components/ProposalCard";
import { nameProposals } from "./helpers/getLookName";

import "./Assistant.less";

/** Looks shown at once */
const VISIBLE_PROPOSALS = 6;
/** Looks computed per batch: the extra ones replace the skipped ones */
const PROPOSAL_POOL = VISIBLE_PROPOSALS * 3;

const newSeed = () => Math.floor(Math.random() * 2 ** 31);

/**
 * The assistant puts new looks together out of the user's items, following
 * what the user asks (items in few or no looks, favorites, season, colors,
 * an item to build around). Proposals are computed on the fly, in the
 * browser; the user saves the ones they like as looks.
 */
export const Assistant: React.FC = observer(() => {
  const { t, i18n } = useTranslation();
  const language = (userStore.language ?? "en") as Language;
  const gender: number | null = userStore.gender;

  const [options, setOptions] = useState<AssistantOptions>({
    focus: "forgotten",
    season: "any",
    colorMood: "any",
    anchorItemId: null,
    count: PROPOSAL_POOL,
  });
  const [seed, setSeed] = useState<number>(newSeed);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [saved, setSaved] = useState<Set<string>>(new Set());

  useEffect(() => {
    pageStore.setMenuSelected("assistant");
    window.scroll({ top: 0, left: 0 });
    itemsStore.loadItems();
    looksStore.loadLooks();
  }, []);

  useEffect(() => {
    if (authStore.hasAccess === false && !authStore.isCheckingAccess) {
      window.location.href = "../";
    }
  }, [authStore.hasAccess]);

  // Only the user's own items (the store may hold shared ones)
  const ownItems = useMemo(
    () =>
      itemsStore.items.filter(
        (item) =>
          !item.user?.id || parseInt(String(item.user.id)) === userStore.id,
      ),
    [itemsStore.items, userStore.id],
  );
  const usableItems = useMemo(() => getUsableItems(ownItems), [ownItems]);
  const uncategorizedCount = useMemo(
    () =>
      ownItems.filter((item) => item.active && getItemSlot(item) === null)
        .length,
    [ownItems],
  );

  const pool = useMemo(
    () =>
      generateLookProposals(
        ownItems,
        looksStore.looks,
        options,
        seededRandom(seed),
      ),
    // The looks saved here are only fetched again on "New ideas": saving one
    // must not reshuffle the proposals on screen
    [ownItems, looksStore.looks, options, seed],
  );

  // Names for the whole batch, so that they stay put and differ
  const names = useMemo(
    () => nameProposals(pool, options.season, t),
    // Named again in the language the user switches to
    [pool, options.season, t, i18n.language],
  );

  // New settings or new ideas: start from a fresh batch
  useEffect(() => setDismissed(new Set()), [pool]);

  const visible = pool
    .filter((proposal) => !dismissed.has(proposal.key))
    .slice(0, VISIBLE_PROPOSALS);

  const getItemSubtitle = useCallback(
    (item: Item) =>
      [item.brand, getCategoryLabel(item.category, gender, language)]
        .filter(Boolean)
        .join(" · "),
    [gender, language],
  );

  const handleSave = async (proposal: LookProposal, title: string) => {
    try {
      await postNewLook({
        title,
        season: options.season === "any" ? undefined : options.season,
        // A look showing a private item stays private
        private: proposal.items.some((item) => item.private),
        items: proposal.items.map((item) => Number(item.id)),
      });
      setSaved((prev) => new Set(prev).add(proposal.key));
      looksStore.setIsOutOfDate(true);
      notification.success({
        message: t("assistant.lookSaved"),
        placement: "bottomRight",
      });
    } catch (err) {
      // postNewLook already notified the user
      console.error(err);
    }
  };

  const isLoading = itemsStore.isLoading || looksStore.isLoading;
  const error = itemsStore.error ?? looksStore.error;

  const renderProposals = () => {
    if (isLoading) {
      return (
        <div className="assistant__loading">
          <Spin />
        </div>
      );
    }
    if (visible.length === 0) {
      return (
        <Empty
          className="assistant__empty"
          image={<RobotOutlined className="assistant__emptyIcon" />}
          description={
            <>
              <strong>
                {pool.length === 0 && usableItems.length < 2
                  ? t("assistant.emptyTitle")
                  : t("assistant.noMoreTitle")}
              </strong>
              <br />
              {pool.length === 0 && usableItems.length < 2
                ? t("assistant.emptyText")
                : t("assistant.noMoreText")}
            </>
          }
        />
      );
    }
    return (
      <div className="assistant__grid">
        {visible.map((proposal) => (
          <ProposalCard
            // A new name (other season or language) resets the card
            key={`${seed}-${proposal.key}-${names.get(proposal.key)}`}
            proposal={proposal}
            defaultTitle={names.get(proposal.key) ?? ""}
            isSaved={saved.has(proposal.key)}
            getItemSubtitle={getItemSubtitle}
            onSave={(title) => handleSave(proposal, title)}
            onDismiss={() =>
              setDismissed((prev) => new Set(prev).add(proposal.key))
            }
          />
        ))}
      </div>
    );
  };

  return (
    <div className="assistant">
      <div className="assistant__page">
        <header className="assistant__header">
          <h1 className="assistant__title">{t("assistant.title")}</h1>
          <p className="assistant__tagline">{t("assistant.tagline")}</p>
        </header>

        {error !== null ? (
          <ErrorState
            error={error}
            onRetry={() => {
              itemsStore.retryItems();
              looksStore.retryLooks();
            }}
          />
        ) : (
          <>
            <AssistantControls
              options={options}
              items={usableItems}
              language={language}
              getItemSubtitle={getItemSubtitle}
              onChange={(change) =>
                setOptions((prev) => ({ ...prev, ...change }))
              }
              onShuffle={() => {
                if (looksStore.isOutOfDate) looksStore.loadLooks();
                setSeed(newSeed());
              }}
            />

            {!isLoading && uncategorizedCount > 0 && (
              <p className="assistant__hint">
                {t("assistant.uncategorized", { count: uncategorizedCount })}{" "}
                <Link to="/items/quickedits">{t("assistant.tagThem")}</Link>
              </p>
            )}

            {renderProposals()}
          </>
        )}
      </div>
    </div>
  );
});
