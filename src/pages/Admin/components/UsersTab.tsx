import React from "react";

import { AdminStats, DayPoint, MonthPoint } from "../adminTypes";
import { ChartCard } from "../charts/ChartCard";
import { ColumnChart } from "../charts/ColumnChart";
import { BarList } from "../charts/BarList";
import { KpiTile } from "../charts/KpiTile";
import { ProportionBar } from "../charts/ProportionBar";
import { UserTable } from "./UserTable";
import { UserAvatarWall } from "./UserAvatarWall";
import {
  formatDay,
  formatMonth,
  formatNumber,
  formatPercent,
} from "../helpers/format";
import { genderLabel, languageLabel } from "../helpers/labels";
import { VIZ } from "../helpers/palette";
import { barListTable, seriesTable } from "../helpers/tables";

interface TabProps {
  stats: AdminStats;
  timeline: MonthPoint[];
  now: Date;
  onArchive: (userId: number, archived: boolean) => Promise<void>;
  onDelete: (userId: number) => Promise<void>;
}

// User names shown in the tooltips (and in the table view)
const lastSeenNames = (row: object) =>
  (row as DayPoint | MonthPoint).lastSeenUsers;
const signupNames = (row: object) => (row as DayPoint | MonthPoint).signupUsers;

export const UsersTab: React.FC<TabProps> = ({
  stats,
  timeline,
  now,
  onArchive,
  onDelete,
}) => {
  const { kpis } = stats;

  const lastSeen = [{ key: "lastSeen", label: "Users", color: VIZ.users }];
  const signupsDaily = [{ key: "signups", label: "Signups", color: VIZ.users }];
  const genderRows = stats.users.gender.map((g) => ({
    key: String(g.key),
    label: genderLabel(g.key),
    value: g.count,
  }));
  const languageRows = stats.users.language.map((l) => ({
    key: String(l.key),
    label: languageLabel(l.key),
    value: l.count,
  }));
  const itemsPerUser = stats.users.itemsPerUser.map((b) => ({
    bucket: b.key,
    users: b.count,
  }));
  const looksPerUser = stats.users.looksPerUser.map((b) => ({
    bucket: b.key,
    users: b.count,
  }));
  const perUserSeries = (color: string) => [
    { key: "users", label: "Users", color },
  ];
  const identity = (x: string) => x;

  return (
    <>
      <div className="admin__kpis">
        <KpiTile
          label="Daily active users"
          value={formatNumber(kpis.dau)}
          caption="Active in the last 24 hours"
        />
        <KpiTile
          label="Weekly active users"
          value={formatNumber(kpis.wau)}
          caption={`${formatPercent(kpis.totalUsers ? kpis.wau / kpis.totalUsers : 0)} of all users`}
        />
        <KpiTile
          label="Monthly active users"
          value={formatNumber(kpis.mau)}
          caption={`${formatPercent(kpis.totalUsers ? kpis.mau / kpis.totalUsers : 0)} of all users`}
        />
        <KpiTile
          label="Verified users"
          value={formatNumber(kpis.verifiedUsers)}
          caption={`${formatPercent(kpis.verificationRate)} of all users`}
        />
        <KpiTile
          label="Archived accounts"
          value={formatNumber(kpis.archivedUsers)}
          caption={`${formatPercent(
            kpis.archivedUsers /
              Math.max(1, kpis.totalUsers + kpis.archivedUsers),
          )} of all accounts · not counted as users`}
        />
        <KpiTile
          label="Median account age"
          value={`${formatNumber(kpis.medianAccountAgeDays)} days`}
        />
        <KpiTile
          label="Time to first content"
          value={`${formatNumber(kpis.medianDaysToFirstContent)} days`}
          caption="Median, from signup to first item or look"
        />
        <KpiTile
          label="Bots caught"
          value={formatNumber(kpis.honeypotCatches)}
          caption={`${formatNumber(kpis.honeypotCatches30d)} in the last 30 days (honeypot)`}
        />
      </div>

      <div className="admin__grid">
        <ChartCard title="Account health" subtitle="How the user base splits">
          <div className="admin__proportions">
            <ProportionBar
              title="Email verification"
              parts={[
                {
                  label: "Verified",
                  value: kpis.verifiedUsers,
                  color: VIZ.users,
                },
                {
                  label: "Not verified",
                  value: kpis.unverifiedUsers,
                  color: VIZ.rest,
                },
              ]}
            />
            <ProportionBar
              title="Accounts"
              parts={[
                {
                  label: "Users",
                  value: kpis.totalUsers,
                  color: VIZ.users,
                },
                {
                  label: "Archived",
                  value: kpis.archivedUsers,
                  color: VIZ.rest,
                },
              ]}
            />
            <ProportionBar
              title="Profile picture"
              parts={[
                {
                  label: "With avatar",
                  value: kpis.usersWithAvatar,
                  color: VIZ.users,
                },
                {
                  label: "Without avatar",
                  value: kpis.totalUsers - kpis.usersWithAvatar,
                  color: VIZ.rest,
                },
              ]}
            />
            <ProportionBar
              title="Engagement in the last 30 days"
              parts={[
                { label: "Active", value: kpis.mau, color: VIZ.users },
                {
                  label: "Dormant",
                  value: kpis.totalUsers - kpis.mau,
                  color: VIZ.rest,
                },
              ]}
            />
          </div>
        </ChartCard>
        <ChartCard
          title="Users last seen per day"
          subtitle="Day of the last activity of each user, last 90 days"
          table={seriesTable(
            stats.daily,
            "day",
            "Day",
            lastSeen,
            (d) => formatDay(d, true),
            lastSeenNames,
          )}
        >
          <ColumnChart
            data={stats.daily}
            xKey="day"
            series={lastSeen}
            formatX={(d) => formatDay(d)}
            formatXLong={(d) => formatDay(d, true)}
            ariaLabel="Users by day of last activity"
            names={lastSeenNames}
          />
        </ChartCard>
        <ChartCard
          title="Signups per day"
          subtitle="Last 90 days"
          table={seriesTable(
            stats.daily,
            "day",
            "Day",
            signupsDaily,
            (d) => formatDay(d, true),
            signupNames,
          )}
        >
          <ColumnChart
            data={stats.daily}
            xKey="day"
            series={signupsDaily}
            formatX={(d) => formatDay(d)}
            formatXLong={(d) => formatDay(d, true)}
            ariaLabel="Signups per day"
            names={signupNames}
          />
        </ChartCard>
        <ChartCard
          title="Users last seen per month"
          subtitle="Month of the last activity of each user"
          table={seriesTable(
            timeline,
            "month",
            "Month",
            lastSeen,
            formatMonth,
            lastSeenNames,
          )}
        >
          <ColumnChart
            data={timeline}
            xKey="month"
            series={lastSeen}
            formatX={(m) => formatMonth(m, true)}
            formatXLong={formatMonth}
            showValues
            ariaLabel="Users by month of last activity"
            names={lastSeenNames}
          />
        </ChartCard>
        <ChartCard
          title="Wardrobe type"
          subtitle="Gender the wardrobe is based on"
          table={barListTable(genderRows, "Wardrobe")}
        >
          <BarList rows={genderRows} color={VIZ.users} />
        </ChartCard>
        <ChartCard
          title="Languages"
          subtitle="Language of the interface"
          table={barListTable(languageRows, "Language")}
        >
          <BarList rows={languageRows} color={VIZ.users} />
        </ChartCard>
        <ChartCard
          title="Items per user"
          subtitle="Number of users by wardrobe size"
          table={seriesTable(
            itemsPerUser,
            "bucket",
            "Items",
            perUserSeries(VIZ.items),
            identity,
          )}
        >
          <ColumnChart
            data={itemsPerUser}
            xKey="bucket"
            series={perUserSeries(VIZ.items)}
            formatX={identity}
            formatXLong={(b) => `${b} items`}
            showValues
            ariaLabel="Users by number of items"
          />
        </ChartCard>
        <ChartCard
          title="Looks per user"
          subtitle="Number of users by number of looks"
          table={seriesTable(
            looksPerUser,
            "bucket",
            "Looks",
            perUserSeries(VIZ.looks),
            identity,
          )}
        >
          <ColumnChart
            data={looksPerUser}
            xKey="bucket"
            series={perUserSeries(VIZ.looks)}
            formatX={identity}
            formatXLong={(b) => `${b} looks`}
            showValues
            ariaLabel="Users by number of looks"
          />
        </ChartCard>
        <ChartCard
          title="All users"
          subtitle="Archived accounts are listed here, but left out of every statistic. Click a row for details, a username to open the profile."
          wide
        >
          <UserTable
            users={stats.users.list}
            now={now}
            onArchive={onArchive}
            onDelete={onDelete}
          />
        </ChartCard>
        <ChartCard
          title="All avatars"
          subtitle={`${formatNumber(stats.users.list.length)} accounts, the oldest first. Click an avatar to open the profile.`}
          wide
        >
          <UserAvatarWall users={stats.users.list} />
        </ChartCard>
      </div>
    </>
  );
};
