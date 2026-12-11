import React from "react";

import { AdminStats, MonthPoint } from "../adminTypes";
import { ChartCard } from "../charts/ChartCard";
import { TimeSeriesChart } from "../charts/TimeSeriesChart";
import { ColumnChart } from "../charts/ColumnChart";
import { BarList } from "../charts/BarList";
import { KpiTile } from "../charts/KpiTile";
import {
  RECENT_DAYS,
  RecentlyActiveUsers,
  recentlyActiveUsers,
} from "./RecentlyActiveUsers";
import {
  formatDay,
  formatGrowth,
  formatLastSeen,
  formatMonth,
  formatNumber,
  formatPercent,
} from "../helpers/format";
import { funnelLabel, recencyLabel } from "../helpers/labels";
import { VIZ } from "../helpers/palette";
import { barListTable, seriesTable } from "../helpers/tables";

interface TabProps {
  stats: AdminStats;
  timeline: MonthPoint[];
  now: Date;
}

const short = (m: string) => formatMonth(m, true);

export const OverviewTab: React.FC<TabProps> = ({ stats, timeline, now }) => {
  const { kpis } = stats;

  const cumulative = [
    { key: "cumulativeUsers", label: "Users", color: VIZ.users },
  ];
  const signups = [{ key: "signups", label: "Signups", color: VIZ.users }];
  const content = [
    { key: "items", label: "Items", color: VIZ.items },
    { key: "looks", label: "Looks", color: VIZ.looks },
  ];
  const daily = [
    { key: "items", label: "Items", color: VIZ.items },
    { key: "looks", label: "Looks", color: VIZ.looks },
    { key: "signups", label: "Signups", color: VIZ.users },
  ];

  const funnelRows = stats.users.funnel.map((step) => ({
    key: step.key,
    label: funnelLabel(step.key),
    value: step.count,
    hint: formatPercent(kpis.totalUsers > 0 ? step.count / kpis.totalUsers : 0),
  }));
  const recencyRows = stats.users.recency.map((b) => ({
    key: b.key,
    label: recencyLabel(b.key),
    value: b.count,
  }));
  const recentUsers = recentlyActiveUsers(stats.users.list, now);

  return (
    <>
      <div className="admin__kpis">
        <KpiTile
          label="Total users"
          value={formatNumber(kpis.totalUsers)}
          caption={`${formatNumber(kpis.newUsers7d)} new in the last 7 days`}
        />
        <KpiTile
          label="New users (30 days)"
          value={formatNumber(kpis.newUsers30d)}
          delta={formatGrowth(kpis.newUsersGrowth)}
        />
        <KpiTile
          label="Email verification rate"
          value={formatPercent(kpis.verificationRate)}
          caption={`${formatNumber(kpis.unverifiedUsers)} not verified yet`}
        />
        <KpiTile
          label="Monthly active users"
          value={formatNumber(kpis.mau)}
          caption={`WAU ${formatNumber(kpis.wau)} · DAU ${formatNumber(kpis.dau)}`}
        />
        <KpiTile
          label="Stickiness (DAU / MAU)"
          value={formatPercent(kpis.stickiness)}
          caption="Share of monthly users active today"
        />
        <KpiTile
          label="Activation rate"
          value={formatPercent(kpis.activationRate)}
          caption="Users with at least one item or look"
        />
        <KpiTile
          label="Content created (30 days)"
          value={formatNumber(kpis.contentCreated30d)}
          delta={formatGrowth(kpis.contentGrowth)}
        />
        <KpiTile
          label="Items · Looks"
          value={`${formatNumber(kpis.totalItems)} · ${formatNumber(kpis.totalLooks)}`}
          caption={`${formatNumber(kpis.friendships)} friendships`}
        />
      </div>

      <div className="admin__grid">
        <ChartCard
          title="Registered users"
          subtitle="Cumulative number of accounts"
          table={seriesTable(
            timeline,
            "month",
            "Month",
            cumulative,
            formatMonth,
          )}
        >
          <TimeSeriesChart
            data={timeline}
            xKey="month"
            series={cumulative}
            formatX={short}
            formatXLong={formatMonth}
            area
            ariaLabel="Cumulative registered users per month"
          />
        </ChartCard>
        <ChartCard
          title="Signups per month"
          subtitle="New accounts created"
          table={seriesTable(
            timeline,
            "month",
            "Month",
            signups,
            formatMonth,
            (row) => (row as MonthPoint).signupUsers,
          )}
        >
          <ColumnChart
            data={timeline}
            xKey="month"
            series={signups}
            formatX={short}
            formatXLong={formatMonth}
            showValues
            ariaLabel="Signups per month"
            names={(row) => (row as MonthPoint).signupUsers}
          />
        </ChartCard>
        <ChartCard
          title="Content created per month"
          subtitle="New items and looks, stacked"
          table={seriesTable(timeline, "month", "Month", content, formatMonth)}
        >
          <ColumnChart
            data={timeline}
            xKey="month"
            series={content}
            formatX={short}
            formatXLong={formatMonth}
            ariaLabel="Items and looks created per month"
          />
        </ChartCard>
        <ChartCard
          title="Daily activity"
          subtitle="Last 90 days"
          table={seriesTable(stats.daily, "day", "Day", daily, (d) =>
            formatDay(d, true),
          )}
        >
          <TimeSeriesChart
            data={stats.daily}
            xKey="day"
            series={daily}
            formatX={(d) => formatDay(d)}
            formatXLong={(d) => formatDay(d, true)}
            ariaLabel="Items, looks and signups per day over the last 90 days"
          />
        </ChartCard>
        <ChartCard
          title="Activation funnel"
          subtitle="Users who reached each step (share of all users)"
          table={barListTable(funnelRows, "Step")}
        >
          <BarList rows={funnelRows} color={VIZ.users} shareOf="first" />
        </ChartCard>
        <ChartCard
          title="Last seen"
          subtitle="Users by time since their last activity"
          table={barListTable(recencyRows, "Last seen")}
        >
          <BarList rows={recencyRows} color={VIZ.users} />
        </ChartCard>
        <ChartCard
          title={`Online in the last ${RECENT_DAYS} days`}
          subtitle={`${formatNumber(recentUsers.length)} ${recentUsers.length === 1 ? "user" : "users"}, most recent first`}
          table={{
            columns: ["User", "Last seen"],
            rows: recentUsers.map((u) => [
              u.userName,
              formatLastSeen(u.lastActive, now),
            ]),
          }}
        >
          <RecentlyActiveUsers users={recentUsers} now={now} />
        </ChartCard>
      </div>
    </>
  );
};
