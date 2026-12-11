import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { observer } from "mobx-react";
import { Alert, Button, ConfigProvider, Segmented, Spin, Tabs } from "antd";
import { ReloadOutlined } from "@ant-design/icons";

import { authStore } from "@stores/authStore/authStore";
import { userStore } from "@stores/userStore/userStore";
import { pageStore } from "@stores/pageStore/pageStore";
import { AdminStats } from "./adminTypes";
import { fetchAdminStats } from "./fetchAdminStats";
import { fetchAdminReports } from "./reports";
import { fetchAdminContact } from "./contact";
import { archiveUser } from "./archiveUser";
import { deleteUser } from "./deleteUser";
import { isAdminUser } from "./helpers/isAdmin";
import { isDevMode } from "./helpers/isDevMode";
import { formatDate, formatNumber } from "./helpers/format";
import { OverviewTab } from "./components/OverviewTab";
import { UsersTab } from "./components/UsersTab";
import { WardrobeTab } from "./components/WardrobeTab";
import { EngagementTab } from "./components/EngagementTab";
import { ReportsTab } from "./components/ReportsTab";
import { MessagesTab } from "./components/MessagesTab";
import { ContactTab } from "./components/ContactTab";
import { EmailsTab } from "./components/EmailsTab";
import { DevTab } from "./components/DevTab";
import { DangerTab } from "./components/DangerTab";

import "./Admin.less";

type Range = "6" | "12" | "24" | "all";

// Accent of the app (--rw-accent), for the antd controls of the page
const ACCENT = { light: "#2f5442", dark: "#8fc0a6" };

const RANGES: { label: string; value: Range }[] = [
  { label: "6 months", value: "6" },
  { label: "12 months", value: "12" },
  { label: "24 months", value: "24" },
  { label: "All time", value: "all" },
];

// The tabs with the monthly charts, the ones the time range applies to
const TIMELINE_TABS = [
  "overview",
  "users",
  "wardrobe",
  "engagement",
  "messages",
];

export const Admin: React.FC = observer(() => {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [range, setRange] = useState<Range>("12");
  const [openReports, setOpenReports] = useState<number | null>(null);
  const [unreadContact, setUnreadContact] = useState<number | null>(null);
  // The tab can be opened from a link (/admin?tab=danger)
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab");

  const isAdmin = authStore.hasAccess && isAdminUser(userStore.id);
  // In development on localhost, the page also has a "Dev" tab, to be any
  // user. It stays reachable once being a user who is not the admin.
  const devMode = isDevMode();
  const canSeePage = isAdmin || (devMode && authStore.hasAccess);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    // Number of open reports, shown on the tab (not blocking)
    fetchAdminReports()
      .then((reports) => setOpenReports(reports.openCount))
      .catch(() => setOpenReports(null));
    // Number of unread contact messages, shown on the tab (not blocking)
    fetchAdminContact()
      .then((contact) => setUnreadContact(contact.unreadCount))
      .catch(() => setUnreadContact(null));
    try {
      setStats(await fetchAdminStats());
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    pageStore.setMenuSelected("admin");
  }, []);

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin, load]);

  // The time range only applies to the tabs with monthly charts
  const activeTab = tabParam ?? (isAdmin ? "overview" : "dev");
  const showRange = TIMELINE_TABS.includes(activeTab);

  const timeline = useMemo(() => {
    if (!stats) return [];
    return range === "all"
      ? stats.timeline
      : stats.timeline.slice(-Number(range));
  }, [stats, range]);

  // Archive / restore a user. The row is updated at once, then the
  // statistics are reloaded: archived users are not counted as users.
  const handleArchive = useCallback(
    async (userId: number, archived: boolean) => {
      await archiveUser(userId, archived);
      setStats(
        (current) =>
          current && {
            ...current,
            users: {
              ...current.users,
              list: current.users.list.map((u) =>
                u.id === userId ? { ...u, archived } : u,
              ),
            },
          },
      );
      load();
    },
    [load],
  );

  // Delete an archived account for good: the row goes at once, then the
  // statistics are reloaded.
  const handleDelete = useCallback(
    async (userId: number) => {
      await deleteUser(userId);
      setStats(
        (current) =>
          current && {
            ...current,
            users: {
              ...current.users,
              list: current.users.list.filter((u) => u.id !== userId),
            },
          },
      );
      load();
    },
    [load],
  );

  const isDarkMode = authStore.hasAccess && pageStore.darkMode;

  const now = useMemo(
    () => (stats ? new Date(stats.generatedAt) : new Date()),
    [stats],
  );

  // Wait to know who is logged in before deciding
  if (
    authStore.isCheckingAccess ||
    (authStore.hasAccess && userStore.isLoading)
  ) {
    return (
      <div className="admin__main">
        <div className="spinner">
          <Spin size="large" />
        </div>
      </div>
    );
  }

  // The page doesn't exist for anybody but the admin (outside development)
  if (!canSeePage) {
    return <Navigate to="/" replace />;
  }

  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: isDarkMode ? ACCENT.dark : ACCENT.light,
          colorLink: isDarkMode ? ACCENT.dark : ACCENT.light,
        },
      }}
    >
      <div className="admin__main">
        <div className="admin">
          <header className="admin__header">
            <div>
              <div className="admin__titleRow">
                <h1 className="admin__title">Admin</h1>
                {stats && (
                  <span className="admin__count">
                    {formatNumber(stats.kpis.totalUsers)}{" "}
                    {stats.kpis.totalUsers === 1 ? "user" : "users"}
                  </span>
                )}
              </div>
              <p className="admin__tagline">
                {stats
                  ? `Users and usage of Rewaer, as of ${formatDate(
                      stats.generatedAt,
                    )}, ${new Date(stats.generatedAt).toLocaleTimeString()}`
                  : "Users and usage of Rewaer"}
              </p>
            </div>
            {isAdmin && (
              <div className="admin__controls">
                {showRange && (
                  <Segmented
                    className="admin__range"
                    options={RANGES}
                    value={range}
                    onChange={(value) => setRange(value as Range)}
                    aria-label="Time range of the monthly charts"
                  />
                )}
                <Button
                  className="admin__refresh"
                  icon={<ReloadOutlined />}
                  onClick={load}
                  loading={loading}
                >
                  Refresh
                </Button>
              </div>
            )}
          </header>

          {error && (
            <Alert
              className="admin__error"
              type="error"
              showIcon
              message="The statistics could not be loaded"
              description={error}
              action={
                <Button size="small" onClick={load}>
                  Retry
                </Button>
              }
            />
          )}

          {isAdmin && !stats && !error && (
            <div className="admin__loading">
              <Spin size="large" />
            </div>
          )}

          {(stats || !isAdmin || (devMode && error)) && (
            <Tabs
              className={`admin__tabs${
                tabParam === "danger" ? " admin__tabs--danger" : ""
              }`}
              defaultActiveKey={
                tabParam ?? (isAdmin && stats ? "overview" : "dev")
              }
              activeKey={tabParam ?? undefined}
              onChange={(key) =>
                setSearchParams({ tab: key }, { replace: true })
              }
              items={[
                ...(devMode
                  ? [
                      {
                        key: "dev",
                        label: <span className="admin__devLabel">Dev</span>,
                        children: <DevTab />,
                      },
                    ]
                  : []),
                ...(isAdmin && stats
                  ? [
                      {
                        key: "overview",
                        label: "Overview",
                        children: (
                          <OverviewTab
                            stats={stats}
                            timeline={timeline}
                            now={now}
                          />
                        ),
                      },
                      {
                        key: "users",
                        label: "Users",
                        children: (
                          <UsersTab
                            stats={stats}
                            timeline={timeline}
                            now={now}
                            onArchive={handleArchive}
                            onDelete={handleDelete}
                          />
                        ),
                      },
                      {
                        key: "wardrobe",
                        label: "Items & Looks",
                        children: (
                          <WardrobeTab stats={stats} timeline={timeline} />
                        ),
                      },
                      {
                        key: "engagement",
                        label: "Engagement",
                        children: (
                          <EngagementTab stats={stats} timeline={timeline} />
                        ),
                      },
                      {
                        key: "messages",
                        label: "Messages",
                        children: (
                          <MessagesTab stats={stats} timeline={timeline} />
                        ),
                      },
                      {
                        key: "reports",
                        label: openReports
                          ? `Reports (${formatNumber(openReports)})`
                          : "Reports",
                        children: (
                          <ReportsTab
                            now={now}
                            onArchive={handleArchive}
                            onOpenCount={setOpenReports}
                          />
                        ),
                      },
                      {
                        key: "contact",
                        label: unreadContact
                          ? `Contact (${formatNumber(unreadContact)})`
                          : "Contact",
                        children: (
                          <ContactTab onUnreadCount={setUnreadContact} />
                        ),
                      },
                      {
                        key: "emails",
                        label: "Emails",
                        children: <EmailsTab />,
                      },
                      {
                        key: "danger",
                        label: (
                          <span className="admin__dangerLabel">Danger</span>
                        ),
                        children: <DangerTab />,
                      },
                    ]
                  : []),
              ]}
            />
          )}
        </div>
      </div>
    </ConfigProvider>
  );
});
