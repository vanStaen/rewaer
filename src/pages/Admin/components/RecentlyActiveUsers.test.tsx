import { recentlyActiveUsers } from "./RecentlyActiveUsers";
import { AdminUserRow } from "../adminTypes";

const NOW = new Date("2024-06-15T12:00:00Z");
const user = (id: number, lastActive: string | null, archived = false) =>
  ({ id, userName: `user${id}`, lastActive, archived }) as AdminUserRow;

describe("recentlyActiveUsers", () => {
  it("keeps the users active in the last 7 days, most recent first", () => {
    const users = [
      user(1, "2024-06-10T12:00:00Z"),
      user(2, "2024-06-15T11:00:00Z"),
      user(3, "2024-06-08T11:59:00Z"), // just over 7 days ago
      user(4, null),
      user(5, "2024-06-14T12:00:00Z", true), // archived
    ];
    expect(recentlyActiveUsers(users, NOW).map((u) => u.id)).toEqual([2, 1]);
  });
});
