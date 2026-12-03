import React from "react";

import { AdminStats, CountEntry, MonthPoint } from "../adminTypes";
import { ChartCard } from "../charts/ChartCard";
import { TimeSeriesChart } from "../charts/TimeSeriesChart";
import { ColumnChart } from "../charts/ColumnChart";
import { BarList, BarListRow } from "../charts/BarList";
import { KpiTile } from "../charts/KpiTile";
import { ProportionBar } from "../charts/ProportionBar";
import { Heatmap } from "../charts/Heatmap";
import { formatMonth, formatNumber, formatPercent } from "../helpers/format";
import {
  brandLabel,
  colorLabel,
  itemCategoryLabel,
  lookCategoryLabel,
  patternLabel,
  seasonLabel,
  statusLabel,
} from "../helpers/labels";
import { VIZ } from "../helpers/palette";
import { barListTable, seriesTable } from "../helpers/tables";

interface TabProps {
  stats: AdminStats;
  timeline: MonthPoint[];
}

const toRows = (
  entries: CountEntry<string | number | null>[],
  label: (key: string | number | null) => string,
): BarListRow[] =>
  entries.map((e) => ({
    key: String(e.key),
    label: label(e.key),
    value: e.count,
  }));

export const WardrobeTab: React.FC<TabProps> = ({ stats, timeline }) => {
  const { kpis } = stats;

  const cumulative = [
    { key: "cumulativeItems", label: "Items", color: VIZ.items },
    { key: "cumulativeLooks", label: "Looks", color: VIZ.looks },
  ];
  const itemCategories = toRows(stats.items.byCategory, itemCategoryLabel);
  const itemStatuses = toRows(stats.items.byStatus, statusLabel);
  const itemColors = toRows(stats.items.byColor, colorLabel);
  const itemPatterns = toRows(stats.items.byPattern, patternLabel);
  const itemBrands = toRows(stats.items.byBrand, brandLabel);
  const lookCategories = toRows(stats.looks.byCategory, lookCategoryLabel);
  const lookSeasons = toRows(stats.looks.bySeason, seasonLabel);
  const itemsPerLook = stats.looks.itemsPerLook.map((e) => ({
    items: e.key >= 8 ? "8+" : String(e.key),
    looks: e.count,
  }));
  const itemsPerLookSeries = [
    { key: "looks", label: "Looks", color: VIZ.looks },
  ];

  return (
    <>
      <div className="admin__kpis">
        <KpiTile
          label="Items"
          value={formatNumber(kpis.totalItems)}
          caption={`${formatNumber(kpis.activeItems)} active · ${formatNumber(kpis.archivedItems)} archived`}
        />
        <KpiTile
          label="Items per user"
          value={formatNumber(kpis.avgItemsPerUser)}
          caption={`Median ${formatNumber(kpis.medianItemsPerUser)} · ${formatNumber(kpis.avgItemsPerActiveCreator)} per user with items`}
        />
        <KpiTile
          label="Items worn in a look"
          value={formatPercent(kpis.itemUsageRate)}
          caption={`${formatNumber(kpis.itemsUsedInLooks)} items used at least once`}
        />
        <KpiTile
          label="Shared items"
          value={formatNumber(kpis.sharedItems)}
          caption={`${formatNumber(kpis.itemsWithLink)} with a shop link · ${formatNumber(kpis.itemsWithBrand)} with a brand`}
        />
        <KpiTile
          label="Looks"
          value={formatNumber(kpis.totalLooks)}
          caption={`${formatNumber(kpis.activeLooks)} active · ${formatNumber(kpis.archivedLooks)} archived`}
        />
        <KpiTile
          label="Looks per user"
          value={formatNumber(kpis.avgLooksPerUser)}
          caption={`${formatNumber(kpis.usersWithLook)} users created a look`}
        />
        <KpiTile
          label="Items per look"
          value={formatNumber(kpis.avgItemsPerLook)}
          caption="Average"
        />
        <KpiTile
          label="Favorites"
          value={formatNumber(kpis.favoriteItems + kpis.favoriteLooks)}
          caption={`${formatNumber(kpis.favoriteItems)} items · ${formatNumber(kpis.favoriteLooks)} looks`}
        />
      </div>

      <div className="admin__grid">
        <ChartCard
          title="Wardrobe growth"
          subtitle="Cumulative items and looks"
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
            formatX={(m) => formatMonth(m, true)}
            formatXLong={formatMonth}
            ariaLabel="Cumulative items and looks per month"
          />
        </ChartCard>
        <ChartCard
          title="Visibility & origin"
          subtitle="How the content splits"
        >
          <div className="admin__proportions">
            <ProportionBar
              title="Item visibility"
              parts={[
                {
                  label: "Public",
                  value: kpis.totalItems - kpis.privateItems,
                  color: VIZ.items,
                },
                { label: "Private", value: kpis.privateItems, color: VIZ.rest },
              ]}
            />
            <ProportionBar
              title="Look visibility"
              parts={[
                {
                  label: "Public",
                  value: kpis.totalLooks - kpis.privateLooks,
                  color: VIZ.looks,
                },
                { label: "Private", value: kpis.privateLooks, color: VIZ.rest },
              ]}
            />
            <ProportionBar
              title="Look origin"
              parts={[
                {
                  label: "With a photo",
                  value: kpis.looksWithPhoto,
                  color: VIZ.looks,
                },
                {
                  label: "Made from items",
                  value: kpis.looksFromItems,
                  color: VIZ.rest,
                },
              ]}
            />
            <ProportionBar
              title="Items used in looks"
              parts={[
                {
                  label: "Used",
                  value: kpis.itemsUsedInLooks,
                  color: VIZ.items,
                },
                {
                  label: "Never used",
                  value: kpis.totalItems - kpis.itemsUsedInLooks,
                  color: VIZ.rest,
                },
              ]}
            />
          </div>
        </ChartCard>
        <ChartCard
          title="Item categories"
          subtitle="Top 12"
          table={barListTable(itemCategories, "Category")}
        >
          <BarList rows={itemCategories} color={VIZ.items} />
        </ChartCard>
        <ChartCard
          title="Item status"
          subtitle="Available, for sale, sold, lent..."
          table={barListTable(itemStatuses, "Status")}
        >
          <BarList rows={itemStatuses} color={VIZ.items} />
        </ChartCard>
        <ChartCard
          title="Item colors"
          subtitle="An item can have several colors"
          table={barListTable(itemColors, "Color")}
        >
          <BarList rows={itemColors} color={VIZ.items} />
        </ChartCard>
        <ChartCard
          title="Top brands"
          subtitle="Items with a brand, top 12"
          table={barListTable(itemBrands, "Brand")}
        >
          <BarList rows={itemBrands} color={VIZ.items} />
        </ChartCard>
        <ChartCard
          title="Item patterns"
          table={barListTable(itemPatterns, "Pattern")}
        >
          <BarList rows={itemPatterns} color={VIZ.items} />
        </ChartCard>
        <ChartCard
          title="Look categories"
          table={barListTable(lookCategories, "Category")}
        >
          <BarList rows={lookCategories} color={VIZ.looks} />
        </ChartCard>
        <ChartCard
          title="Look seasons"
          table={barListTable(lookSeasons, "Season")}
        >
          <BarList rows={lookSeasons} color={VIZ.looks} />
        </ChartCard>
        <ChartCard
          title="Items per look"
          subtitle="Number of looks by number of items"
          table={seriesTable(
            itemsPerLook,
            "items",
            "Items",
            itemsPerLookSeries,
            (x) => x,
          )}
        >
          <ColumnChart
            data={itemsPerLook}
            xKey="items"
            series={itemsPerLookSeries}
            formatX={(x) => x}
            formatXLong={(x) => `${x} items`}
            showValues
            ariaLabel="Looks by number of items"
          />
        </ChartCard>
        <ChartCard
          title="When is content created?"
          subtitle="Items and looks per weekday and hour (UTC), all time"
          wide
          table={{
            columns: ["Day", ...Array.from({ length: 24 }, (_, h) => `${h}h`)],
            rows: stats.heatmap.map((row, d) => [
              ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][d],
              ...row,
            ]),
          }}
        >
          <Heatmap values={stats.heatmap} unit="items & looks" />
        </ChartCard>
      </div>
    </>
  );
};
