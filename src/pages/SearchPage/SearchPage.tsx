import React, { useCallback, useEffect, useRef, useState } from "react";
import { observer } from "mobx-react";
import { Input, Spin } from "antd";
import { MehOutlined, SearchOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";

import { SearchResults, normalizeResults, postSearch } from "./postSearch";
import { postSearchMore } from "./postSearchMore";
import {
  UserResults,
  ItemResults,
  LookResults,
  InspirationResults,
} from "./components/Results";
import { isOwnedBy } from "./helpers/resultLinks";
import { isFeatureHidden } from "@helpers/features";
import { userStore } from "@stores/userStore/userStore";
import { pageStore } from "@stores/pageStore/pageStore";
import { useKeyboardOpen } from "@hooks/useKeyboardOpen";

import "./SearchPage.less";

// Delay between the last keystroke and the search as you type
const TYPING_DELAY = 300;

type Status = "idle" | "loading" | "done" | "error";
type Filter = "all" | "users" | "items" | "looks" | "inspirations";

const FILTERS: Filter[] = ["all", "users", "items", "looks", "inspirations"];

/** Users who hid their moodboard in the settings are not led to it */
const withoutHiddenMoodboard = (results: SearchResults): SearchResults =>
  isFeatureHidden("moodboard")
    ? normalizeResults({
        ...results,
        inspirations: results.inspirations.filter(
          ({ user }) => !isOwnedBy(user, userStore.id),
        ),
      })
    : results;

export const SearchPage: React.FC = observer(() => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQuery = (searchParams.get("q") ?? "").trim();

  const [query, setQuery] = useState<string>(urlQuery);
  // Query of the results shown (used to highlight the matches)
  const [resultsQuery, setResultsQuery] = useState<string>("");
  const [results, setResults] = useState<SearchResults | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [filter, setFilter] = useState<Filter>("all");

  // Only the answer of the latest request is shown
  const requestId = useRef(0);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // On phones the page fills the screen above the keyboard while typing, and
  // its content scrolls on its own (SearchPage.less)
  const isKeyboardOpen = useKeyboardOpen();
  const typingScrollTop = useRef(0);

  // Keep the place in the results when the keyboard closes and the whole
  // page scrolls again
  useEffect(() => {
    if (!isKeyboardOpen && typingScrollTop.current > 0) {
      window.scrollTo(0, typingScrollTop.current);
    }
    typingScrollTop.current = 0;
  }, [isKeyboardOpen]);

  const handleContentScroll = (e: React.UIEvent<HTMLDivElement>): void => {
    if (isKeyboardOpen) typingScrollTop.current = e.currentTarget.scrollTop;
  };

  useEffect(() => {
    pageStore.setMenuSelected("search");
    return () => {
      if (typingTimer.current) clearTimeout(typingTimer.current);
    };
  }, []);

  const cancelTyping = (): void => {
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = null;
  };

  const reset = (): void => {
    cancelTyping();
    requestId.current += 1;
    setResults(null);
    setResultsQuery("");
    setStatus("idle");
  };

  const runSearch = useCallback(
    async (text: string, fullSearch: boolean): Promise<void> => {
      const searchText = text.trim();
      if (!searchText) return;
      const id = ++requestId.current;
      setStatus("loading");
      try {
        const response = fullSearch
          ? await postSearchMore(searchText)
          : await postSearch(searchText);
        if (id !== requestId.current) return;
        setResults(withoutHiddenMoodboard(response));
        setResultsQuery(searchText);
        setStatus("done");
      } catch (error) {
        if (id !== requestId.current) return;
        console.error(error);
        setResults(null);
        setStatus("error");
      }
    },
    [],
  );

  // Search submitted from the menu bar, or with Enter (/search?q=...)
  useEffect(() => {
    setQuery(urlQuery);
    if (urlQuery) {
      cancelTyping();
      runSearch(urlQuery, true);
    } else {
      reset();
    }
  }, [urlQuery]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const value = e.target.value;
    setQuery(value);
    cancelTyping();
    if (!value.trim()) {
      reset();
      if (urlQuery) setSearchParams({}, { replace: true });
      return;
    }
    typingTimer.current = setTimeout(
      () => runSearch(value, false),
      TYPING_DELAY,
    );
  };

  const handleSubmit = (): void => {
    const value = query.trim();
    cancelTyping();
    if (!value) return;
    if (value === urlQuery) {
      runSearch(value, true);
    } else {
      // The effect on the URL runs the search
      setSearchParams({ q: value }, { replace: true });
    }
  };

  const counts: Record<Filter, number> = {
    all: results?.count ?? 0,
    users: results?.users.length ?? 0,
    items: results?.items.length ?? 0,
    looks: results?.looks.length ?? 0,
    inspirations: results?.inspirations.length ?? 0,
  };
  const activeFilter = counts[filter] > 0 ? filter : "all";
  const shows = (type: Filter): boolean =>
    counts[type] > 0 && (activeFilter === "all" || activeFilter === type);

  const renderContent = (): React.ReactNode => {
    if (status === "error") {
      return (
        <div className="search__state">
          <MehOutlined className="search__stateIcon" />
          {t("search.error")}
        </div>
      );
    }
    if (status === "loading" && !results) {
      return (
        <div className="search__state">
          <Spin size="large" />
        </div>
      );
    }
    if (!results) {
      return (
        <div className="search__state">
          <SearchOutlined className="search__stateIcon" />
          {t("search.startTyping")}
        </div>
      );
    }
    if (results.count === 0) {
      return (
        <div className="search__state" data-testid="search-no-results">
          <MehOutlined className="search__stateIcon" />
          {t("search.noResults", { query: resultsQuery })}
        </div>
      );
    }
    return (
      <div
        className={`search__results ${
          status === "loading" ? "search__results--loading" : ""
        }`.trim()}
      >
        <div className="search__filters" role="tablist">
          {FILTERS.filter((type) => type === "all" || counts[type] > 0).map(
            (type) => (
              <button
                key={type}
                type="button"
                role="tab"
                aria-selected={activeFilter === type}
                className={`search__filter ${
                  activeFilter === type ? "search__filter--active" : ""
                }`.trim()}
                onClick={() => setFilter(type)}
              >
                {t(`search.${type}`)}
                <span className="search__filterCount">{counts[type]}</span>
              </button>
            ),
          )}
        </div>

        {shows("users") && (
          <UserResults users={results.users} query={resultsQuery} />
        )}
        {shows("items") && (
          <ItemResults items={results.items} query={resultsQuery} />
        )}
        {shows("looks") && (
          <LookResults looks={results.looks} query={resultsQuery} />
        )}
        {shows("inspirations") && (
          <InspirationResults
            inspirations={results.inspirations}
            query={resultsQuery}
          />
        )}
      </div>
    );
  };

  return (
    <div className="search__main">
      <div
        className={`search__page ${
          isKeyboardOpen ? "search__page--typing" : ""
        }`.trim()}
      >
        {/* First for screen readers and the keyboard; at the bottom of the
            screen on phones held upright (SearchPage.less) */}
        <div className="search__toolbar">
          <Input
            className="search__input"
            size="large"
            autoFocus
            allowClear
            value={query}
            placeholder={t("search.placeholder")}
            aria-label={t("search.placeholder")}
            prefix={<SearchOutlined />}
            suffix={status === "loading" ? <Spin size="small" /> : null}
            onChange={handleChange}
            onPressEnter={handleSubmit}
          />
        </div>

        <div className="search__content" onScroll={handleContentScroll}>
          {renderContent()}
        </div>
      </div>
    </div>
  );
});
