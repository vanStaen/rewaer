import React, { useEffect } from "react";
import { CloseOutlined, ExclamationCircleOutlined } from "@ant-design/icons";
import { observer } from "mobx-react";
import { Link } from "react-router-dom";

import "./Banner.less";

export interface BannerProps {
  id: string;
  desc: React.ReactNode;
  show: boolean;
  /** Optional link shown after the description, e.g. "Click here to add those." */
  link?: {
    to: string;
    label: React.ReactNode;
  };
}

export const Banner: React.FC<BannerProps> = observer((props) => {
  const closeHandler = () => {
    const banner = document.getElementById(props.id);
    if (banner) {
      banner.style.maxHeight = "0";
      setTimeout(() => {
        banner.style.visibility = "hidden";
      }, 500);
    }
  };

  useEffect(() => {
    const banner = document.getElementById(props.id);
    if (!banner) return;
    if (props.show) {
      banner.style.maxHeight = "0";
      banner.style.visibility = "hidden";
      setTimeout(() => {
        banner.style.visibility = "visible";
        banner.style.maxHeight = "200px";
      }, 2000);
    } else {
      banner.style.maxHeight = "0";
      setTimeout(() => {
        banner.style.visibility = "hidden";
      }, 500);
    }
  }, [props.id, props.show]);

  return (
    <div id={props.id} className="banner__container" role="status">
      <div className="banner__inner">
        <ExclamationCircleOutlined className="banner__icon" />
        <div className="banner__desc">
          {props.desc}
          {props.link && (
            <>
              {" "}
              <Link
                to={props.link.to}
                className="banner__link"
                data-testid="bannerLink"
              >
                {props.link.label}
              </Link>
            </>
          )}
        </div>
        <button
          type="button"
          className="banner__close"
          data-testid="closeButton"
          aria-label="Close"
          onClick={closeHandler}
        >
          <CloseOutlined />
        </button>
      </div>
    </div>
  );
});
