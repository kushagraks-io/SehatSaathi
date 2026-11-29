import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import pg from "pg";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const url = process.env.DATABASE_URL ?? "postgres://ubuntu:ubuntu@localhost:5432/sehatsaathi";

const client = new pg.Client({ connectionString: url });
await client.connect();

const sql = await readFile(path.join(root, "db", "schema.sql"), "utf8");
await client.query(sql);
await client.end();

console.log("Schema applied to", url.replace(/:[^:@/]+@/, ":***@"));
