import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Button, Segmented, Spin, Table, Tag, message } from "antd";
import type { ColumnsType } from "antd/es/table";
import { Link } from "react-router-dom";
import {
  CheckOutlined,
  CloseOutlined,
  DeleteOutlined,
  InboxOutlined,
  RollbackOutlined,
} from "@ant-design/icons";

import { Confirm } from "@components/Confirm/Confirm";

import {
  AdminReport,
  AdminReports,
  ReportStatus,
  ReportUser,
  ReportedContentSummary,
  ReportedUserSummary,
} from "../adminTypes";
import {
  deleteReportedContent,
  fetchAdminReports,
  setReportStatus,
} from "../reports";
import { KpiTile } from "../charts/KpiTile";
import { formatDate, formatNumber, formatRelative } from "../helpers/format";
import { isAdminUser } from "../helpers/isAdmin";
import { ReportedContentThumb } from "./ReportedContentThumb";

import {
  getItemPath,
  getLookPath,
  getProfileElementPath,
  getProfilePath,
} from "@helpers/routes";
// Labels of the reasons (see server/lib/reportReasons.js)
export const REASON_LABELS: Record<string, string> = {
  illegalContent: "Illegal content",
  harassment: "Harassment or bullying",
  hateSpeech: "Hate speech",
  violence: "Violence or threats",
  sexualContent: "Sexual content",
  childSafety: "Child safety",
  impersonation: "Impersonation",
  privacy: "Privacy violation",
  intellectualProperty: "Intellectual property",
  fraud: "Spam, scam or fraud",
  other: "Other",
};

const reasonLabel = (reason: string) => REASON_LABELS[reason] ?? reason;

const STATUS_COLORS: Record<ReportStatus, string> = {
  open: "warning",
  resolved: "success",
  dismissed: "default",
};

type Filter = ReportStatus | "all";

const FILTERS: { label: string; value: Filter }[] = [
  { label: "Open", value: "open" },
  { label: "Resolved", value: "resolved" },
  { label: "Dismissed", value: "dismissed" },
  { label: "All", value: "all" },
];

const byDate = (a: string, b: string) =>
  new Date(a).getTime() - new Date(b).getTime();

/** Where the admin can see a reported content, if it still exists */
const contentPath = (c: ReportedContentSummary): string | null => {
  if (!c.exists) return null;
  if (c.type === "item") return getItemPath(c.id);
  if (c.type === "look") return getLookPath(c.id);
  return c.author.userName
    ? getProfileElementPath(c.author.userName, "inspiration", c.id)
    : null;
};

const ReasonTags: React.FC<{ reasons: Record<string, number> }> = ({
  reasons,
}) => (
  <div className="userTable__tags">
    {Object.entries(reasons)
      .sort((a, b) => b[1] - a[1])
      .map(([reason, count]) => (
        <Tag key={reason}>
          {reasonLabel(reason)} · {count}
        </Tag>
      ))}
  </div>
);

const UserCell: React.FC<{ user: ReportUser }> = ({ user }) =>
  user.userName ? (
    <div className="userTable__user">
      <Link to={getProfilePath(user.userName)}>{user.userName}</Link>
      <span className="userTable__muted">
        {[user.firstName, user.lastName].filter(Boolean).join(" ")}
        {user.archived && " · archived"}
      </span>
    </div>
  ) : (
    <span className="userTable__muted">Deleted account (#{user.id})</span>
  );

interface ReportsTabProps {
  now: Date;
  onArchive: (userId: number, archived: boolean) => Promise<void>;
  /** Called with the number of open reports, once loaded */
  onOpenCount?: (count: number) => void;
}

export const ReportsTab: React.FC<ReportsTabProps> = ({
  now,
  onArchive,
  onOpenCount,
}) => {
  const [data, setData] = useState<AdminReports | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("open");
  const [pendingId, setPendingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const reports = await fetchAdminReports();
      setData(reports);
      onOpenCount?.(reports.openCount);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [onOpenCount]);

  useEffect(() => {
    load();
  }, [load]);

  const changeStatus = async (report: AdminReport, status: ReportStatus) => {
    setPendingId(`report-${report.id}`);
    try {
      await setReportStatus(report.id, status);
      message.success(`Report #${report.id} is now ${status}`);
      await load();
    } catch {
      message.error(`Report #${report.id} could not be updated`);
    } finally {
      setPendingId(null);
    }
  };

  const removeContent = async (report: AdminReport) => {
    setPendingId(`report-${report.id}`);
    try {
      await deleteReportedContent(report.id);
      message.success(
        `The ${report.elementType} of report #${report.id} was deleted`,
      );
      await load();
    } catch {
      message.error(`The content of report #${report.id} could not be deleted`);
    } finally {
      setPendingId(null);
    }
  };

  // Deletes a reported item, look or inspiration, through its last report
  const removeReportedContent = async (content: ReportedContentSummary) => {
    setPendingId(`content-${content.key}`);
    try {
      await deleteReportedContent(content.lastReportId);
      message.success(`The ${content.type} #${content.id} was deleted`);
      await load();
    } catch {
      message.error(`The ${content.type} #${content.id} could not be deleted`);
    } finally {
      setPendingId(null);
    }
  };

  const toggleArchive = async (user: ReportUser) => {
    const archived = !user.archived;
    setPendingId(`user-${user.id}`);
    try {
      await onArchive(user.id, archived);
      message.success(
        archived
          ? `${user.userName} has been archived`
          : `${user.userName} has been restored`,
      );
      await load();
    } catch {
      message.error(`${user.userName} could not be updated, please try again`);
    } finally {
      setPendingId(null);
    }
  };

  const reports = useMemo(
    () =>
      (data?.reports ?? []).filter(
        (r) => filter === "all" || r.status === filter,
      ),
    [data, filter],
  );

  if (error) {
    return (
      <Alert
        className="admin__error"
        type="error"
        showIcon
        message="The reports could not be loaded"
        description={error}
        action={
          <Button size="small" onClick={load}>
            Retry
          </Button>
        }
      />
    );
  }

  if (!data) {
    return (
      <div className="admin__loading">
        <Spin size="large" />
      </div>
    );
  }

  const userColumns: ColumnsType<ReportedUserSummary> = [
    {
      title: "Reported user",
      key: "user",
      render: (_, s) => <UserCell user={s.user} />,
    },
    {
      title: "Open",
      dataIndex: "open",
      width: 80,
      align: "right",
      sorter: (a, b) => a.open - b.open,
      defaultSortOrder: "descend",
      render: formatNumber,
    },
    {
      title: "Total",
      dataIndex: "total",
      width: 80,
      align: "right",
      sorter: (a, b) => a.total - b.total,
      render: formatNumber,
    },
    {
      title: "Reporters",
      dataIndex: "reporters",
      width: 100,
      align: "right",
      sorter: (a, b) => a.reporters - b.reporters,
      render: formatNumber,
    },
    {
      title: "Reasons",
      key: "reasons",
      render: (_, s) => <ReasonTags reasons={s.reasons} />,
    },
    {
      title: "Last report",
      dataIndex: "lastReportAt",
      width: 120,
      sorter: (a, b) => byDate(a.lastReportAt, b.lastReportAt),
      render: (iso: string) => (
        <span title={formatDate(iso)}>{formatRelative(iso, now)}</span>
      ),
    },
    {
      title: "",
      key: "actions",
      width: 120,
      render: (_, s) =>
        !s.user.userName || isAdminUser(s.user.id) ? null : s.user.archived ? (
          <Button
            size="small"
            className="userTable__action"
            icon={<RollbackOutlined />}
            loading={pendingId === `user-${s.user.id}`}
            onClick={() => toggleArchive(s.user)}
          >
            Restore
          </Button>
        ) : (
          <Confirm
            icon={<InboxOutlined />}
            title={`Archive ${s.user.userName}?`}
            description={
              <span className="userTable__confirm">
                The account no longer shows up in the search. It is reactivated
                if {s.user.userName} logs in again.
              </span>
            }
            okText="Archive"
            cancelText="Cancel"
            onConfirm={() => toggleArchive(s.user)}
          >
            <Button
              size="small"
              className="userTable__action userTable__action--danger"
              icon={<InboxOutlined />}
              loading={pendingId === `user-${s.user.id}`}
            >
              Archive
            </Button>
          </Confirm>
        ),
    },
  ];

  const contentColumns: ColumnsType<ReportedContentSummary> = [
    {
      title: "Reported content",
      key: "content",
      render: (_, c) => {
        const path = contentPath(c);
        const label = `${c.type} #${c.id}`;
        return (
          <div className="reportsTab__element">
            <ReportedContentThumb content={c} />
            <div className="reportsTab__elementBody">
              <div className="reportsTab__content">
                {path ? <Link to={path}>{label}</Link> : <Tag>{label}</Tag>}
                {!c.exists && <Tag color="error">deleted</Tag>}
              </div>
              {c.text && <span className="reportsTab__text">{c.text}</span>}
            </div>
          </div>
        );
      },
    },
    {
      title: "Author",
      key: "author",
      width: 170,
      render: (_, c) => <UserCell user={c.author} />,
    },
    {
      title: "Open",
      dataIndex: "open",
      width: 80,
      align: "right",
      sorter: (a, b) => a.open - b.open,
      defaultSortOrder: "descend",
      render: formatNumber,
    },
    {
      title: "Total",
      dataIndex: "total",
      width: 80,
      align: "right",
      sorter: (a, b) => a.total - b.total,
      render: formatNumber,
    },
    {
      title: "Reasons",
      key: "reasons",
      render: (_, c) => <ReasonTags reasons={c.reasons} />,
    },
    {
      title: "Last report",
      dataIndex: "lastReportAt",
      width: 120,
      sorter: (a, b) => byDate(a.lastReportAt, b.lastReportAt),
      render: (iso: string) => (
        <span title={formatDate(iso)}>{formatRelative(iso, now)}</span>
      ),
    },
    {
      title: "",
      key: "actions",
      width: 150,
      render: (_, c) =>
        c.exists ? (
          <Confirm
            icon={<DeleteOutlined />}
            title={`Delete this ${c.type}?`}
            description={
              <span className="userTable__confirm">
                It is deleted for good, with its pictures, and every open report
                about it is resolved.
              </span>
            }
            okText="Delete"
            cancelText="Cancel"
            onConfirm={() => removeReportedContent(c)}
          >
            <Button
              size="small"
              className="userTable__action userTable__action--danger"
              icon={<DeleteOutlined />}
              loading={pendingId === `content-${c.key}`}
            >
              Delete content
            </Button>
          </Confirm>
        ) : null,
    },
  ];

  const reportColumns: ColumnsType<AdminReport> = [
    {
      title: "ID",
      dataIndex: "id",
      width: 64,
    },
    {
      title: "Date",
      dataIndex: "createdAt",
      width: 120,
      sorter: (a, b) => byDate(a.createdAt, b.createdAt),
      render: (iso: string) => formatDate(iso),
    },
    {
      title: "Reported",
      key: "reported",
      width: 170,
      render: (_, r) => <UserCell user={r.reported} />,
    },
    {
      title: "Reporter",
      key: "reporter",
      width: 170,
      render: (_, r) => <UserCell user={r.reporter} />,
    },
    {
      title: "Reason",
      dataIndex: "reason",
      width: 180,
      render: (reason: string) => <Tag>{reasonLabel(reason)}</Tag>,
    },
    {
      title: "Content",
      key: "content",
      width: 220,
      render: (_, r) =>
        r.elementType ? (
          <div className="reportsTab__content">
            <Tag>
              {r.elementType} #{r.elementId}
            </Tag>
            {r.contentRemovedAt && <Tag color="error">deleted</Tag>}
            {r.elementText && (
              <blockquote className="reportsTab__quote">
                {r.elementText}
              </blockquote>
            )}
          </div>
        ) : (
          <span className="userTable__muted">The user</span>
        ),
    },
    {
      title: "Details",
      dataIndex: "details",
      render: (details: string) => (
        <div className="reportsTab__details">{details}</div>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      width: 110,
      render: (status: ReportStatus) => (
        <Tag color={STATUS_COLORS[status]}>{status}</Tag>
      ),
    },
    {
      title: "",
      key: "actions",
      width: 210,
      render: (_, r) => {
        const loading = pendingId === `report-${r.id}`;
        return r.status === "open" ? (
          <div className="userTable__actions">
            {r.elementType && !r.contentRemovedAt && (
              <Confirm
                icon={<DeleteOutlined />}
                title={`Delete this ${r.elementType}?`}
                description={
                  <span className="userTable__confirm">
                    It is deleted for good, with its pictures, and every open
                    report about it is resolved.
                  </span>
                }
                okText="Delete"
                cancelText="Cancel"
                onConfirm={() => removeContent(r)}
              >
                <Button
                  size="small"
                  className="userTable__action userTable__action--danger"
                  icon={<DeleteOutlined />}
                  loading={loading}
                >
                  Delete content
                </Button>
              </Confirm>
            )}
            <Button
              size="small"
              className="userTable__action"
              icon={<CheckOutlined />}
              loading={loading}
              onClick={() => changeStatus(r, "resolved")}
            >
              Resolve
            </Button>
            <Button
              size="small"
              className="userTable__action"
              icon={<CloseOutlined />}
              disabled={loading}
              onClick={() => changeStatus(r, "dismissed")}
            >
              Dismiss
            </Button>
          </div>
        ) : (
          <Button
            size="small"
            className="userTable__action"
            icon={<RollbackOutlined />}
            loading={loading}
            onClick={() => changeStatus(r, "open")}
          >
            Reopen
          </Button>
        );
      },
    },
  ];

  return (
    <>
      <div className="admin__kpis">
        <KpiTile
          label="Open reports"
          value={formatNumber(data.openCount)}
          caption="Waiting for a decision"
        />
        <KpiTile
          label="Reported users"
          value={formatNumber(data.reportedUsers.length)}
          caption={`${formatNumber(
            data.reportedUsers.filter((s) => s.open > 0).length,
          )} with open reports`}
        />
        <KpiTile
          label="Reported content"
          value={formatNumber(data.reportedContent.length)}
          caption={`${formatNumber(
            data.reportedContent.filter((c) => c.open > 0).length,
          )} with open reports`}
        />
        <KpiTile
          label="All reports"
          value={formatNumber(data.reports.length)}
          caption="Since the beginning"
        />
      </div>

      <section className="reportsTab__section">
        <h2 className="reportsTab__title">Reported users</h2>
        <div className="userTable">
          <Table<ReportedUserSummary>
            rowKey={(s) => s.user.id}
            size="small"
            columns={userColumns}
            dataSource={data.reportedUsers}
            pagination={{ pageSize: 10, hideOnSinglePage: true }}
            locale={{ emptyText: "Nobody has been reported" }}
            scroll={{ x: 800 }}
          />
        </div>
      </section>

      <section className="reportsTab__section">
        <h2 className="reportsTab__title">
          Reported items, looks and inspirations
        </h2>
        <div className="userTable">
          <Table<ReportedContentSummary>
            rowKey="key"
            size="small"
            columns={contentColumns}
            dataSource={data.reportedContent}
            pagination={{ pageSize: 10, hideOnSinglePage: true }}
            locale={{
              emptyText: "No item, look or inspiration has been reported",
            }}
            scroll={{ x: 900 }}
          />
        </div>
      </section>

      <section className="reportsTab__section">
        <div className="reportsTab__heading">
          <h2 className="reportsTab__title">Reports</h2>
          <Segmented
            options={FILTERS}
            value={filter}
            onChange={(value) => setFilter(value as Filter)}
            aria-label="Status of the reports"
          />
        </div>
        <div className="userTable">
          <Table<AdminReport>
            rowKey="id"
            size="small"
            columns={reportColumns}
            dataSource={reports}
            pagination={{ pageSize: 20, hideOnSinglePage: true }}
            locale={{ emptyText: "No reports" }}
            scroll={{ x: 1320 }}
          />
        </div>
      </section>
    </>
  );
};
