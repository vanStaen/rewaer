import React, { useMemo, useState } from "react";
import { Button, Input, Segmented, Table, Tag, message } from "antd";
import type { ColumnsType } from "antd/es/table";
import { Link } from "react-router-dom";
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  DeleteOutlined,
  InboxOutlined,
  RollbackOutlined,
} from "@ant-design/icons";

import { Confirm } from "@components/Confirm/Confirm";

import { AdminUserRow } from "../adminTypes";
import {
  daysSince,
  formatDate,
  formatNumber,
  formatRelative,
} from "../helpers/format";
import { genderLabel, languageLabel } from "../helpers/labels";
import { isAdminUser } from "../helpers/isAdmin";

import { getProfilePath } from "@helpers/routes";
type Filter = "all" | "unverified" | "archived" | "inactive" | "noContent";

const FILTERS: { label: string; value: Filter }[] = [
  { label: "All", value: "all" },
  { label: "Unverified", value: "unverified" },
  { label: "Archived", value: "archived" },
  { label: "Inactive 90d+", value: "inactive" },
  { label: "No content", value: "noContent" },
];

const byDate = (a: string | null, b: string | null) =>
  (a ? new Date(a).getTime() : 0) - (b ? new Date(b).getTime() : 0);

interface UserTableProps {
  users: AdminUserRow[];
  now: Date;
  onArchive: (userId: number, archived: boolean) => Promise<void>;
  onDelete: (userId: number) => Promise<void>;
}

export const UserTable: React.FC<UserTableProps> = ({
  users,
  now,
  onArchive,
  onDelete,
}) => {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  // Archived accounts are hidden, unless asked for (or filtered on)
  const [showArchived, setShowArchived] = useState(false);
  const archivedCount = users.filter((u) => u.archived).length;
  const includeArchived = showArchived || filter === "archived";
  const listed = includeArchived ? users : users.filter((u) => !u.archived);
  // Id of the user being archived / restored / deleted, and what is done
  const [pending, setPending] = useState<{
    id: number;
    action: "archive" | "delete";
  } | null>(null);

  const toggleArchive = async (user: AdminUserRow) => {
    const archived = !user.archived;
    setPending({ id: user.id, action: "archive" });
    try {
      await onArchive(user.id, archived);
      message.success(
        archived
          ? `${user.userName} has been archived`
          : `${user.userName} has been restored`,
      );
    } catch {
      message.error(`${user.userName} could not be updated, please try again`);
    } finally {
      setPending(null);
    }
  };

  const remove = async (user: AdminUserRow) => {
    setPending({ id: user.id, action: "delete" });
    try {
      await onDelete(user.id);
      message.success(`${user.userName} has been deleted`);
    } catch {
      message.error(`${user.userName} could not be deleted, please try again`);
    } finally {
      setPending(null);
    }
  };

  const isPending = (user: AdminUserRow, action: "archive" | "delete") =>
    pending?.id === user.id && pending.action === action;

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return listed.filter((u) => {
      if (filter === "unverified" && u.verifiedEmail) return false;
      if (filter === "archived" && !u.archived) return false;
      if (filter === "inactive") {
        const days = daysSince(u.lastActive, now);
        if (days !== null && days < 90) return false;
      }
      if (filter === "noContent" && u.items + u.looks > 0) return false;
      if (!query) return true;
      return [u.userName, u.firstName, u.lastName, u.email, String(u.id)]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(query));
    });
  }, [listed, search, filter, now]);

  const columns: ColumnsType<AdminUserRow> = [
    {
      title: "ID",
      dataIndex: "id",
      width: 64,
      sorter: (a, b) => a.id - b.id,
      defaultSortOrder: "descend",
    },
    {
      title: "User",
      key: "user",
      sorter: (a, b) => a.userName.localeCompare(b.userName),
      render: (_, u) => (
        <div className="userTable__user">
          <Link to={getProfilePath(u.userName)}>{u.userName}</Link>
          <span className="userTable__muted">
            {[u.firstName, u.lastName].filter(Boolean).join(" ")}
          </span>
        </div>
      ),
    },
    {
      title: "Email",
      dataIndex: "email",
      width: 230,
      ellipsis: true,
      render: (email: string) => (
        <a className="userTable__email" href={`mailto:${email}`}>
          {email}
        </a>
      ),
    },
    {
      title: "Status",
      key: "status",
      width: 150,
      render: (_, u) => (
        <div className="userTable__tags">
          {u.verifiedEmail ? (
            <Tag icon={<CheckCircleOutlined />} color="success">
              Verified
            </Tag>
          ) : (
            // Not worth a warning once the account is archived
            !u.archived && (
              <Tag icon={<ClockCircleOutlined />} color="warning">
                Unverified
              </Tag>
            )
          )}
          {u.archived && (
            <Tag icon={<InboxOutlined />} color="default">
              Archived
            </Tag>
          )}
        </div>
      ),
    },
    {
      title: "Created",
      dataIndex: "createdAt",
      width: 120,
      sorter: (a, b) => byDate(a.createdAt, b.createdAt),
      render: (iso: string | null) => formatDate(iso),
    },
    {
      title: "Last active",
      dataIndex: "lastActive",
      width: 120,
      sorter: (a, b) => byDate(a.lastActive, b.lastActive),
      render: (iso: string | null) => (
        <span title={formatDate(iso)}>{formatRelative(iso, now)}</span>
      ),
    },
    {
      title: "Items",
      dataIndex: "items",
      width: 80,
      align: "right",
      sorter: (a, b) => a.items - b.items,
      render: formatNumber,
    },
    {
      title: "Looks",
      dataIndex: "looks",
      width: 80,
      align: "right",
      sorter: (a, b) => a.looks - b.looks,
      render: formatNumber,
    },
    {
      title: "Friends",
      dataIndex: "friends",
      width: 86,
      align: "right",
      sorter: (a, b) => a.friends - b.friends,
      render: formatNumber,
    },
    {
      title: "Followers",
      dataIndex: "followers",
      width: 108,
      align: "right",
      sorter: (a, b) => a.followers - b.followers,
      render: formatNumber,
    },
    {
      title: "Likes",
      dataIndex: "likesReceived",
      width: 76,
      align: "right",
      sorter: (a, b) => a.likesReceived - b.likesReceived,
      render: formatNumber,
    },
    {
      title: "",
      key: "actions",
      width: 196,
      fixed: "right",
      render: (_, u) =>
        // The admin account can't be archived nor deleted
        isAdminUser(u.id) ? null : u.archived ? (
          <div className="userTable__actions">
            <Confirm
              icon={<RollbackOutlined />}
              title={`Restore ${u.userName}?`}
              description="The account shows up in the search again."
              okText="Restore"
              cancelText="Cancel"
              danger={false}
              onConfirm={() => toggleArchive(u)}
            >
              <Button
                size="small"
                className="userTable__action"
                icon={<RollbackOutlined />}
                loading={isPending(u, "archive")}
                disabled={pending?.id === u.id}
              >
                Restore
              </Button>
            </Confirm>
            <Confirm
              icon={<DeleteOutlined />}
              title={`Delete ${u.userName} for good?`}
              description={
                <span className="userTable__confirm">
                  The account, its {formatNumber(u.items)}{" "}
                  {u.items === 1 ? "item" : "items"}, {formatNumber(u.looks)}{" "}
                  {u.looks === 1 ? "look" : "looks"}, photos, friendships,
                  follows, likes, messages and notifications are deleted. This
                  can&apos;t be undone.
                </span>
              }
              okText="Delete for good"
              cancelText="Cancel"
              onConfirm={() => remove(u)}
            >
              <Button
                size="small"
                className="userTable__action userTable__action--danger"
                icon={<DeleteOutlined />}
                loading={isPending(u, "delete")}
                disabled={pending?.id === u.id}
              >
                Delete
              </Button>
            </Confirm>
          </div>
        ) : (
          <Confirm
            icon={<InboxOutlined />}
            title={`Archive ${u.userName}?`}
            description={
              <span className="userTable__confirm">
                The account no longer shows up in the search. It is reactivated
                if {u.userName} logs in again.
              </span>
            }
            okText="Archive"
            cancelText="Cancel"
            onConfirm={() => toggleArchive(u)}
          >
            <Button
              size="small"
              className="userTable__action userTable__action--danger"
              icon={<InboxOutlined />}
              loading={isPending(u, "archive")}
            >
              Archive
            </Button>
          </Confirm>
        ),
    },
  ];

  return (
    <div className="userTable">
      <div className="userTable__filters">
        <Input.Search
          className="userTable__search"
          placeholder="Search by username, name, email or id"
          allowClear
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Segmented
          className="userTable__filter"
          options={FILTERS}
          value={filter}
          onChange={(value) => setFilter(value as Filter)}
        />
        <span className="userTable__count">
          {formatNumber(filtered.length)} / {formatNumber(listed.length)}{" "}
          accounts
        </span>
      </div>
      <Table<AdminUserRow>
        rowKey="id"
        rowClassName={(u) => (u.archived ? "userTable__row--archived" : "")}
        size="small"
        columns={columns}
        dataSource={filtered}
        pagination={{
          pageSize: 20,
          showSizeChanger: true,
          hideOnSinglePage: true,
        }}
        scroll={{ x: 1440 }}
        expandable={{
          expandedRowRender: (u) => (
            <dl className="userTable__details">
              <dt>Language</dt>
              <dd>{languageLabel(u.language)}</dd>
              <dt>Wardrobe</dt>
              <dd>{genderLabel(u.gender)}</dd>
              <dt>Avatar</dt>
              <dd>{u.hasAvatar ? "Yes" : "No"}</dd>
              <dt>Username changes</dt>
              <dd>{u.usernameChange}</dd>
              <dt>Active items</dt>
              <dd>
                {formatNumber(u.activeItems)} / {formatNumber(u.items)}
              </dd>
              <dt>First content</dt>
              <dd>{formatDate(u.firstContentAt)}</dd>
              <dt>Following</dt>
              <dd>{formatNumber(u.followed)}</dd>
              <dt>Pending friend requests</dt>
              <dd>{formatNumber(u.pendingRequests)}</dd>
              <dt>Likes given</dt>
              <dd>{formatNumber(u.likesGiven)}</dd>
              <dt>Dislikes received</dt>
              <dd>{formatNumber(u.dislikesReceived)}</dd>
              <dt>Messages sent / received</dt>
              <dd>
                {formatNumber(u.messagesSent)} /{" "}
                {formatNumber(u.messagesReceived)}
              </dd>
              <dt>Conversations</dt>
              <dd>{formatNumber(u.conversations)}</dd>
            </dl>
          ),
        }}
      />
      {archivedCount > 0 && filter !== "archived" && (
        <button
          type="button"
          className="admin__discreetToggle"
          onClick={() => setShowArchived((show) => !show)}
          aria-pressed={showArchived}
        >
          {showArchived ? "hide archived" : `+ ${archivedCount} archived`}
        </button>
      )}
    </div>
  );
};
