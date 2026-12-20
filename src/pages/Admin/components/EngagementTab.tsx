import React from "react";

import { AdminStats, MonthPoint, TopUser } from "../adminTypes";
import { ChartCard } from "../charts/ChartCard";
import { TimeSeriesChart } from "../charts/TimeSeriesChart";
import { ColumnChart } from "../charts/ColumnChart";
import { BarList, BarListRow } from "../charts/BarList";
import { KpiTile } from "../charts/KpiTile";
import { HoneypotCatches } from "./HoneypotCatches";
import { ProportionBar } from "../charts/ProportionBar";
import { formatMonth, formatNumber, formatPercent } from "../helpers/format";
import { notificationLabel } from "../helpers/labels";
import { VIZ } from "../helpers/palette";
import { barListTable, seriesTable } from "../helpers/tables";

interface TabProps {
  stats: AdminStats;
  timeline: MonthPoint[];
}

const topRows = (users: TopUser[]): BarListRow[] =>
  users.map((u) => ({ key: String(u.id), label: u.userName, value: u.count }));

const short = (m: string) => formatMonth(m, true);

export const EngagementTab: React.FC<TabProps> = ({ stats, timeline }) => {
  const { kpis } = stats;

  const social = [
    { key: "friendships", label: "New friendships", color: VIZ.friends },
    { key: "follows", label: "New follows", color: VIZ.follows },
  ];
  const notifications = [
    { key: "notifications", label: "Notifications", color: VIZ.users },
  ];
  const honeypots = [
    { key: "honeypots", label: "Bots caught", color: VIZ.users },
  ];
  const notificationTypes = stats.notifications.byType.map((n) => ({
    key: String(n.key),
    label: notificationLabel(n.key),
    value: n.count,
  }));
  const leaderboards: {
    title: string;
    rows: BarListRow[];
    color: string;
  }[] = [
    { title: "Most items", rows: topRows(stats.top.items), color: VIZ.items },
    { title: "Most looks", rows: topRows(stats.top.looks), color: VIZ.looks },
    {
      title: "Most likes received",
      rows: topRows(stats.top.likesReceived),
      color: VIZ.users,
    },
    {
      title: "Most friends",
      rows: topRows(stats.top.friends),
      color: VIZ.friends,
    },
    {
      title: "Most followers",
      rows: topRows(stats.top.followers),
      color: VIZ.follows,
    },
  ];

  const likes = kpis.itemLikes + kpis.lookLikes;
  const dislikes = kpis.itemDislikes + kpis.lookDislikes;

  return (
    <>
      <div className="admin__kpis">
        <KpiTile
          label="Likes"
          value={formatNumber(likes)}
          caption={`${formatNumber(kpis.itemLikes)} on items · ${formatNumber(kpis.lookLikes)} on looks`}
        />
        <KpiTile
          label="Like ratio"
          value={formatPercent(kpis.likeRatio)}
          caption={`${formatNumber(dislikes)} dislikes`}
        />
        <KpiTile
          label="Friendships"
          value={formatNumber(kpis.friendships)}
          caption={`${formatNumber(kpis.pendingFriendRequests)} pending requests`}
        />
        <KpiTile
          label="Friends per user"
          value={formatNumber(kpis.avgFriendsPerUser)}
          caption={`${formatNumber(kpis.usersWithFriend)} users have a friend`}
        />
        <KpiTile
          label="Follows"
          value={formatNumber(kpis.follows)}
          caption={`${formatNumber(kpis.totalUsers ? kpis.follows / kpis.totalUsers : 0)} per user`}
        />
        <KpiTile
          label="Notifications sent"
          value={formatNumber(kpis.notifications)}
          caption={`${formatPercent(kpis.notificationsSeenRate)} have been seen`}
        />
        <KpiTile
          label="Shared items"
          value={formatNumber(kpis.sharedItems)}
          caption="Items shared with at least one friend"
        />
        <KpiTile
          label="Username changes"
          value={formatNumber(kpis.usernameChanges)}
          caption="All users together"
        />
      </div>

      <div className="admin__grid">
        <ChartCard
          title="Social graph growth"
          subtitle="New friendships and follows per month"
          table={seriesTable(timeline, "month", "Month", social, formatMonth)}
        >
          <TimeSeriesChart
            data={timeline}
            xKey="month"
            series={social}
            formatX={short}
            formatXLong={formatMonth}
            ariaLabel="New friendships and follows per month"
          />
        </ChartCard>
        <ChartCard title="Reactions" subtitle="Likes vs. dislikes">
          <div className="admin__proportions">
            <ProportionBar
              title="On items"
              parts={[
                { label: "Likes", value: kpis.itemLikes, color: VIZ.items },
                {
                  label: "Dislikes",
                  value: kpis.itemDislikes,
                  color: VIZ.rest,
                },
              ]}
            />
            <ProportionBar
              title="On looks"
              parts={[
                { label: "Likes", value: kpis.lookLikes, color: VIZ.looks },
                {
                  label: "Dislikes",
                  value: kpis.lookDislikes,
                  color: VIZ.rest,
                },
              ]}
            />
            <ProportionBar
              title="Notifications"
              parts={[
                {
                  label: "Seen",
                  value: kpis.notificationsSeen,
                  color: VIZ.users,
                },
                {
                  label: "Unseen",
                  value: kpis.notifications - kpis.notificationsSeen,
                  color: VIZ.rest,
                },
              ]}
            />
          </div>
        </ChartCard>
        <ChartCard
          title="Notifications per month"
          table={seriesTable(
            timeline,
            "month",
            "Month",
            notifications,
            formatMonth,
          )}
        >
          <ColumnChart
            data={timeline}
            xKey="month"
            series={notifications}
            formatX={short}
            formatXLong={formatMonth}
            ariaLabel="Notifications per month"
          />
        </ChartCard>
        <ChartCard
          title="Notification types"
          table={barListTable(notificationTypes, "Type")}
        >
          <BarList rows={notificationTypes} color={VIZ.users} />
        </ChartCard>
        <ChartCard
          title="Bots caught per month"
          subtitle="Sign-ups and contact messages blocked by the honeypot"
          table={seriesTable(
            timeline,
            "month",
            "Month",
            honeypots,
            formatMonth,
          )}
        >
          <ColumnChart
            data={timeline}
            xKey="month"
            series={honeypots}
            formatX={short}
            formatXLong={formatMonth}
            ariaLabel="Bots caught per month"
          />
        </ChartCard>
        <HoneypotCatches />
        {leaderboards.map((board) => (
          <ChartCard
            key={board.title}
            title={board.title}
            subtitle="Top 10 users"
            table={barListTable(board.rows, "User")}
          >
            <BarList
              rows={board.rows}
              color={board.color}
              emptyText="Nobody yet"
            />
          </ChartCard>
        ))}
      </div>
    </>
  );
};
