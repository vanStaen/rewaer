import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  backupKey,
  buildBackupDocument,
  castArrays,
  keepColumns,
  orderModels,
  parseBackupDocument,
} from "./databaseBackup.js";
import { isBackupKey } from "./S3/backupStorage.js";

jest.mock("@aws-sdk/client-s3", () => ({ S3Client: jest.fn() }));

const model = (tableName, references = []) => ({
  getTableName: () => tableName,
  rawAttributes: {
    id: { field: "id" },
    ...Object.fromEntries(
      references.map((table) => [
        `${table}Id`,
        { field: `${table}Id`, references: { model: table, key: "id" } },
      ]),
    ),
  },
});

const valid = (tables) =>
  JSON.stringify(
    buildBackupDocument({ users: [{ id: 1 }], ...tables }, new Date(0)),
  );

describe("orderModels", () => {
  it("puts each table after the tables it references", () => {
    const ordered = orderModels([
      model("messages", ["conversations", "users"]),
      model("usersfriends", ["users"]),
      model("conversations", ["users"]),
      model("users", ["users"]), // a reference to itself is ignored
      model("appsettings"),
    ]).map((m) => m.getTableName());
    expect(ordered).toEqual([
      "appsettings",
      "users",
      "conversations",
      "messages",
      "usersfriends",
    ]);
  });

  it("reads table names given as objects, and keeps going on a cycle", () => {
    const a = model("a", ["b"]);
    const b = model("b");
    b.rawAttributes.aId = { references: { model: { tableName: "a" } } };
    expect(orderModels([b, a]).map((m) => m.getTableName())).toEqual([
      "b",
      "a",
    ]);
  });
});

describe("parseBackupDocument", () => {
  it("returns a valid backup", () => {
    const document = parseBackupDocument(valid({ items: [{ id: 3 }] }));
    expect(document).toEqual({
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      createdAt: "1970-01-01T00:00:00.000Z",
      tables: { users: [{ id: 1 }], items: [{ id: 3 }] },
    });
  });

  it.each([
    ["not JSON", "{", /not a valid JSON/],
    ["another file", JSON.stringify({ tables: {} }), /not a Rewaer/],
    [
      "another version",
      JSON.stringify({ format: BACKUP_FORMAT, version: 99, tables: {} }),
      /version 99/,
    ],
    [
      "no tables",
      JSON.stringify({ format: BACKUP_FORMAT, version: BACKUP_VERSION }),
      /no tables/,
    ],
    ["invalid rows", valid({ items: [1, 2] }), /items are not valid/],
    [
      "no admin",
      JSON.stringify(buildBackupDocument({ users: [{ id: 2 }] })),
      /no admin/,
    ],
  ])("refuses %s", (_, json, error) => {
    expect(() => parseBackupDocument(json)).toThrow(error);
  });
});

describe("backupKey", () => {
  it("names the file after the time, in the rewaer folder", () => {
    const date = new Date("2026-12-07T14:30:05.123Z");
    expect(backupKey(date)).toBe("rewaer/2026-12-07T14-30-05Z.json");
    expect(backupKey(date, "_before-restore")).toBe(
      "rewaer/2026-12-07T14-30-05Z_before-restore.json",
    );
    expect(isBackupKey(backupKey(date))).toBe(true);
  });

  it.each(["items/x.json", "rewaer/../x.json", "rewaer/a/b.json", "rewaer/x"])(
    "refuses %s as a backup key",
    (key) => {
      expect(isBackupKey(key)).toBe(false);
    },
  );
});

describe("keepColumns", () => {
  it("drops the columns the table doesn't have anymore", () => {
    expect(
      keepColumns([{ id: 1, old: "x", name: "a" }], ["id", "name"]),
    ).toEqual([{ id: 1, name: "a" }]);
  });
});

describe("castArrays", () => {
  const arrayOf = (sql) => ({ type: { key: "ARRAY", toSql: () => sql } });
  const cast = (value, type) => ({ value, type });

  it("casts the arrays of the array columns, empty ones included", () => {
    const attributes = {
      id: { type: { key: "INTEGER", toSql: () => "INTEGER" } },
      items: arrayOf("INTEGER[]"),
      tags: arrayOf("VARCHAR(255)[]"),
    };
    const rows = [
      { id: 1, items: [], tags: ["a"] },
      { id: 2, items: null, tags: [] },
    ];
    expect(castArrays(rows, attributes, cast)).toEqual([
      {
        id: 1,
        items: { value: [], type: "INTEGER[]" },
        tags: { value: ["a"], type: "VARCHAR(255)[]" },
      },
      { id: 2, items: null, tags: { value: [], type: "VARCHAR(255)[]" } },
    ]);
    expect(rows[0].items).toEqual([]); // the rows are not changed
  });

  it("leaves the rows of a table without array columns as they are", () => {
    const rows = [{ id: 1, data: [1] }];
    expect(castArrays(rows, { id: {}, data: {} }, cast)).toBe(rows);
  });
});
