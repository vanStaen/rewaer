import React from "react";
import {
  BulbOutlined,
  CameraOutlined,
  CheckOutlined,
  DislikeOutlined,
  GiftOutlined,
  HeartOutlined,
  MailOutlined,
  PictureOutlined,
  RetweetOutlined,
  ShareAltOutlined,
  SkinOutlined,
  UserAddOutlined,
  UserOutlined,
} from "@ant-design/icons";

/** Small icon telling at a glance what kind of notification it is */
export const getNotificationIcon = (type: number): React.ReactNode => {
  switch (type) {
    case 1:
      return <UserAddOutlined />;
    case 2:
      return <UserOutlined />;
    case 3:
      return <MailOutlined />;
    case 4:
    case 8:
      return <SkinOutlined />;
    case 5:
      return <CameraOutlined />;
    case 6:
      return <ShareAltOutlined />;
    case 12:
    case 13:
      return <HeartOutlined />;
    case 14:
      return <PictureOutlined />;
    case 15:
    case 16:
      return <DislikeOutlined />;
    case 17:
    case 20:
      return <CheckOutlined />;
    case 18:
      return <BulbOutlined />;
    case 19:
      return <RetweetOutlined />;
    case 22:
      return <GiftOutlined />;
    default:
      return null;
  }
};
