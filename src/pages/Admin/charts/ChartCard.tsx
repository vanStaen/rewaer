import React, { ReactNode, useState } from "react";
import { TableOutlined, BarChartOutlined } from "@ant-design/icons";

import { DetailCard } from "@pages/Items/ItemDetail/components/DetailCard/DetailCard";

export interface TableView {
  columns: string[];
  rows: (string | number)[][];
  // The last column lists names (wrapped, left aligned)
  namesColumn?: boolean;
}

interface ChartCardProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  // When given, the data can also be read as a table
  table?: TableView;
  wide?: boolean;
}

export const ChartCard: React.FC<ChartCardProps> = ({
  title,
  subtitle,
  children,
  table,
  wide = false,
}) => {
  const [showTable, setShowTable] = useState(false);
  return (
    <DetailCard
      className={`chartCard ${wide ? "chartCard--wide" : ""}`}
      title={title}
      description={subtitle}
      action={
        table && (
          <button
            type="button"
            className="detailLink chartCard__toggle"
            onClick={() => setShowTable((v) => !v)}
            aria-pressed={showTable}
            title={showTable ? "Show the chart" : "Show the data as a table"}
          >
            {showTable ? <BarChartOutlined /> : <TableOutlined />}
            {showTable ? "Chart" : "Table"}
          </button>
        )
      }
    >
      <div className="chartCard__body">
        {showTable && table ? (
          <div className="chartCard__tableWrapper">
            <table className="chartCard__table">
              <thead>
                <tr>
                  {table.columns.map((c) => (
                    <th key={c}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row, i) => (
                  <tr key={i}>
                    {row.map((cell, j) => (
                      <td
                        key={j}
                        className={
                          table.namesColumn && j === row.length - 1
                            ? "chartCard__names"
                            : undefined
                        }
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          children
        )}
      </div>
    </DetailCard>
  );
};
