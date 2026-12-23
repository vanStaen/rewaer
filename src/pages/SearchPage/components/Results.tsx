import React from "react";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";

import { userStore } from "@stores/userStore/userStore";
import {
  Language,
  getCategoryLabel,
  getColorsLabel,
} from "@pages/Items/ItemDetail/helpers/itemLabels";
import {
  getLookCategoryLabel,
  getSeasonLabel,
} from "@pages/Looks/LookDetail/helpers/lookLabels";
import { MOODBOARD_BUCKET } from "@type/inspirationTypes";
import {
  SearchInspiration,
  SearchItem,
  SearchLook,
  SearchUser,
} from "../postSearch";
import { Highlight } from "../helpers/Highlight";
import {
  getInspirationLink,
  getItemLink,
  getLookLink,
  getUserLink,
  isOwnedBy,
  isSharedWith,
} from "../helpers/resultLinks";
import { ResultCard } from "./ResultCard";
import { ResultPicture } from "./ResultPicture";

const joinParts = (parts: Array<string | null | undefined>): string =>
  parts.filter((part): part is string => Boolean(part)).join(" · ");

interface SectionProps {
  title: string;
  count: number;
  variant: "users" | "elements";
  children: React.ReactNode;
}

const ResultSection: React.FC<SectionProps> = ({
  title,
  count,
  variant,
  children,
}) => (
  <section className="search__section">
    <h2 className="search__sectionTitle">
      {title}
      <span className="search__sectionCount">{count}</span>
    </h2>
    <div className={`search__grid search__grid--${variant}`}>{children}</div>
  </section>
);

export const UserResults: React.FC<{ users: SearchUser[]; query: string }> = ({
  users,
  query,
}) => {
  const { t } = useTranslation();
  return (
    <ResultSection
      title={t("search.users")}
      count={users.length}
      variant="users"
    >
      {users.map((user) => {
        const fullName = [user.firstName, user.lastName]
          .filter(Boolean)
          .join(" ");
        return (
          <ResultCard
            key={user.id}
            variant="user"
            testId="search-user"
            to={getUserLink(user.userName)}
            picture={
              <ResultPicture
                mediaId={user.avatar}
                bucket="users"
                alt={user.userName}
                className="search__picture--round"
              />
            }
            title={<Highlight text={user.userName} query={query} />}
            subtitle={
              fullName ? <Highlight text={fullName} query={query} /> : null
            }
          />
        );
      })}
    </ResultSection>
  );
};

export const ItemResults: React.FC<{ items: SearchItem[]; query: string }> =
  observer(({ items, query }) => {
    const { t } = useTranslation();
    const language = (userStore.language ?? "en") as Language;
    return (
      <ResultSection
        title={t("search.items")}
        count={items.length}
        variant="elements"
      >
        {items.map((item) => {
          const isOwn = isOwnedBy(item.user, userStore.id);
          const badges = [
            isOwn && item.private ? t("search.private") : null,
            isOwn && item.active === false ? t("search.archived") : null,
            isSharedWith(item, userStore.id) ? t("search.shared") : null,
          ].filter((badge): badge is string => Boolean(badge));
          const details = joinParts([
            getCategoryLabel(item.category, userStore.gender, language),
            getColorsLabel(item.colors ?? [], language),
            item.size,
          ]);
          return (
            <ResultCard
              key={item.id}
              variant="element"
              testId="search-item"
              to={getItemLink(item, userStore.id)}
              badges={badges}
              picture={
                <ResultPicture
                  mediaId={item.mediaId}
                  bucket="items"
                  alt={item.title}
                />
              }
              title={<Highlight text={item.title} query={query} />}
              subtitle={
                item.brand || details ? (
                  <>
                    {item.brand && (
                      <span className="search__brand">
                        <Highlight text={item.brand} query={query} />
                      </span>
                    )}
                    {item.brand && details && " · "}
                    {details}
                  </>
                ) : null
              }
              meta={
                !isOwn && item.user?.userName
                  ? t("search.by", { userName: item.user.userName })
                  : null
              }
            />
          );
        })}
      </ResultSection>
    );
  });

export const LookResults: React.FC<{ looks: SearchLook[]; query: string }> =
  observer(({ looks, query }) => {
    const { t } = useTranslation();
    const language = (userStore.language ?? "en") as Language;
    return (
      <ResultSection
        title={t("search.looks")}
        count={looks.length}
        variant="elements"
      >
        {looks.map((look) => {
          const isOwn = isOwnedBy(look.user, userStore.id);
          const itemCount = look.items?.length ?? 0;
          const badges = [
            isOwn && look.private ? t("search.private") : null,
            isOwn && look.active === false ? t("search.archived") : null,
          ].filter((badge): badge is string => Boolean(badge));
          const details = joinParts([
            getLookCategoryLabel(look.category, language),
            getSeasonLabel(look.season, language),
            itemCount > 0 ? t("items.itemsCount", { count: itemCount }) : null,
          ]);
          return (
            <ResultCard
              key={look.id}
              variant="element"
              testId="search-look"
              to={getLookLink(look, userStore.id)}
              badges={badges}
              picture={
                <ResultPicture
                  mediaId={look.mediaId}
                  itemMediaIds={look.itemMediaIds}
                  bucket="looks"
                  alt={look.title}
                />
              }
              title={<Highlight text={look.title} query={query} />}
              subtitle={details || null}
              meta={
                !isOwn && look.user?.userName
                  ? t("search.by", { userName: look.user.userName })
                  : null
              }
            />
          );
        })}
      </ResultSection>
    );
  });

export const InspirationResults: React.FC<{
  inspirations: SearchInspiration[];
  query: string;
}> = observer(({ inspirations, query }) => {
  const { t } = useTranslation();
  return (
    <ResultSection
      title={t("search.inspirations")}
      count={inspirations.length}
      variant="elements"
    >
      {inspirations.map((inspiration) => {
        const isOwn = isOwnedBy(inspiration.user, userStore.id);
        const title = inspiration.text?.trim() || t("search.inspiration");
        // Why it was found, when it is not by its note
        const match =
          joinParts(inspiration.matchedTags ?? []) ||
          inspiration.matchedComment;
        return (
          <ResultCard
            key={inspiration.id}
            variant="element"
            testId="search-inspiration"
            to={getInspirationLink(inspiration, userStore.id)}
            badges={isOwn && inspiration.private ? [t("search.private")] : []}
            picture={
              <ResultPicture
                mediaId={inspiration.mediaId}
                bucket={MOODBOARD_BUCKET}
                alt={title}
              />
            }
            title={<Highlight text={title} query={query} />}
            subtitle={match ? <Highlight text={match} query={query} /> : null}
            meta={
              !isOwn && inspiration.user?.userName
                ? t("search.by", { userName: inspiration.user.userName })
                : null
            }
          />
        );
      })}
    </ResultSection>
  );
});
