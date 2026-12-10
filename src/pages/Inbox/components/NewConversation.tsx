import React, { useEffect, useState } from "react";
import { FormOutlined, SearchOutlined } from "@ant-design/icons";
import { Button, Input, Modal, Spin, Tag } from "antd";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { FriendAvatar } from "@pages/Items/ItemDetail/components/ItemFriendsCard/FriendAvatar";
import { MessageRecipient, searchRecipients } from "../messageApi";

import "./NewConversation.less";

/** Wait this long after the last key stroke before searching */
export const RECIPIENT_SEARCH_DELAY_IN_MILLISECONDS = 250;
/** Same as the server */
const RECIPIENT_QUERY_MAX_LENGTH = 50;

/**
 * Button of the inbox opening a search of the users to write to: friends,
 * and the other users who don't hide their account. Choosing one opens the
 * conversation with them.
 */
export const NewConversation: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<MessageRecipient[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  const search = query.trim();

  useEffect(() => {
    if (!search) {
      setResults(null);
      setLoading(false);
      setFailed(false);
      return;
    }
    // Only the answer to the latest search is shown
    let current = true;
    setLoading(true);
    const timeout = setTimeout(async () => {
      try {
        const users = await searchRecipients(search);
        if (!current) return;
        setResults(users);
        setFailed(false);
      } catch {
        if (!current) return;
        setResults(null);
        setFailed(true);
      } finally {
        if (current) setLoading(false);
      }
    }, RECIPIENT_SEARCH_DELAY_IN_MILLISECONDS);
    return () => {
      current = false;
      clearTimeout(timeout);
    };
  }, [search]);

  const close = () => {
    setOpen(false);
    setQuery("");
  };

  const choose = (user: MessageRecipient) => {
    close();
    navigate(`/inbox/${encodeURIComponent(user.userName)}`);
  };

  const renderResults = () => {
    if (!search) {
      return <p className="newConversation__hint">{t("inbox.new.hint")}</p>;
    }
    if (loading && results === null) {
      return (
        <div className="newConversation__loading">
          <Spin />
        </div>
      );
    }
    if (failed) {
      return <p className="newConversation__hint">{t("inbox.new.error")}</p>;
    }
    if (!results || results.length === 0) {
      return (
        <p className="newConversation__hint">
          {t("inbox.new.noResults", { query: search })}
        </p>
      );
    }
    return (
      <ul className="newConversation__list">
        {results.map((user) => {
          const name = [user.firstName, user.lastName]
            .filter(Boolean)
            .join(" ");
          return (
            <li key={user.id}>
              <button
                type="button"
                className="newConversation__user"
                onClick={() => choose(user)}
              >
                <FriendAvatar friend={user} size={40} />
                <span className="newConversation__names">
                  <span className="newConversation__userName">
                    @{user.userName}
                  </span>
                  {name && (
                    <span className="newConversation__name">{name}</span>
                  )}
                </span>
                {user.isFriend ? (
                  <Tag className="newConversation__tag" color="green">
                    {t("inbox.new.friend")}
                  </Tag>
                ) : (
                  <span className="newConversation__request">
                    {t("inbox.new.request")}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <>
      <Button
        className="newConversation__button"
        icon={<FormOutlined />}
        onClick={() => setOpen(true)}
        block
      >
        {t("inbox.new.button")}
      </Button>
      <Modal
        className="newConversation"
        open={open}
        title={t("inbox.new.title")}
        onCancel={close}
        footer={null}
        destroyOnHidden
      >
        <Input
          autoFocus
          allowClear
          prefix={<SearchOutlined />}
          aria-label={t("inbox.new.placeholder")}
          placeholder={t("inbox.new.placeholder")}
          value={query}
          maxLength={RECIPIENT_QUERY_MAX_LENGTH}
          onChange={(e) => setQuery(e.target.value)}
          onPressEnter={() => {
            if (results?.length === 1) choose(results[0]);
          }}
        />
        <div className="newConversation__results" aria-live="polite">
          {renderResults()}
        </div>
      </Modal>
    </>
  );
};
