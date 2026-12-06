import { addMissingIndexes } from "./addMissingIndexes.js";

const queryInterface = (indexes) => ({
  showIndex: jest.fn(async (table) => indexes[table] ?? []),
  addIndex: jest.fn(),
});

const INDEXES = [
  { table: "looks", fields: ["userId", "active"] },
  { table: "usersfollowers", fields: ["followerId"] },
];

describe("addMissingIndexes", () => {
  it("adds the indexes a table does not have", async () => {
    const qi = queryInterface({});
    expect(await addMissingIndexes(qi, INDEXES)).toEqual([
      "looks_userid_active",
      "usersfollowers_followerid",
    ]);
    expect(qi.addIndex).toHaveBeenCalledWith("looks", ["userId", "active"], {
      name: "looks_userid_active",
    });
  });

  it("leaves out an index that already exists under its name", async () => {
    const qi = queryInterface({
      looks: [{ name: "looks_userid_active", fields: [] }],
    });
    expect(await addMissingIndexes(qi, INDEXES)).toEqual([
      "usersfollowers_followerid",
    ]);
  });

  it("leaves out an index covered by one starting with its columns", async () => {
    const qi = queryInterface({
      usersfollowers: [
        {
          name: "other",
          fields: [{ attribute: "followerId" }, { attribute: "followedId" }],
        },
      ],
    });
    expect(await addMissingIndexes(qi, INDEXES)).toEqual([
      "looks_userid_active",
    ]);
  });

  it("does not take an index on other leading columns for a cover", async () => {
    const qi = queryInterface({
      looks: [{ name: "other", fields: [{ attribute: "active" }] }],
    });
    expect(await addMissingIndexes(qi, INDEXES)).toContain(
      "looks_userid_active",
    );
  });
});
