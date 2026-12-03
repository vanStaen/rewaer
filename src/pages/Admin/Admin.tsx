import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { observer } from "mobx-react";
import { Alert, Button, Segmented, Spin, Tabs } from "antd";
import { ReloadOutlined } from "@ant-design/icons";

import { authStore } from "@stores/authStore/authStore";
import { userStore } from "@stores/userStore/userStore";
import { pageStore } from "@stores/pageStore/pageStore";
import { AdminStats } from "./adminTypes";
import { fetchAdminStats } from "./fetchAdminStats";
import { isAdminUser } from "./helpers/isAdmin";
import { formatDate } from "./helpers/format";
import { OverviewTab } from "./components/OverviewTab";
import { UsersTab } from "./components/UsersTab";
import { WardrobeTab } from "./components/WardrobeTab";
import { EngagementTab } from "./components/EngagementTab";

import "./Admin.less";

type Range = "6" | "12" | "24" | "all";

const RANGES: { label: string; value: Range }[] = [
  { label: "6 months", value: "6" },
  { label: "12 months", value: "12" },
  { label: "24 months", value: "24" },
  { label: "All time", value: "all" },
];

export const Admin: React.FC = observer(() => {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [range, setRange] = useState<Range>("12");

  const isAdmin = authStore.hasAccess && isAdminUser(userStore.id);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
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

  const timeline = useMemo(() => {
    if (!stats) return [];
    return range === "all"
      ? stats.timeline
      : stats.timeline.slice(-Number(range));
  }, [stats, range]);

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
      <div className="admin__loading">
        <Spin size="large" />
      </div>
    );
  }

  // The page doesn't exist for anybody but the admin
  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="admin">
      <header className="admin__header">
        <div>
          <h1 className="admin__title">Admin dashboard</h1>
          <p className="admin__subtitle">
            {stats
              ? `Data as of ${formatDate(stats.generatedAt)}, ${new Date(
                  stats.generatedAt,
                ).toLocaleTimeString()}`
              : "Users and usage of Rewaer"}
          </p>
        </div>
        <div className="admin__controls">
          <Segmented
            options={RANGES}
            value={range}
            onChange={(value) => setRange(value as Range)}
            aria-label="Time range of the monthly charts"
          />
          <Button icon={<ReloadOutlined />} onClick={load} loading={loading}>
            Refresh
          </Button>
        </div>
      </header>

      {error && (
        <Alert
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

      {!stats && !error && (
        <div className="admin__loading">
          <Spin size="large" />
        </div>
      )}

      {stats && (
        <Tabs
          className="admin__tabs"
          defaultActiveKey="overview"
          items={[
            {
              key: "overview",
              label: "Overview",
              children: <OverviewTab stats={stats} timeline={timeline} />,
            },
            {
              key: "users",
              label: `Users (${stats.kpis.totalUsers})`,
              children: (
                <UsersTab stats={stats} timeline={timeline} now={now} />
              ),
            },
            {
              key: "wardrobe",
              label: "Items & Looks",
              children: <WardrobeTab stats={stats} timeline={timeline} />,
            },
            {
              key: "engagement",
              label: "Engagement",
              children: <EngagementTab stats={stats} timeline={timeline} />,
            },
          ]}
        />
      )}
    </div>
  );
});
