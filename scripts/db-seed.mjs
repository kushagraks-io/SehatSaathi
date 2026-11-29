import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import pg from "pg";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const url = process.env.DATABASE_URL ?? "postgres://ubuntu:ubuntu@localhost:5432/sehatsaathi";

const client = new pg.Client({ connectionString: url });
await client.connect();

const sql = await readFile(path.join(root, "db", "seed.sql"), "utf8");
await client.query(sql);

const { rows } = await client.query(
  "select (select count(*) from patients) as patients, (select count(*) from calls) as calls, (select count(*) from alerts) as alerts",
);
await client.end();

console.log("Seed loaded:", rows[0]);
