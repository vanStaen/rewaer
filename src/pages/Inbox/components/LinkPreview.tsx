import React, { useEffect, useState } from "react";
import { CloseOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { LinkPreviewData, getLinkPreview } from "../messageApi";
import { displayHost } from "../helpers/messageLinks";

interface LinkPreviewProps {
  url: string;
  /** Given to the sender of the message: removes the preview */
  onRemove?: () => void;
}

/** Card with the title, description and picture of a link. When the page has
 * none (or can't be reached), the card still shows its address. */
export const LinkPreview: React.FC<LinkPreviewProps> = ({ url, onRemove }) => {
  const { t } = useTranslation();
  const [preview, setPreview] = useState<LinkPreviewData | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setPreview(null);
    setLoaded(false);
    setImageFailed(false);
    getLinkPreview(url).then((data) => {
      if (!active) return;
      setPreview(data);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [url]);

  if (!loaded) return null;

  const showImage = !!preview?.image && !imageFailed;
  const title = preview?.title;
  // Without a title, the address (without its scheme) stands in for it
  const address = url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
  return (
    <div className="inboxLinkPreview">
      <a
        className="inboxLinkPreview__link"
        href={url}
        target="_blank"
        rel="noopener noreferrer nofollow"
      >
        {showImage && (
          <img
            className="inboxLinkPreview__image"
            src={preview?.image ?? undefined}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
          />
        )}
        <span className="inboxLinkPreview__body">
          {title && (
            <span className="inboxLinkPreview__site">
              {preview?.siteName ?? displayHost(url)}
            </span>
          )}
          <span
            className={`inboxLinkPreview__title${
              title ? "" : " inboxLinkPreview__title--address"
            }`}
          >
            {title ?? address}
          </span>
          {preview?.description && (
            <span className="inboxLinkPreview__description">
              {preview.description}
            </span>
          )}
        </span>
      </a>
      {onRemove && (
        <button
          type="button"
          className="inboxLinkPreview__remove"
          onClick={onRemove}
          aria-label={t("inbox.removePreview")}
          title={t("inbox.removePreview")}
        >
          <CloseOutlined />
        </button>
      )}
    </div>
  );
};
