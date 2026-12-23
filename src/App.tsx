import React, { useEffect, useCallback, useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ConfigProvider, notification } from "antd";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";

import { getAntdTheme } from "@helpers/antdTheme";

import { Looks } from "./pages/Looks/Looks";
import { CreateLook } from "./pages/Looks/CreateLook/CreateLook";
import { StyleLook } from "./pages/Looks/StyleLook/StyleLook";
import { Items } from "./pages/Items/Items";
import { QuickEdit } from "./pages/Items/QuickEdit/QuickEdit";
import { LookQuickEdit } from "./pages/Looks/QuickEdit/LookQuickEdit";
import { Moodboard } from "./pages/Moodboard/Moodboard";
import { AddInspiration } from "./pages/Moodboard/AddInspiration/AddInspiration";
import { UserMoodboard } from "./pages/Moodboard/UserMoodboard/UserMoodboard";
import { UserItems, UserLooks } from "./pages/UserWardrobe/UserWardrobe";
import { AddItem } from "./pages/Items/AddItem/AddItem";
import { NotFound } from "./pages/NotFound/NotFound";
import { Info } from "./pages/Info/Info";
import { Legal } from "./pages/Legal/Legal";
import { Contact } from "./pages/Contact/Contact";
import { Help } from "./pages/Help/Help";
import { Profile } from "./pages/Profile/Profile";
import { EditSettings } from "./pages/Settings/EditSettings";
import { Welcome } from "./pages/Welcome/Welcome";
import { NewPassword } from "./pages/NewPassword/NewPassword";
import { authStore } from "./stores/authStore/authStore";
import { userStore } from "./stores/userStore/userStore";
import { pageStore } from "./stores/pageStore/pageStore";
import { setStatusBarTheme } from "@helpers/statusBar";
import { isTouchScreen } from "@helpers/touchScreen";
import { EmailVerified } from "./pages/EmailVerified/EmailVerified";
import { EmailPreferences } from "@pages/EmailPreferences/EmailPreferences";
import { MenuBar } from "./components/MenuBar/MenuBar";
import { PushNotifications } from "./components/PushNotifications/PushNotifications";
import { WardrobePrompt } from "./components/WardrobePrompt/WardrobePrompt";
import { archiveAccount } from "./stores/userStore/userApi";
import { Notifications } from "./pages/Notifications/Notifications";
import { Inbox } from "./pages/Inbox/Inbox";
import { SearchPage } from "./pages/SearchPage/SearchPage";
import { Admin } from "./pages/Admin/Admin";
import { Assistant } from "./pages/Assistant/Assistant";
import { Maintenance } from "./pages/Maintenance/Maintenance";
import { maintenanceStore } from "./stores/maintenanceStore/maintenanceStore";
import { MaintenanceBanner } from "./components/MaintenanceBanner/MaintenanceBanner";
import { Footer } from "./components/Footer/Footer";
import { OfflineBanner } from "./components/OfflineBanner/OfflineBanner";
import { ErrorState } from "./components/ErrorState/ErrorState";
import { PageErrorBoundary } from "./components/AppErrorBoundary/PageErrorBoundary";
import { NativeLinks } from "./components/NativeLinks/NativeLinks";
import { LoadingScreen } from "./components/LoadingScreen/LoadingScreen";
import {
  FETCH_NEW_NOTIF_IN_MILLISECONDS,
  LOADING_SCREEN_ENABLED,
  LOADING_SCREEN_WAITS_FOR_WORDMARK,
} from "./lib/data/setup";
import { LOCALES } from "./lib/data/locales";
import { useIsStandalonePage } from "@hooks/useIsStandalonePage";

import "./lib/i18n";

import "./App.less";
import "./style/colors.less";
import "./style/customAntd.less";
import "./style/touchAntd.less";
import "./style/commun.less";
import "./style/theme.less";

// The menu bar and the footer: not on the pages that fill the screen on
// their own (email verification, password reset). Inside the router, for the route.
const HiddenOnStandalonePage: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (useIsStandalonePage() ? null : <>{children}</>);

const App: React.FC = observer(() => {
  const { t, i18n } = useTranslation();

  // Dark mode is a user setting: only applied once logged in
  const isDarkMode = authStore.hasAccess && pageStore.darkMode;
  // Touch screens (iOS app, phones): no click ripple, as native buttons have
  // none (they dim while pressed, see style/touchAntd.less), and 44px rows
  const touchScreen = isTouchScreen();

  // Startup: whether the app is in maintenance and whether the user is logged
  // in are not known yet. A retry after a failed check keeps its error page.
  const isStarting =
    !maintenanceStore.isChecked ||
    (authStore.isCheckingAccess &&
      !authStore.hasAccess &&
      !authStore.accessError);

  // The loading screen can stay until its wordmark is fully written, even
  // when the startup checks answer sooner (LOADING_SCREEN_WAITS_FOR_WORDMARK)
  const [isLoadingScreenDone, setIsLoadingScreenDone] = useState(
    !LOADING_SCREEN_ENABLED || !LOADING_SCREEN_WAITS_FOR_WORDMARK,
  );
  const handleLoadingScreenFinished = useCallback(
    () => setIsLoadingScreenDone(true),
    [],
  );
  // Then it fades out over the app, and is removed once transparent
  const isAppShown = !isStarting && isLoadingScreenDone;
  const [isLoadingScreenGone, setIsLoadingScreenGone] = useState(false);
  const handleLoadingScreenLeft = useCallback(
    () => setIsLoadingScreenGone(true),
    [],
  );

  useEffect(() => {
    document.documentElement.dataset.theme = isDarkMode ? "dark" : "light";
    setStatusBarTheme(isDarkMode);
  }, [isDarkMode]);

  useEffect(() => {
    authStore.checkAccess();
  }, []);

  // Offline for maintenance? Checked again once logged in or out (the admin
  // can use the app anyway), and every minute
  useEffect(() => {
    maintenanceStore.check();
    const interval = setInterval(
      maintenanceStore.check,
      FETCH_NEW_NOTIF_IN_MILLISECONDS,
    );
    return () => clearInterval(interval);
  }, [authStore.hasAccess]);

  useEffect(() => {
    userStore.fetchUserData();
  }, [authStore.hasAccess]);

  useEffect(() => {
    pageStore.fetchNotifications();
    const interval = setInterval(
      pageStore.fetchNotifications,
      FETCH_NEW_NOTIF_IN_MILLISECONDS,
    );
    return () => clearInterval(interval);
  }, []);

  // Unread messages (badge of the envelope in the menu)
  useEffect(() => {
    if (!authStore.hasAccess) return;
    pageStore.fetchUnreadMessagesCount();
    const interval = setInterval(
      pageStore.fetchUnreadMessagesCount,
      FETCH_NEW_NOTIF_IN_MILLISECONDS,
    );
    return () => clearInterval(interval);
  }, [authStore.hasAccess]);

  const resetWindowInners = useCallback(() => {
    pageStore.setWindowInnerHeight(window.innerHeight);
    pageStore.setWindowInnerWidth(window.innerWidth);
  }, []);

  useEffect(() => {
    // initialize variables
    pageStore.setWindowInnerHeight(window.innerHeight);
    pageStore.setWindowInnerWidth(window.innerWidth);
    // Event listener
    window.addEventListener("resize", resetWindowInners);
    return () => {
      window.removeEventListener("resize", resetWindowInners);
    };
  }, [resetWindowInners]);

  useEffect(() => {
    const locale = LOCALES[userStore.language as keyof typeof LOCALES];
    if (locale) {
      i18n.changeLanguage(locale);
    }
  }, [userStore.language, i18n]);

  useEffect(() => {
    // Check if account was archived
    if (userStore.archived) {
      archiveAccount(false);
      notification.success({
        message: (
          <>
            <b>{t("profile.accountReactivated")}</b>
            <br />
            {t("profile.gladToHaveYouBack")}
          </>
        ),
        placement: "bottomRight",
      });
    }
  }, [userStore.archived, t]);

  return (
    <ConfigProvider
      wave={{ disabled: touchScreen }}
      theme={getAntdTheme(isDarkMode, touchScreen)}
    >
      {LOADING_SCREEN_ENABLED && (isStarting || !isLoadingScreenGone) && (
        <LoadingScreen
          isReady={!isStarting}
          onFinished={handleLoadingScreenFinished}
          isLeaving={isAppShown}
          onLeft={handleLoadingScreenLeft}
        />
      )}
      {!isAppShown ? null : maintenanceStore.isOffline ? (
        <Maintenance />
      ) : (
        <BrowserRouter>
          <NativeLinks />
          <div className="App">
            <MaintenanceBanner />
            <OfflineBanner />
            {authStore.hasAccess && (
              <HiddenOnStandalonePage>
                <MenuBar visitor={false} />
                <WardrobePrompt />
              </HiddenOnStandalonePage>
            )}
            {/* The server didn't answer whether the user is logged in (e.g.
                the app was opened offline): say so, instead of showing the
                login form to a user who is logged in */}
            {authStore.accessError && !authStore.hasAccess ? (
              <ErrorState
                error={authStore.accessError}
                onRetry={authStore.checkAccess}
              />
            ) : (
              <PageErrorBoundary>
                <Routes>
                  <Route path="recoverpwd/:key" element={<NewPassword />} />
                  <Route
                    path="emailverify/:verifyCode"
                    element={<EmailVerified />}
                  />
                  {/* From the "Unsubscribe" link of the emails: no login */}
                  <Route
                    path="email-preferences/:token"
                    element={<EmailPreferences />}
                  />
                  <Route path="info/" element={<Info />} />
                  <Route path="help/" element={<Help />} />
                  <Route
                    path="impressum/"
                    element={<Legal page="impressum" />}
                  />
                  <Route path="privacy/" element={<Legal page="privacy" />} />
                  <Route path="terms/" element={<Legal page="terms" />} />
                  <Route path="contact/" element={<Contact />} />
                  <Route path="looks/" element={<Looks />} />
                  <Route path="looks/create" element={<CreateLook />} />
                  <Route path="looks/quickedits" element={<LookQuickEdit />} />
                  <Route path="looks/:userName" element={<UserLooks />} />
                  <Route path="look/:id" element={<Looks />} />
                  <Route path="items/" element={<Items />} />
                  <Route path="items/quickedits" element={<QuickEdit />} />
                  <Route path="items/add" element={<AddItem />} />
                  <Route path="items/:userName" element={<UserItems />} />
                  <Route path="item/:id" element={<Items />} />
                  <Route path="moodboard/" element={<Moodboard />} />
                  <Route path="moodboard/add" element={<AddInspiration />} />
                  <Route
                    path="moodboard/:userName"
                    element={<UserMoodboard />}
                  />
                  <Route path="profile/" element={<Profile />} />
                  <Route path="editsettings/" element={<EditSettings />} />
                  <Route path="notifications/" element={<Notifications />} />
                  <Route path="inbox/" element={<Inbox />} />
                  <Route path="inbox/:userName" element={<Inbox />} />
                  <Route
                    path="inbox/:userName/:conversationId"
                    element={<Inbox />}
                  />
                  <Route path="search/" element={<SearchPage />} />
                  <Route path="assistant/" element={<Assistant />} />
                  <Route path="admin/" element={<Admin />} />
                  <Route path="user/:username" element={<Profile />} />
                  <Route path="user/:username/style" element={<StyleLook />} />
                  {authStore.hasAccess ? (
                    <Route path="/" element={<Looks />} />
                  ) : (
                    <Route path="/" element={<Welcome showLogin={true} />} />
                  )}
                  {/* Includes /items/:id and /looks/:id: detail pages are /item/:id and /look/:id */}
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </PageErrorBoundary>
            )}
            {authStore.hasAccess && (
              <HiddenOnStandalonePage>
                <Footer />
              </HiddenOnStandalonePage>
            )}
          </div>
          <PushNotifications />
        </BrowserRouter>
      )}
    </ConfigProvider>
  );
});

export default App;
