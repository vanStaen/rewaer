import React, {
  useEffect,
  useRef,
  useState,
  FormEvent,
  MouseEvent,
} from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";
import { Avatar, Badge, Spin } from "antd";
import {
  UserOutlined,
  BellOutlined,
  MailOutlined,
  QuestionCircleOutlined,
  LogoutOutlined,
  SearchOutlined,
  SettingOutlined,
  DownOutlined,
  DashboardOutlined,
  CameraOutlined,
  SkinOutlined,
  BulbOutlined,
  RobotOutlined,
  MessageOutlined,
  ReadOutlined,
  FileTextOutlined,
  LockOutlined,
  FileProtectOutlined,
} from "@ant-design/icons";

import { authStore } from "@stores/authStore/authStore.js";
import { userStore } from "@stores/userStore/userStore.js";
import { pageStore } from "@stores/pageStore/pageStore";
import { profileStore } from "@stores/profileStore/profileStore";
import { AddToHomeScreen } from "../AddToHomeScreen/AddToHomeScreen";
import { Wordmark } from "../Wordmark/Wordmark";
import { getPictureUrl } from "@helpers/picture/getPictureUrl";
import { isAdminUser } from "@pages/Admin/helpers/isAdmin";
import { isDevMode } from "@pages/Admin/helpers/isDevMode";
import { LegalModal } from "@components/LegalModal/LegalModal";
import { isFeatureHidden } from "@helpers/features";
import { opensElsewhere } from "@helpers/opensElsewhere";
import { CONTACT_INBOX_PATH, LEGAL_PAGES, LegalPageKey } from "@lib/data/legal";

import "./MenuBar.less";

interface MenuBarProps {
  visitor?: boolean;
}

export const MenuBar: React.FC<MenuBarProps> = observer((props) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [accountOpen, setAccountOpen] = useState<boolean>(false);
  const [searchValue, setSearchValue] = useState<string>("");
  const [legalPage, setLegalPage] = useState<LegalPageKey | null>(null);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    setAvatarUrl(null);
    if (userStore.avatar) {
      getPictureUrl(userStore.avatar, "users", "t")
        .then((url: string) => !cancelled && setAvatarUrl(url))
        .catch((e: unknown) => {
          // eslint-disable-next-line no-console
          console.error(e);
        });
    }
    return () => {
      cancelled = true;
    };
  }, [userStore.avatar]);

  // Close the account menu on outside click and on Escape
  useEffect(() => {
    if (!accountOpen) return;
    const onClick = (e: MouseEvent) => {
      if (!accountRef.current?.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) =>
      e.key === "Escape" && setAccountOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [accountOpen]);

  // Close the account menu when navigating
  useEffect(() => setAccountOpen(false), [location.pathname]);

  const path = location.pathname;
  const isActive = (key: string) =>
    pageStore.menuSelected === key ||
    path.startsWith(`/${key}`) ||
    (key === "looks" && path === "/");

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    pageStore.setMenuSelected("search");
    const query = searchValue.trim();
    navigate(query ? `/search?q=${encodeURIComponent(query)}` : "/search");
  };

  const NAV_ICONS = {
    looks: <CameraOutlined />,
    items: <SkinOutlined />,
    moodboard: <BulbOutlined />,
  };

  const openInbox = () => {
    pageStore.setMenuSelected("inbox");
    pageStore.fetchUnreadMessagesCount();
  };

  const openNotifications = () => {
    pageStore.setMenuSelected("notifications");
    pageStore.fetchNotifications();
  };

  const unreadCount =
    pageStore.unreadMessagesCount + pageStore.unseenNotificationsCount;

  const LEGAL_ICONS = {
    impressum: <FileTextOutlined />,
    privacy: <LockOutlined />,
    terms: <FileProtectOutlined />,
  };

  // Like the footer's links: the legal page opens in a modal over the
  // current page, or in a new tab
  const openLegalPage = (page: LegalPageKey) => (event: MouseEvent) => {
    if (opensElsewhere(event)) return;
    event.preventDefault();
    setAccountOpen(false);
    setLegalPage(page);
  };

  const navLink = (key: "looks" | "items" | "moodboard") => (
    <Link
      to={`/${key}`}
      className={`menu__navLink ${isActive(key) ? "menu__navLink--active" : ""} ${
        props.visitor ? "menu__navLink--disabled" : ""
      }`}
      aria-current={isActive(key) ? "page" : undefined}
      aria-label={t(`menu.${key}`)}
      title={t(`menu.${key}`)}
      onClick={() => pageStore.setMenuSelected(key)}
    >
      {/* Icon on small screens, text otherwise */}
      <span className="menu__navIcon" aria-hidden="true">
        {NAV_ICONS[key]}
      </span>
      <span className="menu__navText">{t(`menu.${key}`)}</span>
    </Link>
  );

  return (
    <>
      <div className="menu__spacer" />
      <header className="menu__main">
        <div className="menu__inner">
          <div className="menu__brand">
            <Link
              to="/"
              className="menu__logo"
              aria-label="Rewaer"
              onClick={() => pageStore.setMenuSelected("looks")}
            >
              <Wordmark />
            </Link>

            <nav className="menu__nav" aria-label="Main">
              {navLink("looks")}
              {navLink("items")}
              {!isFeatureHidden("moodboard") && navLink("moodboard")}
            </nav>
          </div>

          <div className="menu__actions">
            <form
              className="menu__search"
              role="search"
              onSubmit={handleSearch}
            >
              <SearchOutlined className="menu__searchIcon" />
              <input
                type="search"
                className="menu__searchInput"
                placeholder={t("menu.searchPlaceholder")}
                aria-label={t("menu.search")}
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
              />
            </form>

            <Link
              to="/search"
              className={`menu__iconButton menu__searchMobile ${
                isActive("search") ? "menu__iconButton--active" : ""
              }`}
              aria-label={t("menu.search")}
              title={t("menu.search")}
              onClick={() => pageStore.setMenuSelected("search")}
            >
              <SearchOutlined />
              {/* Under the icon in the bottom tab bar */}
              <span className="menu__tabLabel">{t("menu.search")}</span>
            </Link>

            <Link
              to="/inbox"
              className={`menu__iconButton menu__iconButton--collapsible ${
                isActive("inbox") ? "menu__iconButton--active" : ""
              }`}
              aria-label={t("menu.inbox")}
              title={t("menu.inbox")}
              onClick={openInbox}
            >
              <Badge dot count={pageStore.unreadMessagesCount}>
                <MailOutlined />
              </Badge>
            </Link>

            <Link
              to="/notifications"
              className={`menu__iconButton menu__iconButton--collapsible ${
                isActive("notifications") ? "menu__iconButton--active" : ""
              }`}
              aria-label={t("menu.notifications")}
              title={t("menu.notifications")}
              onClick={openNotifications}
            >
              <Badge dot count={pageStore.unseenNotificationsCount}>
                <BellOutlined />
              </Badge>
            </Link>

            <Link
              to="/info"
              className={`menu__iconButton menu__iconButton--collapsible ${
                isActive("info") ? "menu__iconButton--active" : ""
              }`}
              aria-label={t("menu.help")}
              title={t("menu.help")}
              onClick={() => pageStore.setMenuSelected("info")}
            >
              <QuestionCircleOutlined />
            </Link>

            <div className="menu__account" ref={accountRef}>
              <button
                type="button"
                className={`menu__accountButton ${
                  accountOpen ? "menu__accountButton--open" : ""
                }`}
                // Its label is hidden on narrow screens
                aria-label={t("menu.myAccount")}
                aria-haspopup="menu"
                aria-expanded={accountOpen}
                onClick={() => setAccountOpen((open) => !open)}
              >
                {/* The dot only shows on small screens, where the inbox and
                    notifications buttons move into this menu */}
                <Badge className="menu__accountBadge" dot count={unreadCount}>
                  <Avatar
                    className="menu__accountAvatar"
                    src={avatarUrl ?? undefined}
                    icon={!avatarUrl && <UserOutlined />}
                    size={28}
                  />
                </Badge>
                <span className="menu__accountLabel">
                  {t("menu.myAccount")}
                </span>
                <span className="menu__tabLabel" aria-hidden="true">
                  {t("menu.account")}
                </span>
                <DownOutlined className="menu__accountChevron" />
              </button>

              {/* Always mounted: AddToHomeScreen must catch beforeinstallprompt */}
              <div
                className={`menu__dropdown ${
                  accountOpen ? "menu__dropdown--open" : ""
                }`}
                role="menu"
                hidden={!accountOpen}
              >
                {userStore.isLoading ? (
                  <div className="menu__dropdownSpinner">
                    <Spin size="small" />
                  </div>
                ) : (
                  <>
                    {!isFeatureHidden("profile") && (
                      <Link
                        to="/profile"
                        role="menuitem"
                        className="menu__dropdownItem"
                        onClick={() => {
                          pageStore.setMenuSelected("profile");
                          profileStore.fetchProfileData(userStore.userName);
                        }}
                      >
                        <UserOutlined />
                        {t("menu.profile")}
                      </Link>
                    )}
                    {!isFeatureHidden("assistant") && (
                      <Link
                        to="/assistant"
                        role="menuitem"
                        className="menu__dropdownItem"
                        onClick={() => pageStore.setMenuSelected("assistant")}
                      >
                        <RobotOutlined />
                        {t("menu.assistant")}
                      </Link>
                    )}
                    <Link
                      to="/editsettings/"
                      role="menuitem"
                      className="menu__dropdownItem"
                      onClick={() => pageStore.setMenuSelected("settings")}
                    >
                      <SettingOutlined />
                      {t("menu.editSetting")}
                    </Link>
                    {(isAdminUser(userStore.id) || isDevMode()) && (
                      <Link
                        to="/admin"
                        role="menuitem"
                        className="menu__dropdownItem"
                        onClick={() => pageStore.setMenuSelected("admin")}
                      >
                        <DashboardOutlined />
                        {t("menu.admin")}
                      </Link>
                    )}
                    {/* Only on small screens, where the bar has no room for
                        the inbox and notifications buttons */}
                    <div className="menu__dropdownCollapsed">
                      <div className="menu__dropdownDivider" />
                      <Link
                        to="/inbox"
                        role="menuitem"
                        className="menu__dropdownItem"
                        onClick={openInbox}
                      >
                        <MailOutlined />
                        {t("menu.inbox")}
                        <Badge
                          className="menu__dropdownBadge"
                          size="small"
                          count={pageStore.unreadMessagesCount}
                        />
                      </Link>
                      <Link
                        to="/notifications"
                        role="menuitem"
                        className="menu__dropdownItem"
                        onClick={openNotifications}
                      >
                        <BellOutlined />
                        {t("menu.notifications")}
                        <Badge
                          className="menu__dropdownBadge"
                          size="small"
                          count={pageStore.unseenNotificationsCount}
                        />
                      </Link>
                    </div>
                    <div className="menu__dropdownDivider" />
                    <div className="menu__dropdownA2hs">
                      <AddToHomeScreen />
                    </div>
                    <Link
                      to={CONTACT_INBOX_PATH}
                      role="menuitem"
                      className="menu__dropdownItem"
                      onClick={() => pageStore.setMenuSelected("inbox")}
                    >
                      <MessageOutlined />
                      {t("menu.contact")}
                    </Link>
                    {/* Only on small screens, where the bar has no room for
                        the info button */}
                    <div className="menu__dropdownCollapsed">
                      <Link
                        to="/info"
                        role="menuitem"
                        className="menu__dropdownItem"
                        onClick={() => pageStore.setMenuSelected("info")}
                      >
                        <QuestionCircleOutlined />
                        {t("menu.about")}
                      </Link>
                    </div>
                    <Link
                      to="/help"
                      role="menuitem"
                      className="menu__dropdownItem"
                      onClick={() => pageStore.setMenuSelected("help")}
                    >
                      <ReadOutlined />
                      {t("menu.helpFaq")}
                    </Link>
                    {/* With the bottom tab bar, the footer and its legal
                        links are not shown: they are here instead */}
                    <div className="menu__dropdownTabBarOnly">
                      <div className="menu__dropdownDivider" />
                      {LEGAL_PAGES.map(({ key, path }) => (
                        <Link
                          key={key}
                          to={path}
                          role="menuitem"
                          className="menu__dropdownItem"
                          onClick={openLegalPage(key)}
                        >
                          {LEGAL_ICONS[key]}
                          {t(`legal.nav.${key}`)}
                        </Link>
                      ))}
                    </div>
                    <div className="menu__dropdownDivider" />
                    <Link
                      to="/"
                      role="menuitem"
                      className="menu__dropdownItem"
                      onClick={authStore.logout}
                    >
                      <LogoutOutlined />
                      {t("menu.logout")}
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>
      <LegalModal page={legalPage} onClose={() => setLegalPage(null)} />
    </>
  );
});
