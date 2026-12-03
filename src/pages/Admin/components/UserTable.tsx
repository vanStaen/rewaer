import React, { useMemo, useState } from "react";
import { Input, Segmented, Table, Tag } from "antd";
import type { ColumnsType } from "antd/es/table";
import { Link } from "react-router-dom";
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  InboxOutlined,
} from "@ant-design/icons";

import { AdminUserRow } from "../adminTypes";
import {
  daysSince,
  formatDate,
  formatNumber,
  formatRelative,
} from "../helpers/format";
import { genderLabel, languageLabel } from "../helpers/labels";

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
}

export const UserTable: React.FC<UserTableProps> = ({ users, now }) => {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return users.filter((u) => {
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
  }, [users, search, filter, now]);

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
          <Link to={`/${u.userName}`}>{u.userName}</Link>
          <span className="userTable__muted">
            {[u.firstName, u.lastName].filter(Boolean).join(" ")}
          </span>
        </div>
      ),
    },
    {
      title: "Email",
      dataIndex: "email",
      ellipsis: true,
      render: (email: string) => <a href={`mailto:${email}`}>{email}</a>,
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
            <Tag icon={<ClockCircleOutlined />} color="warning">
              Unverified
            </Tag>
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
      width: 96,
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
          options={FILTERS}
          value={filter}
          onChange={(value) => setFilter(value as Filter)}
        />
        <span className="userTable__count">
          {formatNumber(filtered.length)} / {formatNumber(users.length)} users
        </span>
      </div>
      <Table<AdminUserRow>
        rowKey="id"
        size="small"
        columns={columns}
        dataSource={filtered}
        pagination={{
          pageSize: 20,
          showSizeChanger: true,
          hideOnSinglePage: true,
        }}
        scroll={{ x: 1100 }}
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
            </dl>
          ),
        }}
      />
    </div>
  );
};
