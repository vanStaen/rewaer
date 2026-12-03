import React, { ReactNode, useState } from "react";
import { TableOutlined, BarChartOutlined } from "@ant-design/icons";

export interface TableView {
  columns: string[];
  rows: (string | number)[][];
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
    <section className={`chartCard ${wide ? "chartCard--wide" : ""}`}>
      <header className="chartCard__header">
        <div>
          <h3 className="chartCard__title">{title}</h3>
          {subtitle && <p className="chartCard__subtitle">{subtitle}</p>}
        </div>
        {table && (
          <button
            type="button"
            className="chartCard__toggle"
            onClick={() => setShowTable((v) => !v)}
            aria-pressed={showTable}
            title={showTable ? "Show the chart" : "Show the data as a table"}
          >
            {showTable ? <BarChartOutlined /> : <TableOutlined />}
            {showTable ? "Chart" : "Table"}
          </button>
        )}
      </header>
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
                    <td key={j}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        children
      )}
    </section>
  );
};
