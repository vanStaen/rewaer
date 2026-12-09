import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Button, Input, Tag } from "antd";
import {
  CheckOutlined,
  CloseOutlined,
  HeartOutlined,
  SaveOutlined,
  StarOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { LookPatchwork } from "@components/LookPatchwork/LookPatchwork";
import { Item } from "@type/itemTypes";

import { LookProposal } from "../helpers/generateLooks";

interface ProposalCardProps {
  proposal: LookProposal;
  defaultTitle: string;
  isSaved: boolean;
  getItemSubtitle: (item: Item) => string;
  onSave: (title: string) => Promise<void>;
  onDismiss: () => void;
}

/** A look proposed by the assistant: the user saves it, or skips it */
export const ProposalCard: React.FC<ProposalCardProps> = ({
  proposal,
  defaultTitle,
  isSaved,
  getItemSubtitle,
  onSave,
  onDismiss,
}) => {
  const { t } = useTranslation();
  const [title, setTitle] = useState<string>(defaultTitle);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const titleId = `assistant-title-${proposal.key}`;

  const handleSave = async () => {
    if (!title.trim() || isSaving) return;
    setIsSaving(true);
    try {
      await onSave(title.trim());
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <article
      className={`assistant__card ${isSaved ? "assistant__card--saved" : ""}`}
      data-testid="assistant-proposal"
    >
      <div className="assistant__coverFrame">
        <LookPatchwork
          className="assistant__cover"
          mediaIds={proposal.items.map((item) => item.mediaId)}
          size="m"
          alt=""
        />
      </div>

      <div className="assistant__cardBody">
        <div className="assistant__badges">
          {proposal.unusedCount > 0 && (
            <Tag icon={<StarOutlined />} color="green">
              {t("assistant.unusedItems", { count: proposal.unusedCount })}
            </Tag>
          )}
          {proposal.favoriteCount > 0 && (
            <Tag icon={<HeartOutlined />} color="magenta">
              {t("assistant.favoriteItems", {
                count: proposal.favoriteCount,
              })}
            </Tag>
          )}
        </div>

        <ul className="assistant__itemList">
          {proposal.items.map((item) => (
            <li key={item.id} className="assistant__itemRow">
              <Link to={`/item/${item.id}`} className="assistant__itemTitle">
                {item.title || t("assistant.untitledItem")}
              </Link>
              <span className="assistant__itemSubtitle">
                {getItemSubtitle(item)}
              </span>
            </li>
          ))}
        </ul>

        {isSaved ? (
          <div className="assistant__savedRow" role="status">
            <span className="assistant__savedLabel">
              <CheckOutlined /> {t("assistant.saved")}
            </span>
            <Link to="/looks">{t("assistant.viewLooks")}</Link>
          </div>
        ) : (
          <>
            <label className="assistant__titleLabel" htmlFor={titleId}>
              {t("assistant.titleLabel")}
            </label>
            <Input
              id={titleId}
              value={title}
              maxLength={120}
              onChange={(e) => setTitle(e.target.value)}
              onPressEnter={handleSave}
            />
            <div className="assistant__cardActions">
              <Button icon={<CloseOutlined />} onClick={onDismiss}>
                {t("assistant.dismiss")}
              </Button>
              <Button
                type="primary"
                icon={<SaveOutlined />}
                loading={isSaving}
                disabled={!title.trim()}
                onClick={handleSave}
              >
                {t("assistant.save")}
              </Button>
            </div>
          </>
        )}
      </div>
    </article>
  );
};
