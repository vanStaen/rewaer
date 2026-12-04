import React from "react";

import { AdminStats, DayPoint, MonthPoint, TopUser } from "../adminTypes";
import { ChartCard } from "../charts/ChartCard";
import { ColumnChart } from "../charts/ColumnChart";
import { TimeSeriesChart } from "../charts/TimeSeriesChart";
import { BarList, BarListRow } from "../charts/BarList";
import { KpiTile } from "../charts/KpiTile";
import { ProportionBar } from "../charts/ProportionBar";
import {
  formatDay,
  formatMonth,
  formatNumber,
  formatPercent,
} from "../helpers/format";
import { VIZ } from "../helpers/palette";
import { barListTable, seriesTable } from "../helpers/tables";

interface TabProps {
  stats: AdminStats;
  timeline: MonthPoint[];
}

const topRows = (users: TopUser[]): BarListRow[] =>
  users.map((u) => ({ key: String(u.id), label: u.userName, value: u.count }));

const short = (m: string) => formatMonth(m, true);

const growthCaption = (growth: number | null) =>
  growth === null
    ? "No messages the 30 days before"
    : `${growth >= 0 ? "+" : ""}${formatPercent(growth)} vs. the 30 days before`;

/**
 * How the messages between users are used. Only who wrote to whom and
 * when: the admin never sees the text of the messages.
 */
export const MessagesTab: React.FC<TabProps> = ({ stats, timeline }) => {
  const { kpis } = stats;

  const messagesSeries = [
    { key: "messages", label: "Messages", color: VIZ.users },
  ];
  const conversationsSeries = [
    { key: "conversations", label: "New conversations", color: VIZ.friends },
  ];
  const daily: DayPoint[] = stats.daily;

  return (
    <>
      <div className="admin__kpis">
        <KpiTile
          label="Messages sent"
          value={formatNumber(kpis.messages)}
          caption={`${formatNumber(kpis.messages30d)} in the last 30 days`}
        />
        <KpiTile
          label="Messages, last 30 days"
          value={formatNumber(kpis.messages30d)}
          caption={growthCaption(kpis.messagesGrowth)}
        />
        <KpiTile
          label="Conversations"
          value={formatNumber(kpis.conversations)}
          caption={`${formatNumber(kpis.avgMessagesPerConversation)} messages each on average`}
        />
        <KpiTile
          label="Pending requests"
          value={formatNumber(kpis.pendingConversations)}
          caption="Messages from non-friends, not accepted yet"
        />
        <KpiTile
          label="Users writing"
          value={formatNumber(kpis.messagingUsers)}
          caption={`${formatPercent(kpis.messagingRate)} of all users sent a message`}
        />
        <KpiTile
          label="Users writing, last 30 days"
          value={formatNumber(kpis.messagingUsers30d)}
          caption={`${formatPercent(
            kpis.mau ? kpis.messagingUsers30d / kpis.mau : 0,
          )} of the monthly active users`}
        />
        <KpiTile
          label="Read rate"
          value={formatPercent(kpis.messagesReadRate)}
          caption={`${formatNumber(kpis.messages - kpis.messagesRead)} messages not read yet`}
        />
      </div>

      <div className="admin__grid">
        <ChartCard
          title="Messages per day"
          subtitle="Last 90 days"
          table={seriesTable(daily, "day", "Day", messagesSeries, (d) =>
            formatDay(d, true),
          )}
        >
          <ColumnChart
            data={daily}
            xKey="day"
            series={messagesSeries}
            formatX={(d) => formatDay(d)}
            formatXLong={(d) => formatDay(d, true)}
            ariaLabel="Messages per day"
          />
        </ChartCard>
        <ChartCard title="Conversations and messages" subtitle="How they split">
          <div className="admin__proportions">
            <ProportionBar
              title="Conversations"
              parts={[
                {
                  label: "Accepted",
                  value: kpis.acceptedConversations,
                  color: VIZ.friends,
                },
                {
                  label: "Pending request",
                  value: kpis.pendingConversations,
                  color: VIZ.rest,
                },
              ]}
            />
            <ProportionBar
              title="Messages"
              parts={[
                { label: "Read", value: kpis.messagesRead, color: VIZ.users },
                {
                  label: "Unread",
                  value: kpis.messages - kpis.messagesRead,
                  color: VIZ.rest,
                },
              ]}
            />
            <ProportionBar
              title="Users"
              parts={[
                {
                  label: "Sent a message",
                  value: kpis.messagingUsers,
                  color: VIZ.users,
                },
                {
                  label: "Never wrote",
                  value: kpis.totalUsers - kpis.messagingUsers,
                  color: VIZ.rest,
                },
              ]}
            />
          </div>
        </ChartCard>
        <ChartCard
          title="Messages per month"
          table={seriesTable(
            timeline,
            "month",
            "Month",
            messagesSeries,
            formatMonth,
          )}
        >
          <ColumnChart
            data={timeline}
            xKey="month"
            series={messagesSeries}
            formatX={short}
            formatXLong={formatMonth}
            showValues
            ariaLabel="Messages per month"
          />
        </ChartCard>
        <ChartCard
          title="New conversations per month"
          subtitle="First message between two users"
          table={seriesTable(
            timeline,
            "month",
            "Month",
            conversationsSeries,
            formatMonth,
          )}
        >
          <TimeSeriesChart
            data={timeline}
            xKey="month"
            series={conversationsSeries}
            formatX={short}
            formatXLong={formatMonth}
            area
            ariaLabel="New conversations per month"
          />
        </ChartCard>
        <ChartCard
          title="Most messages sent"
          subtitle="Top 10 users"
          table={barListTable(topRows(stats.top.messagesSent), "User")}
        >
          <BarList
            rows={topRows(stats.top.messagesSent)}
            color={VIZ.users}
            emptyText="Nobody yet"
          />
        </ChartCard>
        <ChartCard
          title="Most conversations"
          subtitle="Top 10 users"
          table={barListTable(topRows(stats.top.conversations), "User")}
        >
          <BarList
            rows={topRows(stats.top.conversations)}
            color={VIZ.friends}
            emptyText="Nobody yet"
          />
        </ChartCard>
      </div>
    </>
  );
};
