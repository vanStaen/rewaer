import { sequelize as db } from "../../lib/sequelizedb.js";
import {
  BEFORE_RESTORE_SUFFIX,
  BackupError,
  backupKey,
  castArrays,
  buildBackupDocument,
  countRows,
  keepColumns,
  modelTableName,
  orderModels,
  parseBackupDocument,
} from "../../lib/databaseBackup.js";
import {
  deleteBackup,
  getBackup,
  isBackupKey,
  listBackups,
  putBackup,
} from "../../lib/S3/backupStorage.js";
import { maintenanceService } from "./maintenanceService.js";

// Rows inserted per INSERT statement on a restore
const INSERT_CHUNK_SIZE = 500;

const quote = (name) => `"${String(name).replace(/"/g, '""')}"`;

// One backup or restore at a time
let busy = false;

const exclusive = async (task) => {
  if (busy) {
    throw new BackupError(
      "A backup or a restore is already running, try again in a moment",
      409,
    );
  }
  busy = true;
  try {
    return await task();
  } finally {
    busy = false;
  }
};

// Every model of the app (with the join tables), parents before children
const models = () => orderModels(Object.values(db.sequelize.models));

// An array as a typed literal, ARRAY[...]::INTEGER[]: an empty one has no type
const castArray = (value, type) =>
  db.sequelize.literal(
    `${db.sequelize.getQueryInterface().queryGenerator.escape(value)}::${type}`,
  );

// The attributes of a model, by column name (what bulkInsert expects)
const attributesByField = (model) =>
  Object.fromEntries(
    Object.values(model.rawAttributes).map((attribute) => [
      attribute.field,
      attribute,
    ]),
  );

const readTables = async () => {
  const tables = {};
  for (const model of models()) {
    const table = modelTableName(model);
    const orderBy = model.primaryKeyAttributes
      .map((name) => quote(model.rawAttributes[name]?.field ?? name))
      .join(", ");
    tables[table] = await db.sequelize.query(
      `SELECT * FROM ${quote(table)}${orderBy ? ` ORDER BY ${orderBy}` : ""}`,
      { type: db.sequelize.QueryTypes.SELECT },
    );
  }
  return tables;
};

const saveBackup = async (suffix = "") => {
  const createdAt = new Date();
  const tables = await readTables();
  const key = backupKey(createdAt, suffix);
  await putBackup(
    key,
    JSON.stringify(buildBackupDocument(tables, createdAt), null, 1),
  );
  return { key, createdAt: createdAt.toISOString(), rows: countRows(tables) };
};

// The next id of each auto-increment column: after the highest restored one
const resetSequences = async (model, transaction) => {
  const table = modelTableName(model);
  const columns = Object.values(model.rawAttributes).filter(
    (attribute) => attribute.autoIncrement,
  );
  for (const { field } of columns) {
    await db.sequelize.query(
      `SELECT setval(pg_get_serial_sequence(:table, :field), COALESCE(MAX(${quote(
        field,
      )}), 0) + 1, false) FROM ${quote(table)}`,
      { replacements: { table: quote(table), field }, transaction },
    );
  }
};

export const backupService = {
  list: () => listBackups(),

  // Saves every table of the database in a new backup file on S3
  create: () => exclusive(() => saveBackup()),

  // Deletes a backup file from S3, for good
  remove: (key) =>
    exclusive(async () => {
      if (!isBackupKey(key)) {
        throw new BackupError(`${key} is not a backup of the app`);
      }
      await deleteBackup(key);
      return { key };
    }),

  /**
   * Replaces all the content of the database with a backup: in a single
   * transaction, so that nothing changes if any of it fails. The current
   * content is saved first, in a backup of its own.
   */
  restore: (key) =>
    exclusive(async () => {
      if (!isBackupKey(key)) {
        throw new BackupError(`${key} is not a backup of the app`);
      }
      const { tables } = parseBackupDocument(await getBackup(key));
      const safety = await saveBackup(BEFORE_RESTORE_SUFFIX);

      const ordered = models();
      const queryInterface = db.sequelize.getQueryInterface();
      const columns = {};
      for (const model of ordered) {
        const table = modelTableName(model);
        columns[table] = Object.keys(await queryInterface.describeTable(table));
      }

      const restored = {};
      await db.sequelize.transaction(async (transaction) => {
        await db.sequelize.query(
          `TRUNCATE ${ordered
            .map((model) => quote(modelTableName(model)))
            .join(", ")} RESTART IDENTITY CASCADE`,
          { transaction },
        );
        for (const model of ordered) {
          const table = modelTableName(model);
          const attributes = attributesByField(model);
          const rows = castArrays(
            keepColumns(tables[table] ?? [], columns[table]),
            attributes,
            castArray,
          );
          for (let i = 0; i < rows.length; i += INSERT_CHUNK_SIZE) {
            await queryInterface.bulkInsert(
              table,
              rows.slice(i, i + INSERT_CHUNK_SIZE),
              { transaction },
              attributes,
            );
          }
          await resetSequences(model, transaction);
          restored[table] = rows.length;
        }
      });

      // The app settings (the maintenance mode) may have changed
      maintenanceService.resetCache();

      const known = new Set(ordered.map(modelTableName));
      return {
        key,
        restored,
        // Tables of the backup the app doesn't have anymore
        skipped: Object.keys(tables).filter((table) => !known.has(table)),
        safetyBackup: safety.key,
      };
    }),
};

export { BackupError };
