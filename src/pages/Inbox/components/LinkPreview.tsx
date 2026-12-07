import React, { useEffect, useState } from "react";

import { LinkPreviewData, getLinkPreview } from "../messageApi";
import { displayHost } from "../helpers/messageLinks";

interface LinkPreviewProps {
  url: string;
}

/** Card with the title, description and picture of a link. Hidden when the
 * page has no preview. */
export const LinkPreview: React.FC<LinkPreviewProps> = ({ url }) => {
  const [preview, setPreview] = useState<LinkPreviewData | null>(null);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setPreview(null);
    setImageFailed(false);
    getLinkPreview(url).then((data) => {
      if (active) setPreview(data);
    });
    return () => {
      active = false;
    };
  }, [url]);

  if (!preview) return null;

  const showImage = !!preview.image && !imageFailed;
  return (
    <a
      className="inboxLinkPreview"
      href={url}
      target="_blank"
      rel="noopener noreferrer nofollow"
    >
      {showImage && (
        <img
          className="inboxLinkPreview__image"
          src={preview.image ?? undefined}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImageFailed(true)}
        />
      )}
      <span className="inboxLinkPreview__body">
        <span className="inboxLinkPreview__site">
          {preview.siteName ?? displayHost(url)}
        </span>
        {preview.title && (
          <span className="inboxLinkPreview__title">{preview.title}</span>
        )}
        {preview.description && (
          <span className="inboxLinkPreview__description">
            {preview.description}
          </span>
        )}
      </span>
    </a>
  );
};
