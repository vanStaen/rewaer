// One-off script: remove the S3 URL prefix from media keys saved in the
// database by older uploads, so every media key is a bare S3 key
// ("<userId>/<uuid>"), as new uploads already save it.
//
// Dry run (only counts the rows to change):
//   cd server/lib/; node stripMediaUrlPrefix.js
// Apply the change:
//   cd server/lib/; node stripMediaUrlPrefix.js --apply
//
// Take a backup first (Admin > Danger zone > Database backups).

import pg from "pg";
import path from "path";
import dotenv from "dotenv";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: __dirname + "/./../../.env" });

const PREFIX = "https://rewaer-static01.s3.eu-central-1.amazonaws.com/";

const COLUMNS = [
  ["items", "mediaId"],
  ["items", "originalMediaId"],
  ["looks", "mediaId"],
  ["looks", "originalMediaId"],
  ["users", "avatar"],
];

const apply = process.argv.includes("--apply");

process.env.NODE_TLS_REJECT_UNAUTHORIZED = 0; // This bypasses the SSL verification
const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: true,
});

const run = async () => {
  await client.connect();
  try {
    await client.query("BEGIN");
    for (const [table, column] of COLUMNS) {
      const where = `WHERE "${column}" LIKE $1 || '%'`;
      const result = apply
        ? await client.query(
            `UPDATE ${table} SET "${column}" = substr("${column}", $2) ${where};`,
            [PREFIX, PREFIX.length + 1],
          )
        : await client.query(`SELECT 1 FROM ${table} ${where};`, [PREFIX]);
      console.log(
        `${table}.${column}: ${result.rowCount} row(s) ${apply ? "updated" : "to update"}`,
      );
    }
    await client.query("COMMIT");
    if (!apply) console.log("Dry run: run again with --apply to update.");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
};

run();
