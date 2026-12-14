import { backupService } from "./backupService.js";
import { sequelize } from "../../lib/sequelizedb.js";
import { buildBackupDocument } from "../../lib/databaseBackup.js";
import {
  deleteBackup,
  getBackup,
  listBackups,
  putBackup,
} from "../../lib/S3/backupStorage.js";
import { maintenanceService } from "./maintenanceService.js";

jest.mock("../../lib/S3/backupStorage.js", () => ({
  ...jest.requireActual("../../lib/S3/backupStorage.js"),
  deleteBackup: jest.fn(),
  getBackup: jest.fn(),
  listBackups: jest.fn(),
  putBackup: jest.fn(),
}));
jest.mock("@aws-sdk/client-s3", () => ({ S3Client: jest.fn() }));
jest.mock("./maintenanceService.js", () => ({
  maintenanceService: { resetCache: jest.fn() },
}));

const model = (tableName, attributes) => ({
  getTableName: () => tableName,
  primaryKeyAttributes: ["id"],
  rawAttributes: attributes,
});

const users = model("users", {
  id: { field: "id", autoIncrement: true },
  userName: { field: "userName" },
});
const items = model("items", {
  id: { field: "id", autoIncrement: true },
  userId: { field: "userId", references: { model: "users", key: "id" } },
});

const queryInterface = {
  bulkInsert: jest.fn(),
  queryGenerator: { escape: (value) => `ARRAY[${value.join(",")}]` },
};

jest.mock("../../lib/sequelizedb.js", () => ({
  sequelize: {
    sequelize: {
      models: {},
      QueryTypes: { SELECT: "SELECT" },
      literal: jest.fn((sql) => ({ literal: sql })),
      query: jest.fn(),
      transaction: jest.fn((run) => run("tx")),
      getQueryInterface: jest.fn(),
    },
  },
}));

const db = sequelize.sequelize;
// The columns of the tables in the database, as pg_attribute gives them
const COLUMNS = {
  '"users"': [
    { column: "id", type: "integer" },
    { column: "userName", type: "character varying(255)" },
  ],
  '"items"': [
    { column: "id", type: "integer" },
    { column: "userId", type: "integer" },
    { column: "lookIds", type: "integer[]" },
  ],
};
const ROWS = {
  users: [{ id: 1, userName: "admin" }],
  items: [{ id: 4, userId: 1 }],
};

describe("backupService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // items first: the service must order them after users
    db.models = { item: items, user: users };
    db.getQueryInterface.mockReturnValue(queryInterface);
    db.query.mockImplementation(async (sql, options) => {
      if (sql.includes("pg_attribute")) {
        return COLUMNS[options.replacements.table] ?? [];
      }
      const table = sql.match(/^SELECT \* FROM "(\w+)"/)?.[1];
      return table ? ROWS[table] : [];
    });
  });

  it("lists the backups of S3", async () => {
    listBackups.mockResolvedValue([{ key: "rewaer/a.json" }]);
    expect(await backupService.list()).toEqual([{ key: "rewaer/a.json" }]);
  });

  it("saves every table in a JSON file on S3", async () => {
    const result = await backupService.create();
    expect(result.rows).toEqual({ users: 1, items: 1 });
    expect(result.key).toMatch(/^rewaer\/.*Z\.json$/);
    expect(db.query).toHaveBeenCalledWith(
      'SELECT * FROM "users" ORDER BY "id"',
      { type: "SELECT" },
    );
    const [key, body] = putBackup.mock.calls[0];
    expect(key).toBe(result.key);
    expect(JSON.parse(body)).toEqual(
      expect.objectContaining({
        format: "rewaer-database-backup",
        tables: ROWS,
      }),
    );
  });

  it("restores a backup in one transaction, after saving the current content", async () => {
    getBackup.mockResolvedValue(
      JSON.stringify(
        buildBackupDocument({
          items: [{ id: 7, userId: 1, lookIds: [], removedColumn: "x" }],
          users: [{ id: 1, userName: "admin" }],
          oldtable: [],
        }),
      ),
    );
    const result = await backupService.restore("rewaer/a.json");

    // The safety backup is saved before anything is changed
    expect(putBackup.mock.calls[0][0]).toMatch(/_before-restore\.json$/);
    expect(db.transaction).toHaveBeenCalledTimes(1);
    expect(db.query).toHaveBeenCalledWith(
      'TRUNCATE "users", "items" RESTART IDENTITY CASCADE',
      { transaction: "tx" },
    );
    // Users before items, without the columns the table doesn't have, and
    // the arrays cast to the type of their column (even one the model lacks)
    expect(
      queryInterface.bulkInsert.mock.calls.map((c) => c.slice(0, 3)),
    ).toEqual([
      ["users", [{ id: 1, userName: "admin" }], { transaction: "tx" }],
      [
        "items",
        [{ id: 7, userId: 1, lookIds: { literal: "ARRAY[]::integer[]" } }],
        { transaction: "tx" },
      ],
    ]);
    expect(db.query).toHaveBeenCalledWith(
      expect.stringContaining("setval(pg_get_serial_sequence"),
      { replacements: { table: '"items"', field: "id" }, transaction: "tx" },
    );
    expect(maintenanceService.resetCache).toHaveBeenCalled();
    expect(result).toEqual({
      key: "rewaer/a.json",
      restored: { users: 1, items: 1 },
      skipped: ["oldtable"],
      safetyBackup: putBackup.mock.calls[0][0],
    });
  });

  it("refuses a key outside the backups, without reading it", async () => {
    await expect(backupService.restore("items/1/photo")).rejects.toThrow(
      /not a backup/,
    );
    expect(getBackup).not.toHaveBeenCalled();
  });

  it("changes nothing when the backup is not valid", async () => {
    getBackup.mockResolvedValue(
      JSON.stringify(buildBackupDocument({ users: [{ id: 2 }] })),
    );
    await expect(backupService.restore("rewaer/a.json")).rejects.toThrow(
      /no admin/,
    );
    expect(putBackup).not.toHaveBeenCalled();
    expect(db.transaction).not.toHaveBeenCalled();
  });

  it("deletes a backup", async () => {
    expect(await backupService.remove("rewaer/a.json")).toEqual({
      key: "rewaer/a.json",
    });
    expect(deleteBackup).toHaveBeenCalledWith("rewaer/a.json");
  });

  it("refuses to delete a file outside the backups", async () => {
    await expect(backupService.remove("items/1/photo")).rejects.toThrow(
      /not a backup/,
    );
    expect(deleteBackup).not.toHaveBeenCalled();
  });

  it("runs one backup or restore at a time", async () => {
    let release;
    putBackup.mockImplementationOnce(
      () => new Promise((resolve) => (release = resolve)),
    );
    const first = backupService.create();
    await expect(backupService.create()).rejects.toMatchObject({
      status: 409,
    });
    await new Promise((resolve) => setTimeout(resolve, 0));
    release();
    await first;
    await expect(backupService.create()).resolves.toBeDefined();
  });
});
